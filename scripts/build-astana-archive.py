"""Combine factual public snapshots conservatively; never geocode or infer completion.

Input snapshots live in data/astana-sources. Exact names plus nearby coordinates
are joined; fuzzy joins require matching numerals, >=0.94 similarity and <180m.
Phases with different numerals remain distinct records.
"""
import json, math, re, unicodedata
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SNAPSHOTS=ROOT/'data/astana-sources'
DATE='2026-12-12'
SOURCE_INFO={
 'kn':('KN.kz','https://www.kn.kz/zhilye-kompleksy/search/astana'),
 'korter':('Korter','https://korter.kz/новостройки-астаны'),
 'krisha':('Krisha.kz','https://krisha.kz/complex/search/astana/'),
 'homeportal':('Жилищный портал · Homeportal','https://homeportal.kz/ru/'),
 'developers':('developers.kz','https://developers.kz/market/astana'),
}
TRANSLIT=dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюяәғқңөұүі',
 ['a','b','v','g','d','e','e','zh','z','i','i','k','l','m','n','o','p','r','s','t','u','f','h','ts','ch','sh','sh','','y','','e','yu','ya','a','g','k','n','o','u','u','i']))
OUTSIDE=re.compile(r'косш[ыи]|косшы|коянды|қараөткел|караоткель|каражар|талапкер|тайтобе|жибек\s+жолы|жібек\s+жолы',re.I)
DISTRICTS={
 'нура':'Nura','нұра':'Nura','нуринский':'Nura','есиль':'Yesil','есильский':'Yesil','есіл':'Yesil',
 'алматы':'Almaty','алматинский':'Almaty','сарыарка':'Saryarka','сарыаркинский':'Saryarka','сарыарқа':'Saryarka',
 'байконур':'Baikonur','байконурский':'Baikonur','байконыр':'Baikonur','байқоңыр':'Baikonur',
 'сарайшык':'Saraishyk','сарайшық':'Saraishyk','сарайшыкский':'Saraishyk'
}
def read(name):return json.loads((SNAPSHOTS/name).read_text())['projects']
def core(value):
 value=unicodedata.normalize('NFKD',value.lower())
 value=''.join(c for c in value if not unicodedata.combining(c))
 value=re.sub(r'^(?:жилой\s+комплекс|многоквартирный\s+жилой\s+комплекс|клубный\s+дом|жилой\s+массив|мжк|жк|кд|тжк)\b\W*','',value)
 value=''.join(TRANSLIT.get(c,c) for c in value).replace('q','k').replace('zh','j')
 return re.sub(r'[^a-z0-9]','',value)
def point(raw):
 try:
  lat=float(raw.get('lat',raw.get('latitude')));lng=float(raw.get('lng',raw.get('longitude')))
  return [lat,lng] if 50.8<=lat<=51.55 and 71<=lng<=72 else None
 except (TypeError,ValueError):return None
def distance(a,b):
 if not a or not b:return None
 return math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*math.cos(math.radians(a[0])))
def district(raw):
 value=(raw.get('district') or '').strip().lower()
 if value in DISTRICTS:return DISTRICTS[value]
 address=raw.get('address','').lower()
 for word,key in DISTRICTS.items():
  if re.search(r'(?:район|р-н)\s+'+re.escape(word)+r'\b|\b'+re.escape(word)+r'\s+(?:район|р-н)',address):return key
 return None
def clean_name(name):return re.sub(r'^(?:МЖК|ЖК)\s*','',name,flags=re.I).strip(' «»"') or name.strip()
def class_value(raw,source):
 value=raw.get('housingClass') or 'unknown'
 if source in ['homeportal','developers']:return 'unknown'
 return {'elite':'elite','premium':'premium','economy':'economy','comfort':'comfort','business':'business','mixed':'mixed'}.get(value,'unknown')
def normalize(raw,source):
 name=clean_name(raw['name']);dev=raw.get('developer') or raw.get('developerName') or ', '.join(raw.get('developers',[])) or None
 status=raw.get('status','unknown')
 if status=='construction':status='building'
 if source=='developers':status='unknown'
 # Krisha archived cards frequently keep a default 'under construction' flag;
 # do not promote that flag into an asserted construction state on its own.
 if source=='krisha' and status=='building':status='unknown'
 act=raw.get('commissioningAct') or {}
 status_priority={'kn':100,'korter':95,'homeportal':110 if act.get('act_number') else 85,'krisha':30,'developers':0}[source]
 url=raw['sourceUrl']
 return {
  'id':str(raw.get('id',source+'-'+core(name))), 'name':name,'developer':dev,
  'legalDeveloper':raw.get('developerName') if source=='homeportal' else None,
  'address':raw.get('address') or None,'district':district(raw),'coordinates':point(raw),
  'housingClass':class_value(raw,source),'registryClass':raw.get('registryClass') if source=='homeportal' else None,
  'status':status,'statusLabel':raw.get('statusLabel') or raw.get('statusText') or ('Құрылысы аяқталған / Строительство завершено' if status=='completed' else 'Салынып жатыр / Строится' if status=='building' else None),
  'completionLabel':raw.get('plannedCompletion') or None,'sources':[{'name':SOURCE_INFO[source][0],'url':url,'checkedAt':DATE}],
  'fieldSources':{key:url for key in ['name','coordinates','developer','address','district','housingClass','status']},
  'sourceFacts':[{'source':source,'url':url,'status':raw.get('status'),'statusLabel':raw.get('statusLabel') or raw.get('statusText'),'housingClass':raw.get('housingClass'),'registryClass':raw.get('registryClass')}],
  'aliases':[], 'conflicts':[],
  '_source':source,'_statusPriority':status_priority,'_developerPriority':{'korter':100,'kn':95,'developers':60,'krisha':55,'homeportal':30}[source],
  '_core':core(name),
 }

projects=[];index=defaultdict(list);excluded=[];merges=Counter();source_counts={}
for source,filename in [('kn','kn.json'),('korter','korter.json'),('krisha','krisha.json'),('homeportal','homeportal.json'),('developers','developers.json')]:
 rows=read(filename);source_counts[source]=len(rows)
 for raw in rows:
  if OUTSIDE.search((raw.get('district') or '')+' '+(raw.get('address') or '')+' '+(raw.get('city') or '')):
   excluded.append({'source':source,'name':raw['name'],'reason':'outside Astana settlement stated in source'});continue
  p=normalize(raw,source)
  if source=='homeportal':p['id']='homeportal-'+p['id']
  if source=='developers':p['id']='developers-'+p['_core']
  candidates=[]
  for existing in index[p['_core']]:
   dist=distance(existing['coordinates'],p['coordinates'])
   if dist is not None and dist<500:candidates.append((dist,existing))
   elif dist is None and len(index[p['_core']])==1:candidates.append((499,existing))
  if not candidates and p['coordinates'] and len(p['_core'])>=6:
   numerals=re.findall(r'\d+',p['_core'])
   for existing in projects:
    dist=distance(existing['coordinates'],p['coordinates'])
    if dist is not None and dist<180 and numerals==re.findall(r'\d+',existing['_core']) and SequenceMatcher(None,p['_core'],existing['_core']).ratio()>=0.94:candidates.append((dist+500,existing))
  if not candidates:
   projects.append(p);index[p['_core']].append(p);continue
  old=min(candidates,key=lambda c:c[0])[1];merges[source]+=1
  if p['name']!=old['name'] and p['name'] not in old['aliases']:old['aliases'].append(p['name'])
  old['sources']+=p['sources'];old['sourceFacts']+=p['sourceFacts']
  for key in ['coordinates','address','district','completionLabel','registryClass','legalDeveloper']:
   if not old.get(key) and p.get(key):old[key]=p[key];old['fieldSources'][key]=raw['sourceUrl']
  if p['developer'] and (not old['developer'] or p['_developerPriority']>old['_developerPriority']):
   old['developer']=p['developer'];old['_developerPriority']=p['_developerPriority'];old['fieldSources']['developer']=raw['sourceUrl']
  if p['housingClass']!='unknown':
   if old['housingClass']=='unknown':old['housingClass']=p['housingClass'];old['fieldSources']['housingClass']=raw['sourceUrl']
   elif p['housingClass']!=old['housingClass']:old['conflicts'].append({'field':'housingClass','source':SOURCE_INFO[source][0],'value':p['housingClass']})
  if p['status']!='unknown':
   if old['status']!='unknown' and old['status']!=p['status']:old['conflicts'].append({'field':'status','source':SOURCE_INFO[source][0],'value':p['status']})
   if old['status']=='unknown' or p['_statusPriority']>old['_statusPriority']:
    old['status']=p['status'];old['statusLabel']=p['statusLabel'];old['_statusPriority']=p['_statusPriority'];old['fieldSources']['status']=raw['sourceUrl']

enrichment_path=SNAPSHOTS/'developer-enrichment.json'
enrichment=json.loads(enrichment_path.read_text()) if enrichment_path.exists() else {}
canonical_developers={}
brand_aliases={'gbg':'GBG · Grand Building Group','grandbuildinggroup':'GBG · Grand Building Group','gbggrandbuildinggroup':'GBG · Grand Building Group','bazis':'BAZIS-A','bazisa':'BAZIS-A','свойдом':'Svoy Dom','svoydom':'Svoy Dom'}
for p in projects:
 extra=enrichment.get(p['id'])
 if not p['developer'] and extra and extra.get('developer') and extra['developer']!='ИП Застройщик':
  p['developer']=extra['developer'];p['fieldSources']['developer']=extra['sourceUrl']
  p['sources'].append({'name':'Krisha.kz · developer field','url':extra['sourceUrl'],'checkedAt':DATE})
  p['sourceFacts'].append({'source':'krisha','url':extra['sourceUrl'],'developer':extra['developer']})
 if p['developer']:
  original=p['developer']
  label_key=re.sub(r'[^\w]','',unicodedata.normalize('NFKC',original).casefold()).replace('а','a')
  # Only obvious spelling/case variants and explicitly named brands are grouped.
  brand_key=re.sub(r'[^\w]','',original.casefold()).replace('а','a')
  display=brand_aliases.get(brand_key) or canonical_developers.setdefault(label_key,original)
  if display!=original:p['aliases'].append(original)
  p['developer']=display
 for key in list(p):
  if key.startswith('_'):del p[key]
 # Do not ship accidental personal contact fields or company identifiers.
 assert set(p).isdisjoint({'bin','phone','email','authorizedBin'})
 p['sources']=list({s['url']:s for s in p['sources']}.values())
 if p['registryClass']=='12, 20':p['registryClass']=None
projects.sort(key=lambda p:p['id'])
assert len({p['id'] for p in projects})==len(projects),'Duplicate IDs'
catalog={'schemaVersion':1,'version':'2026-12-12.1','collectedAt':DATE,
 'sources':[{'id':s,'name':name,'url':url,'inputRecords':source_counts[s],**({'updatedAt':'2026-12-06'} if s=='developers' else {})} for s,(name,url) in SOURCE_INFO.items()],
 'coverage':{'unit':'residential development or separately named phase','completeness':'public catalog snapshot, not an exhaustive official building register','sourceRecordCounts':source_counts,'mergedRecords':dict(merges),'outsideCityRowsExcluded':len(excluded),'unmappedRecords':sum(p['coordinates'] is None for p in projects)},
 'projects':projects}
(ROOT/'data/astana-archive.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+'\n')
report={'records':len(projects),'mapped':sum(p['coordinates'] is not None for p in projects),'developerKnown':sum(bool(p['developer']) for p in projects),'classes':dict(Counter(p['housingClass'] for p in projects)),'statuses':dict(Counter(p['status'] for p in projects)),'conflictingRows':sum(bool(p['conflicts']) for p in projects),'coverage':catalog['coverage'],'excluded':excluded}
(ROOT/'docs/astana-archive-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='excluded'},ensure_ascii=False,indent=2))
