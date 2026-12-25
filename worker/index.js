const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Strict-Transport-Security':'max-age=31536000'};
function json(data,status=200,extra={}){return new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}})}
function tokenOk(req,env){const a=req.headers.get('x-admin-token')||'',b=env.ADMIN_TOKEN||'';if(b.length<16||a.length!==b.length)return false;let d=0;for(let i=0;i<b.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
function owner(req,env){if(tokenOk(req,env))return true;const id=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email');return !!(id&&email&&env.OWNER_EMAIL&&email.toLowerCase()===env.OWNER_EMAIL.toLowerCase())}
async function ensureData(db){
 if(!await db.prepare("SELECT value FROM settings WHERE key='initialized'").first()){
  const statements=[];for(const p of SEED.projects)statements.push(db.prepare('INSERT OR IGNORE INTO projects(id,city,name,developer,address,completion,price,details,source) VALUES(?,?,?,?,?,?,?,?,?)').bind(p.id,p.city,p.name,p.developer,p.address,p.completion,p.price,p.details,p.source));for(const r of SEED.prices)statements.push(db.prepare('INSERT OR IGNORE INTO prices VALUES(?,?,?)').bind(r.city,r.new_price,r.resale_price));statements.push(db.prepare('INSERT OR IGNORE INTO settings VALUES(?,?)').bind('pricesPeriod',SEED.pricesPeriod),db.prepare('INSERT OR IGNORE INTO settings VALUES(?,?)').bind('initialized','1'));await db.batch(statements);
 }
 await ensureVerifiedPrices(db);
 if(!await db.prepare("SELECT value FROM settings WHERE key='listingsSeeded'").first()){
  const rows=(SEED.listings||[]).map(listingData);
  await db.batch([...rows.map(row=>db.prepare('INSERT OR IGNORE INTO listings(city,price,area,rooms,floor,floors,source,captured_at) VALUES(?,?,?,?,?,?,?,?)').bind(...listingValues(row))),db.prepare('INSERT OR IGNORE INTO settings VALUES(?,?)').bind('listingsSeeded','1')]);
 }
}
async function ensureVerifiedPrices(db){
 const verification=SEED.pricesVerification;if(!verification?.version||!verification.period)return;
 const marker='priceAudit:'+verification.version,backup='priceBackup:'+verification.version;
 if(await db.prepare('SELECT value FROM settings WHERE key=?').bind(marker).first())return;
 const guard="NOT EXISTS (SELECT 1 FROM settings WHERE key=?) AND (SELECT value FROM settings WHERE key='pricesPeriod')<=?";
 const snapshot="json_object('pricesPeriod',(SELECT value FROM settings WHERE key='pricesPeriod'),'prices',json((SELECT json_group_array(json_object('city',city,'new_price',new_price,'resale_price',resale_price)) FROM (SELECT city,new_price,resale_price FROM prices ORDER BY rowid))))";
 await db.batch([
  db.prepare('INSERT OR IGNORE INTO settings(key,value) SELECT ?,'+snapshot+' WHERE '+guard).bind(backup,marker,verification.period),
  ...SEED.prices.map(row=>db.prepare('UPDATE prices SET new_price=?,resale_price=? WHERE city=? AND '+guard).bind(row.new_price,row.resale_price,row.city,marker,verification.period)),
  db.prepare("UPDATE settings SET value=? WHERE key='pricesPeriod' AND "+guard).bind(verification.period,marker,verification.period),
  db.prepare("INSERT OR IGNORE INTO settings(key,value) SELECT ?,CASE WHEN (SELECT value FROM settings WHERE key='pricesPeriod')>? THEN 'skipped-newer-period' ELSE 'applied' END").bind(marker,verification.period)
 ]);
}
async function content(db){const data=await db.batch([db.prepare('SELECT * FROM projects ORDER BY id'),db.prepare('SELECT * FROM prices ORDER BY rowid'),db.prepare("SELECT value FROM settings WHERE key='pricesPeriod'"),db.prepare('SELECT * FROM listings ORDER BY captured_at DESC,id DESC')]);const prices=data[1].results,pricesPeriod=data[2].results[0].value,verification=SEED.pricesVerification;const matches=verification&&pricesPeriod===verification.period&&prices.length===SEED.prices.length&&SEED.prices.every(expected=>prices.some(row=>row.city===expected.city&&row.new_price===expected.new_price&&row.resale_price===expected.resale_price));return {projects:data[0].results,prices,pricesPeriod,listings:data[3].results,pricesVerification:matches?verification:null}}
function listingData(b){
 if(!b||typeof b!=='object'||Array.isArray(b))throw Error('Проверьте данные объявления.');
 const city=typeof b.city==='string'?b.city.trim():'';
 if(!SEED.prices.some(row=>row.city===city))throw Error('Выберите город из списка.');
 if(!Number.isSafeInteger(b.price)||b.price<1||b.price>100000000000)throw Error('Цена должна быть целым числом от 1 до 100 000 000 000 ₸.');
 if(typeof b.area!=='number'||!Number.isFinite(b.area)||b.area<=0||b.area>10000)throw Error('Площадь должна быть больше 0 и не более 10 000 м².');
 if(!Number.isInteger(b.rooms)||b.rooms<1||b.rooms>30)throw Error('Количество комнат должно быть от 1 до 30.');
 const floor=b.floor===undefined||b.floor===null?null:b.floor,floors=b.floors===undefined||b.floors===null?null:b.floors;
 if([floor,floors].some(value=>value!==null&&(!Number.isInteger(value)||value<1||value>300))||(floor!==null&&floors!==null&&floor>floors))throw Error('Проверьте этаж и этажность дома.');
 if(typeof b.captured_at!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(b.captured_at)||new Date(b.captured_at+'T00:00:00Z').toISOString().slice(0,10)!==b.captured_at)throw Error('Укажите дату сбора в формате ГГГГ-ММ-ДД.');
 if(typeof b.source!=='string'||b.source.length>2048)throw Error('Укажите ссылку на источник.');
 let source;try{source=new URL(b.source.trim())}catch{throw Error('Укажите ссылку на источник.');}
 if(source.protocol!=='https:'||source.username||source.password)throw Error('Нужна ссылка https:// без логина и пароля.');
 source.hash='';
 if(['krisha.kz','www.krisha.kz'].includes(source.hostname)){
  const match=source.pathname.match(/^\/a\/show\/([1-9]\d{0,19})\/?$/);
  if(!match||source.port)throw Error('Укажите прямую ссылку Krisha.kz на объявление.');
  source=new URL('https://krisha.kz/a/show/'+match[1]);
 }
 return {city,price:b.price,area:b.area,rooms:b.rooms,floor,floors,source:source.href,captured_at:b.captured_at};
}
function listingValues(row){return [row.city,row.price,row.area,row.rooms,row.floor,row.floors,row.source,row.captured_at]}
function projectData(b){const keys=['city','name','developer','address','completion','price','details','source'];const values=keys.map(k=>typeof b[k]==='string'&&b[k].trim()&&b[k].length<=(k==='source'?2048:500)?b[k].trim():null);if(values.some(v=>v===null)||!['almaty','astana','kyzylorda'].includes(values[0]))throw Error('Заполните все поля.');let u;try{u=new URL(values[7])}catch{throw Error('Укажите ссылку на источник.')}if(u.protocol!=='https:')throw Error('Ссылка должна начинаться с https://');return values}
async function body(req,limit=32768){const reader=req.body?.getReader();if(!reader)throw Error('Ожидается JSON.');let size=0,chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>limit){await reader.cancel();throw Error('Слишком большой запрос.')}chunks.push(value)}const buffer=new Uint8Array(size);let offset=0;for(const c of chunks){buffer.set(c,offset);offset+=c.length}try{return JSON.parse(new TextDecoder().decode(buffer))}catch{throw Error('Некорректный JSON.')}}
export default {async fetch(req,env){try{
 const url=new URL(req.url),path=url.pathname,method=req.method,db=env.DB;
 if(path.startsWith('/api/')){
  if(!['GET','HEAD'].includes(method)){if(req.headers.get('origin')!==url.origin)return json({error:'Запрос с другого сайта запрещён.'},403);if(!String(req.headers.get('content-type')||'').startsWith('application/json'))return json({error:'Ожидается JSON.'},415)}
  const account=await accountRoute(req,db,path,method,body);if(account)return json(account.data,account.status,account.cookie?{'Set-Cookie':account.cookie}:{});
  if(path==='/api/me'&&method==='GET'){if(tokenOk(req,env))return json({username:'Владелец БаспанаLab'});if(!req.headers.get('oai-authenticated-user-id'))return json({error:'Войдите как владелец.'},401);if(!owner(req,env))return json({error:'Управление доступно только владельцу сайта.'},403);return json({username:'Владелец БаспанаLab'})}
  if(path!=='/api/content'&&!owner(req,env))return json({error:'Требуется вход владельца.'},401);
  if(!db)return json({error:'База данных временно недоступна.'},503);await ensureData(db);
  if(path==='/api/content'&&method==='GET')return json(await content(db));
  if(!owner(req,env))return json({error:'Требуется вход владельца.'},401);
  if(path==='/api/admin/export'&&method==='GET')return json(await content(db),200,{'Content-Disposition':'attachment; filename="baspana-data.json"'});
  if(path==='/api/admin/listings/import'&&method==='POST'){
   const b=await body(req,131072);if(!b||!Array.isArray(b.listings)||b.listings.length<1||b.listings.length>100)throw Error('Импортируйте от 1 до 100 объявлений за раз.');
   const rows=b.listings.map(listingData),seen=new Set();for(const row of rows){if(seen.has(row.source))throw Error('В файле повторяется ссылка на объявление.');seen.add(row.source)}
   await db.batch(rows.map(row=>db.prepare('INSERT INTO listings(city,price,area,rooms,floor,floors,source,captured_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(source) DO UPDATE SET city=excluded.city,price=excluded.price,area=excluded.area,rooms=excluded.rooms,floor=excluded.floor,floors=excluded.floors,captured_at=excluded.captured_at').bind(...listingValues(row))));
   return json({ok:true,count:rows.length});
  }
  if(path==='/api/admin/listings'&&method==='POST'){
   const row=listingData(await body(req));if(await db.prepare('SELECT id FROM listings WHERE source=?').bind(row.source).first())return json({error:'Объявление с этой ссылкой уже есть. Измените его или используйте импорт для обновления.'},409);
   const r=await db.prepare('INSERT INTO listings(city,price,area,rooms,floor,floors,source,captured_at) VALUES(?,?,?,?,?,?,?,?)').bind(...listingValues(row)).run();return json({id:r.meta.last_row_id},201);
  }
  const listingMatch=path.match(/^\/api\/admin\/listings\/([1-9]\d*)$/);
  if(listingMatch&&['PUT','DELETE'].includes(method)){
   const id=Number(listingMatch[1]);if(!Number.isSafeInteger(id)||!await db.prepare('SELECT id FROM listings WHERE id=?').bind(id).first())return json({error:'Объявление не найдено.'},404);
   if(method==='DELETE')await db.prepare('DELETE FROM listings WHERE id=?').bind(id).run();
   else {const row=listingData(await body(req));if(await db.prepare('SELECT id FROM listings WHERE source=? AND id<>?').bind(row.source,id).first())return json({error:'Объявление с этой ссылкой уже есть.'},409);await db.prepare('UPDATE listings SET city=?,price=?,area=?,rooms=?,floor=?,floors=?,source=?,captured_at=? WHERE id=?').bind(...listingValues(row),id).run()}
   return json({ok:true});
  }
  if(path==='/api/admin/projects'&&method==='POST'){const p=projectData(await body(req)),r=await db.prepare('INSERT INTO projects(city,name,developer,address,completion,price,details,source) VALUES(?,?,?,?,?,?,?,?)').bind(...p).run();return json({id:r.meta.last_row_id},201)}
  const match=path.match(/^\/api\/admin\/projects\/(\d+)$/);if(match&&['PUT','DELETE'].includes(method)){const id=Number(match[1]);if(!await db.prepare('SELECT id FROM projects WHERE id=?').bind(id).first())return json({error:'Проект не найден.'},404);if(method==='DELETE')await db.prepare('DELETE FROM projects WHERE id=?').bind(id).run();else await db.prepare('UPDATE projects SET city=?,name=?,developer=?,address=?,completion=?,price=?,details=?,source=? WHERE id=?').bind(...projectData(await body(req)),id).run();return json({ok:true})}
  if(path==='/api/admin/prices'&&method==='PUT'){const b=await body(req);if(!Array.isArray(b.prices)||b.prices.length!==20||!/^\d{4}-(0[1-9]|1[0-2])$/.test(b.pricesPeriod))throw Error('Проверьте цены и период.');const cities=new Set(SEED.prices.map(r=>r.city)),seen=new Set();for(const r of b.prices){if(!cities.has(r.city)||seen.has(r.city)||![r.new_price,r.resale_price].every(n=>Number.isSafeInteger(n)&&n>0&&n<=100000000))throw Error('Проверьте цены и список городов.');seen.add(r.city)}await db.batch([...b.prices.map(r=>db.prepare('UPDATE prices SET new_price=?,resale_price=? WHERE city=?').bind(r.new_price,r.resale_price,r.city)),db.prepare("UPDATE settings SET value=? WHERE key='pricesPeriod'").bind(b.pricesPeriod)]);return json({ok:true})}
  return json({error:'Маршрут не найден.'},404);
 }
 if(!['GET','HEAD'].includes(method))return new Response(null,{status:405,headers});const routes={'/':'index.html','/privacy':'index.html','/plan':'index.html','/terms':'index.html','/legal.js':'legal.js','/account':'index.html','/account.js':'account.js','/money.js':'money.js','/logos.js':'logos.js','/deposits.js':'deposits.js','/home3d.js':'home3d.js','/budget-extras.js':'budget-extras.js','/delta-w.js':'delta-w.js','/dashboard':'index.html','/theme.css':'theme.css','/fonts/GolosText.ttf':'fonts/GolosText.ttf','/fonts/GolosText-OFL.txt':'fonts/GolosText-OFL.txt','/dashboard.js':'dashboard.js','/dashboard-home.webp':'dashboard-home.webp','/astana-map':'index.html','/astana-map.js':'astana-map.js','/astana-map-model.js':'astana-map-model.js','/astana-map-i18n.js':'astana-map-i18n.js','/astana-map.css':'astana-map.css','/astana-projects.json':'astana-projects.json','/vendor/leaflet.js':'vendor/leaflet.js','/vendor/leaflet.css':'vendor/leaflet.css','/vendor/leaflet.markercluster.js':'vendor/leaflet.markercluster.js','/vendor/MarkerCluster.css':'vendor/MarkerCluster.css','/vendor/leaflet-LICENSE.txt':'vendor/leaflet-LICENSE.txt','/vendor/markercluster-LICENSE.txt':'vendor/markercluster-LICENSE.txt','/matcher':'index.html','/matcher-engine.js':'matcher-engine.js','/matcher-i18n.js':'matcher-i18n.js','/matcher.js':'matcher.js','/matcher.css':'matcher.css','/mortgage-rules.json':'mortgage-rules.json','/calculator':'index.html','/rent':'index.html','/savings':'index.html','/developers':'index.html','/gbg':'index.html','/banks.js':'banks.js','/gbg.js':'gbg.js','/gbg-data.js':'gbg-data.js','/listings':'index.html','/prices':'index.html','/budget':'index.html','/scenarios':'index.html','/styles.css':'styles.css','/app.js':'app.js','/i18n.js':'i18n.js','/finance.js':'finance.js','/admin':'admin.html','/admin.js':'admin.js'};const plain=(text,type,maxAge)=>new Response(method==='HEAD'?null:text,{headers:{...headers,'Content-Type':type,'Cache-Control':'public, max-age='+maxAge}});
 if(path==='/robots.txt')return plain(robots(url.origin),'text/plain; charset=utf-8',3600);
 if(path==='/sitemap.xml')return plain(sitemap(url.origin),'application/xml; charset=utf-8',3600);
 if(path==='/favicon.svg'||path==='/favicon.ico')return plain(FAVICON,'image/svg+xml',86400);
 const file=routes[path]||(/^\/logos\/[a-z]+\.(svg|png|jpg)$/.test(path)&&Object.hasOwn(ASSETS,path.slice(1))?path.slice(1):undefined);if(!file)return new Response(method==='HEAD'?null:NOT_FOUND,{status:404,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});return new Response(method==='HEAD'?null:/\.(webp|ttf|png|jpg)$/.test(file)?Uint8Array.from(atob(ASSETS[file]),c=>c.charCodeAt(0)):file==='index.html'?withMeta(ASSETS[file],path,url.origin):ASSETS[file],{headers:{...headers,...(/\.(webp|ttf|png|jpg|svg)$/.test(file)?{'Cache-Control':'public, max-age=604800'}:{}),...(file==='admin.html'?{'X-Robots-Tag':'noindex'}:{}),'Content-Type':file.endsWith('.ttf')?'font/ttf':file.endsWith('.txt')?'text/plain; charset=utf-8':file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.json')?'application/json; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8'}});
 }catch(e){console.error('BaspanaLab request failed',e.message);return json({error:e.message?.startsWith('D1')?'Не удалось сохранить данные. Попробуйте позже.':e.message||'Ошибка запроса.'},400)}}};
