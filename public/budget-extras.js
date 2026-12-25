// Extra sections under the budget calculator: structure of the purchase, payment/term matrix, city comparison.
import {mortgage,purchasingPower} from './finance.js';
import {homeSize} from './home3d.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Area the budget buys in every city, largest first.
export function cityAreas({budget,prices,market}){
  const p=purchasingPower(budget);
  return (prices||[]).map(r=>({city:r.city,price:market==='new'?r.new_price:r.resale_price})).filter(r=>r.price>0&&p.price>0).map(r=>({...r,area:p.price/r.price})).sort((a,b)=>b.area-a.area);
}
// Caption of the 3D view; also announced to screen readers when the city changes.
export function homeCaption({area,city,lang,translate}){
  const n=Math.max(0,['kk','ru','en'].indexOf(lang)),L=(a,b,c)=>[a,b,c][n],num=v=>new Intl.NumberFormat(['kk-KZ','ru-RU','en-GB'][n],{maximumFractionDigits:1}).format(v),{w,d}=homeSize(area);
  return `<span>${esc(translate(city))}</span><strong>${num(area)} m²</strong><small>${L('шамамен','примерно','about')} ${num(w)} × ${num(d)} ${L('м','м','m')}</small>`;
}
export function renderBudgetExtras({period,budget,prices,lang,market,city,translate}){
  const n=Math.max(0,['kk','ru','en'].indexOf(lang)),L=(a,b,c)=>[a,b,c][n],locale=['kk-KZ','ru-RU','en-GB'][n];
  const num=(v,d=0)=>new Intl.NumberFormat(locale,{maximumFractionDigits:d}).format(v),money=v=>num(Math.round(v))+' ₸';
  const ok=['deposit','monthly','rate','years'].every(k=>Number.isFinite(budget[k]))&&budget.monthly>0&&budget.years>=1&&budget.deposit>=0;
  if(!ok)return '';
  const p=purchasingPower(budget);
  if(!(p.price>0))return '';
  const downPct=Math.min(100,budget.deposit/p.price*100);
  const m=mortgage({price:p.price,down:downPct,rate:budget.rate,years:budget.years});
  const loanPct=100-downPct,interestPct=m.total>0?m.interest/m.total*100:0;
  const bar=`<section class="panel bu-panel"><h2>${L('Сатып алу құрылымы','Из чего состоит покупка','What the purchase is made of')}</h2><p class="bu-lead">${L('Үйдің бағасы мен несие бойынша жалпы төлем ішіндегі үлесіңіз.','Доли вашего взноса, кредита и процентов в общей стоимости.','Shares of your deposit, loan principal and interest in the total cost.')}</p>
  <div class="bu-bar" role="img" aria-label="${L('Құрылым','Структура','Structure')}"><i class="bu-seg d" style="flex:${Math.max(budget.deposit,1)}"></i><i class="bu-seg l" style="flex:${Math.max(p.principal,1)}"></i><i class="bu-seg i" style="flex:${Math.max(m.interest,1)}"></i></div>
  <ul class="bu-legend"><li><i class="d"></i>${L('Бастапқы жарна','Первый взнос','Deposit')} <b>${money(budget.deposit)}</b></li><li><i class="l"></i>${L('Несие','Кредит','Loan')} <b>${money(p.principal)}</b></li><li><i class="i"></i>${L('Пайыз','Проценты','Interest')} <b>${money(m.interest)}</b></li></ul>
  <p class="bu-total">${L('Барлығы төленеді','Всего вы заплатите','You will pay in total')}: <b>${money(budget.deposit+m.total)}</b> · ${num(budget.years)} ${L('жыл','лет','years')}</p></section>`;
  let cities='';
  if(prices?.length){
    const list=cityAreas({budget,prices,market});
    const chosen=list.find(r=>r.city===city)||list[0];
    const top=Math.max(...list.map(r=>r.area));
    cities=`<section class="panel bu-panel bu-wide"><h2>${L('Бюджетіңізге қанша шаршы метр жетеді','Сколько квадратов по вашему бюджету','How many square metres your budget buys')}</h2><p class="bu-lead">${L('Қалалар бойынша орташа баға негізінде.','По средним ценам городов.','Based on average city prices.')} ${esc(period)}</p><div class="field bu-market"><label for="budgetMarket">${L('Нарық','Рынок','Market')}</label><select id="budgetMarket"><option value="new"${market==='new'?' selected':''}>${L('Жаңа тұрғын үй','Новостройки','New builds')}</option><option value="resale"${market==='resale'?' selected':''}>${L('Қайталама тұрғын үй','Вторичное жильё','Resale')}</option></select></div><div class="bu-home"><figure class="home3d" id="home3d"><figcaption id="home3dCaption" aria-live="polite">${homeCaption({area:chosen.area,city:chosen.city,lang,translate})}</figcaption><canvas role="img" aria-label="${L('Осы аудандағы пәтердің 3D көрінісі','3D-вид квартиры такой площади','3D view of a flat of this size')}"></canvas><div class="home3d-turn"><button type="button" data-home-turn="-1" aria-label="${L('Солға бұру','Повернуть влево','Turn left')}"><i class="bx bx-rotate-left" aria-hidden="true"></i></button><button type="button" data-home-turn="1" aria-label="${L('Оңға бұру','Повернуть вправо','Turn right')}"><i class="bx bx-rotate-right" aria-hidden="true"></i></button></div><p>${L('Еденнің бір шаршысы — 1 m². Саусақпен немесе тінтуірмен бұрыңыз. Пішіні шартты, нақты жоспар әр үйде әртүрлі.','Одна клетка пола — 1 m². Поворачивайте пальцем или мышью. Форма условная, реальная планировка у каждого дома своя.','One floor tile is 1 m². Drag to turn. The shape is illustrative; real layouts differ.')}</p></figure>
    <div><p class="bu-pick">${L('Қаланы таңдаңыз','Выберите город','Choose a city')}</p><ul class="bu-cities">${list.map(r=>`<li class="${r.city===chosen.city?'is-city':''}"><button type="button" data-budget-city="${esc(r.city)}" aria-pressed="${r.city===chosen.city}"><span>${esc(translate(r.city))}</span><div class="bu-track"><i style="width:${Math.max(4,r.area/top*100)}%"></i></div><b>${num(r.area,1)} m²</b></button></li>`).join('')}</ul></div></div></section>`;
  }
  const tips=`<section class="panel bu-panel bu-wide bu-tips"><h2>${L('Бюджетті қалай арттыруға болады','Как увеличить бюджет','How to stretch your budget')}</h2><div class="bu-tip-grid"><div><b>${L('Жарнаны көбейтіңіз','Увеличьте взнос','Raise the deposit')}</b><p>${L('Әр қосымша жарна несиені азайтады және пайызды кемітеді.','Каждый дополнительный тенге взноса уменьшает кредит и проценты.','Every extra tenge of deposit shrinks the loan and the interest.')}</p></div><div><b>${L('Мерзімді салыстырыңыз','Сравните сроки','Compare terms')}</b><p>${L('Ұзақ мерзім — төлем аз, бірақ артық төлем көп.','Длинный срок — платёж меньше, переплата больше.','A longer term lowers the payment but raises the overpayment.')}</p></div><div><b>${L('Жеңілдетілген бағдарламаны тексеріңіз','Проверьте льготные программы','Check subsidised programmes')}</b><p>${L('Мемлекеттік бағдарламалардың мөлшерлемесі төмен болуы мүмкін.','У государственных программ ставка может быть ниже рыночной.','State programmes can offer a rate below the market.')}</p><a class="button small" href="/matcher" data-nav="matcher">${L('Ипотека іріктеу','Подбор ипотеки','Mortgage matcher')}</a></div></div></section>`;
  return `<div class="bu">${cities}${bar}${tips}</div>`;
}
