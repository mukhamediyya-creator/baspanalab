// Net-capital comparison "buy with a mortgage" vs "rent and invest the difference" (ΔW model).
// Conventions are fixed and documented: month-end contributions, monthly rent indexation
// R_t=R0(1+gR)^((t-1)/12), price P_t=P0(1+g)^(t/12), upkeep 1%/yr of current value, effective deposit rate.
export const DELTA_DEFAULTS={price:36000000,downPct:20,buyCostPct:1,rate:14,years:20,rent:200000,rentGrowth:6,priceGrowth:5,deposit:10,budget:550000,horizon:10,upkeepPct:1,salePct:2};
const LIMITS={price:[1e6,1e10],downPct:[0,90],buyCostPct:[0,10],rate:[0,60],years:[1,40],rent:[1,1e8],rentGrowth:[0,40],priceGrowth:[-10,40],deposit:[0,60],budget:[1,1e9],horizon:[1,40],upkeepPct:[0,10],salePct:[0,20]};
export function deltaWValid(p){
  const errors=[];
  for(const [k,[lo,hi]] of Object.entries(LIMITS))if(!Number.isFinite(p[k])||p[k]<lo||p[k]>hi)errors.push(k);
  if(!errors.length&&(!Number.isInteger(p.years)||!Number.isInteger(p.horizon)))errors.push('horizon');
  return errors;
}
export function deltaW(p){
  const P0=p.price,down=P0*p.downPct/100,cost=P0*p.buyCostPct/100,loan=P0-down;
  const n=p.years*12,r=p.rate/1200;
  const pay=loan===0?0:r===0?loan/n:loan*r/(1-(1+r)**-n);
  const dm=(1+p.deposit/100)**(1/12)-1,T=p.horizon*12;
  let fundB=0,fundR=down+cost,debt=loan,shortfall=null;
  const rows=[{year:0,buy:down+cost>0?P0*(1-p.salePct/100)-loan:0,rent:fundR}];
  rows[0].buy=P0*(1-p.salePct/100)-loan;
  for(let m=1;m<=T;m++){
    const value=P0*(1+p.priceGrowth/100)**(m/12);
    const rent=p.rent*(1+p.rentGrowth/100)**((m-1)/12);
    const costB=pay+value*p.upkeepPct/1200;
    if(shortfall===null&&(p.budget<costB||p.budget<rent))shortfall=m;
    fundB=fundB*(1+dm)+Math.max(0,p.budget-costB);
    fundR=fundR*(1+dm)+Math.max(0,p.budget-rent);
    debt=r===0?debt-pay:debt*(1+r)-pay;
    if(m%12===0)rows.push({year:m/12,buy:fundB+value*(1-p.salePct/100)-Math.max(debt,0),rent:fundR});
  }
  const value=P0*(1+p.priceGrowth/100)**p.horizon;
  const equity=value*(1-p.salePct/100)-Math.max(debt,0);
  const buy=fundB+equity,rent=fundR;
  return {payment:pay,value,debt:Math.max(debt,0),fundB,equity,buy,rent,delta:buy-rent,shortfall,rows};
}
function root(f,lo,hi){
  const a=f(lo),b=f(hi);
  if(!Number.isFinite(a)||!Number.isFinite(b)||a*b>0)return null;
  for(let i=0;i<80;i++){const mid=(lo+hi)/2,v=f(mid);if(a*v<=0)hi=mid;else lo=mid;}
  return (lo+hi)/2;
}
export const breakEvenGrowth=p=>root(x=>deltaW({...p,priceGrowth:x}).delta,-10,40);
export const breakEvenRate=p=>root(x=>deltaW({...p,rate:x}).delta,0,60);

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idx=lang=>Math.max(0,['kk','ru','en'].indexOf(lang));
export function renderDeltaW({lang,params}){
  const n=idx(lang),T=(a,b,c)=>[a,b,c][n];
  const f=(key,label,unit,step='any')=>`<div class="field"><label for="dw-${key}">${label}</label><div class="input-wrap"><input id="dw-${key}" type="number" inputmode="decimal" step="${step}" value="${esc(params[key])}" data-delta="${key}"><span class="unit">${unit}</span></div></div>`;
  return `<section class="panel dw" id="deltaW"><div class="dw-head"><span class="dw-kicker">${T('ҒЫЛЫМИ МОДЕЛЬ','НАУЧНАЯ МОДЕЛЬ','RESEARCH MODEL')}</span><h2>${T('Таза капитал: ипотека ма, жалдау мен жинақ па?','Чистый капитал: ипотека или аренда с накоплением?','Net capital: mortgage or rent and invest?')}</h2><p>${T('Екі стратегияға бірдей бастапқы қаражат пен ай сайынғы бюджет беріледі. Кезең соңындағы таза капитал салыстырылады: ΔW = сатып алу − жалдау.','Обе стратегии получают одинаковые начальные средства и месячный бюджет. Сравнивается чистый капитал в конце периода: ΔW = покупка − аренда.','Both strategies get the same starting money and monthly budget. Net capital at the end is compared: ΔW = buy − rent.')}</p></div>
  <div class="dw-grid">${f('price',T('Пәтер бағасы','Цена квартиры','Home price'),'₸','100000')}${f('downPct',T('Бастапқы жарна','Первый взнос','Down payment'),'%')}${f('rate',T('Ипотека мөлшерлемесі','Ставка ипотеки','Mortgage rate'),'%')}${f('years',T('Ипотека мерзімі','Срок ипотеки','Mortgage term'),T('жыл','лет','yrs'),'1')}${f('rent',T('Жалдау ақысы (айына)','Аренда (в месяц)','Rent (per month)'),'₸','10000')}${f('rentGrowth',T('Жалдау өсімі','Рост аренды','Rent growth'),T('% жылына','% в год','% / yr'))}${f('priceGrowth',T('Баға өсімі','Рост цены жилья','Price growth'),T('% жылына','% в год','% / yr'))}${f('deposit',T('Депозит кірісі (тиімді)','Доходность депозита (эфф.)','Deposit yield (effective)'),T('% жылына','% в год','% / yr'))}${f('budget',T('Ай сайынғы бюджет','Месячный бюджет','Monthly budget'),'₸','10000')}${f('horizon',T('Есеп кезеңі','Горизонт расчёта','Horizon'),T('жыл','лет','yrs'),'1')}</div>
  <div id="deltaWResult" aria-live="polite">${renderDeltaWResult({lang,params})}</div></section>`;
}
export function renderDeltaWResult({lang,params}){
  const n=idx(lang),T=(a,b,c)=>[a,b,c][n],locale=['kk-KZ','ru-RU','en-GB'][n];
  const mln=v=>new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2}).format(v/1e6)+' '+T('млн ₸','млн ₸','m ₸');
  const sgn=v=>(v>0?'+':v<0?'−':'')+mln(Math.abs(v));
  const bad=deltaWValid(params);
  if(bad.length)return `<p class="dw-warn" role="alert">${T('Енгізілген мәндерді тексеріңіз: шектен тыс немесе бос өріс бар.','Проверьте значения: есть пустое или недопустимое поле.','Check the values: a field is empty or out of range.')}</p>`;
  const r=deltaW(params),g=breakEvenGrowth(params),rt=breakEvenRate(params),pct=v=>v==null?'—':new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(v)+'%';
  const buyWins=r.delta>0;
  const verdict=Math.abs(r.delta)<1e4?T('Нәтиже шамамен тең','Результат почти равен','Roughly equal'):buyWins?T('Осы жорамалдарда сатып алу тиімдірек','При этих допущениях выгоднее покупка','Under these assumptions buying comes out ahead'):T('Осы жорамалдарда жалдау мен жинақтау тиімдірек','При этих допущениях выгоднее аренда с накоплением','Under these assumptions renting and investing comes out ahead');
  const warn=r.shortfall?`<p class="dw-warn" role="alert">${T(`Бюджет ${r.shortfall}-айдан бастап тұрғын үй шығынын жаппайды. Есепте жетіспеген қаржы қарызға алынбайды: жинаққа 0 ₸ салынады.`,`Бюджета не хватает на жильё с месяца ${r.shortfall}. Недостающее в расчёте не занимается: в накопления идёт 0 ₸.`,`From month ${r.shortfall} the budget does not cover housing costs. The model does not borrow the gap: 0 ₸ goes to savings.`)}</p>`:'';
  const W=560,H=190,pad=34,max=Math.max(...r.rows.flatMap(x=>[x.buy,x.rent]),1),min=Math.min(...r.rows.flatMap(x=>[x.buy,x.rent]),0),ny=r.rows.length-1||1;
  const X=i=>pad+(W-pad-8)*i/ny,Y=v=>H-22-(H-34)*(v-min)/(max-min||1);
  const path=k=>r.rows.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x[k]).toFixed(1)).join('');
  const chart=`<svg class="dw-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Екі стратегияның таза капиталы','Чистый капитал двух стратегий','Net capital of both strategies')}"><line x1="${pad}" x2="${W-8}" y1="${H-22}" y2="${H-22}" stroke="#cfe0d6"/><path d="${path('rent')}" fill="none" stroke="#e0a83a" stroke-width="3"/><path d="${path('buy')}" fill="none" stroke="#0f3731" stroke-width="3"/><text x="${pad}" y="${H-6}" font-size="11" fill="#5b796c">0</text><text x="${W-8}" y="${H-6}" font-size="11" text-anchor="end" fill="#5b796c">${params.horizon} ${T('жыл','лет','yrs')}</text><text x="${pad}" y="12" font-size="11" fill="#5b796c">${mln(max)}</text></svg>`;
  return `${warn}<div class="dw-out"><div class="dw-card buy"><span>${T('Сатып алу','Покупка','Buy')}</span><strong>${mln(r.buy)}</strong><small>${T('таза капитал','чистый капитал','net capital')}</small></div><div class="dw-card rent"><span>${T('Жалдау + жинақ','Аренда + накопления','Rent + invest')}</span><strong>${mln(r.rent)}</strong><small>${T('таза капитал','чистый капитал','net capital')}</small></div><div class="dw-card delta ${buyWins?'pos':'neg'}"><span>ΔW</span><strong>${sgn(r.delta)}</strong><small>${verdict}</small></div></div>
  <div class="dw-legend"><i class="b"></i>${T('Сатып алу','Покупка','Buy')} <i class="r"></i>${T('Жалдау + жинақ','Аренда + накопления','Rent + invest')}</div>${chart}
  <dl class="dw-facts"><div><dt>${T('Ипотека төлемі','Платёж по ипотеке','Mortgage payment')}</dt><dd>${new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(r.payment)} ₸</dd></div><div><dt>${T('Қарыз қалдығы','Остаток долга','Remaining debt')}</dt><dd>${mln(r.debt)}</dd></div><div><dt>${T('Сатудан кейінгі меншікті капитал','Капитал в жилье после продажи','Equity after sale')}</dt><dd>${mln(r.equity)}</dd></div><div><dt>${T('Шекаралық баға өсімі g* (ΔW=0)','Граничный рост цены g* (ΔW=0)','Break-even price growth g* (ΔW=0)')}</dt><dd>${pct(g)}</dd></div><div><dt>${T('Шекаралық ипотека мөлшерлемесі r*','Граничная ставка ипотеки r*','Break-even mortgage rate r*')}</dt><dd>${pct(rt)}</dd></div></dl>
  <p class="dw-note">${T('Бұл болжам емес, модель: баға өсімі, жалдау, депозит және мөлшерлеме кезең бойы тұрақты деп алынады; ұстау шығыны жылына 1%, сату шығыны 2%, сатып алу шығыны 1%. Нәтиже нақты қаржылық кеңес емес.','Это не прогноз, а модель: рост цен, аренда, депозит и ставка постоянны весь период; содержание 1% в год, продажа 2%, покупка 1%. Результат не является финансовым советом.','This is a model, not a forecast: price growth, rent, deposit and rate are constant; upkeep 1%/yr, selling cost 2%, buying cost 1%. Not financial advice.')}</p>`;
}
