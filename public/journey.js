// "Үй алу жолы": a four-question plan built on the same rules engine as the mortgage matcher.
// Pure computation first (no DOM), rendering below. Nothing here is a bank decision.
import {MATCHER_DEFAULTS,MATCHER_CITIES,matchMortgages,annuityEstimate} from './matcher-engine.js';
import {mt,matcherReason} from './matcher.js';

export const journeyState={income:null,savings:null,city:'astana',age:null,marital:'single'};
const COMFORT_RATIO=0.4;
const byCity=(map,city)=>map?.[city]??map?.default??null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idx=lang=>Math.max(0,['kk','ru','en'].indexOf(lang));

export function journeyValid(i){
  return Number.isFinite(i.income)&&i.income>=1&&i.income<=1e9
    &&Number.isFinite(i.savings)&&i.savings>=0&&i.savings<=1e11
    &&Number.isInteger(i.age)&&i.age>=18&&i.age<=100
    &&MATCHER_CITIES.some(c=>c[0]===i.city)&&['single','married','singleParent'].includes(i.marital);
}

// For every programme: the highest price that keeps the payment within 40% of income
// at the programme's top rate, then ask the matcher about exactly that price.
export function computeJourney(input,rules,{today=new Date()}={}){
  if(!journeyValid(input)||!rules)return {valid:false,options:[],best:null};
  const options=[];
  for(const program of rules.programs){
    const rate=program.rate.max,years=Math.min(20,program.maxYears);
    if(years<program.minYears)continue;
    const downPct=program.downPercentByCity?.[input.city]??program.downPercent;
    const factor=annuityEstimate(1e6,rate,years).payment/1e6;
    let price=Math.min(input.savings/(downPct/100),input.savings+input.income*COMFORT_RATIO/factor);
    const cap=byCity(program.maxPriceByCity,input.city);if(cap)price=Math.min(price,cap);
    const maxLoan=byCity(program.maxLoanByCity,input.city)??program.maxLoan;if(maxLoan)price=Math.min(price,input.savings+maxLoan);
    price=Math.floor(price/100000)*100000;
    if(!(price>input.savings))continue;
    const profile={...MATCHER_DEFAULTS,income:input.income,debtPayments:0,age:input.age,marital:input.marital,downPayment:input.savings,price,years,city:input.city};
    const match=matchMortgages(profile,rules,{today});
    if(!match.valid)continue;
    const result=match.results.find(r=>r.id===program.id);
    if(result)options.push({id:program.id,program,price,years,result});
  }
  const rank={eligible:0,conditional:1,ineligible:2};
  const usable=options.filter(o=>o.result.status!=='ineligible').sort((a,b)=>rank[a.result.status]-rank[b.result.status]||b.price-a.price);
  return {valid:true,options,usable,best:usable[0]??null,blocked:options.length-usable.length};
}

const STEPS=[
 [['Бюджетті анықтаңыз','Определите бюджет','Set your budget'],['Табысыңыз бен жинағыңызға қарай шамаңызды біліңіз. Мұны осы бетте жасадыңыз.','Узнайте свои возможности по доходу и накоплениям. Это вы сделали на этой странице.','Learn what your income and savings allow. You just did this on this page.']],
 [['Қарыздарыңызды тексеріңіз','Проверьте обязательства','Check your obligations'],['Басқа несиелер мен кешіктірілген төлемдерді жинап көріңіз: олар банктің шешіміне әсер етеді.','Соберите данные о других кредитах и просрочках: они влияют на решение банка.','List other loans and late payments: they influence the bank’s decision.']],
 [['Бастапқы жарнаны жинаңыз','Накопите первый взнос','Save the down payment'],['Жарнаға қосымша бағалау, нотариус және сақтандыру шығындарын жоспарлаңыз.','Помимо взноса, заложите расходы на оценку, нотариуса и страхование.','Besides the deposit, plan for valuation, notary and insurance costs.']],
 [['Бағдарламаны таңдаңыз','Выберите программу','Choose a programme'],['Жоғарыдағы бағдарламалардың шарттарын өз жағдайыңызға тексеріп, толық нәтижені ипотека іріктеу бетінде қараңыз.','Проверьте условия программ выше на себя и посмотрите полный результат на странице подбора ипотеки.','Check the programme terms above against your situation and see the full result on the matcher page.']],
 [['Банктен алдын ала жауап алыңыз','Получите предварительный ответ банка','Get a bank pre-approval'],['Үй іздемес бұрын банкке барып, өзіңізге берілетін сома мен шарттарды нақтылаңыз.','Прежде чем искать жильё, уточните в банке сумму и условия для вас.','Before house-hunting, ask the bank what amount and terms it can offer you.']],
 [['Үйді таңдаңыз және тексеріңіз','Выберите и проверьте жильё','Choose and check the home'],['Құрылыс компаниясын, рұқсат құжаттарын және үйдің құқықтық жағдайын сатып алар алдында тексеріңіз.','Перед покупкой проверьте застройщика, разрешительные документы и юридическую чистоту жилья.','Before buying, check the developer, permits and the legal status of the property.']],
 [['Шартқа қол қойыңыз','Подпишите договор','Sign the contract'],['Сатып алу және ипотека шарттарын мұқият оқып, меншік құқығын ресми тіркетіңіз.','Внимательно прочитайте договоры купли-продажи и ипотеки и официально зарегистрируйте право собственности.','Read the purchase and mortgage contracts carefully and have the ownership registered.']]
];

export function renderJourney({lang,rules,rulesFailed,prices}){
  const n=idx(lang),T=(kk,ru,en)=>[kk,ru,en][n],s=journeyState;
  const val=v=>v==null?'':esc(v);
  const field=(id,label,control)=>`<div class="field"><label for="j-${id}">${label}</label>${control}</div>`;
  const cities=MATCHER_CITIES.filter(c=>c[0]!=='other');
  return `<div class="page-heading journey-heading"><div><h1>${T('Үйге апаратын жолыңыз','Ваш путь к дому','Your path to a home')}</h1><p>${T('Бес қысқа сұраққа жауап беріңіз: қанша үйге шамаңыз жететінін, қай ипотека сәйкес келетінін және келесі қадамдарды көресіз.','Ответьте на пять коротких вопросов: узнайте, на какое жильё хватает средств, какая ипотека подходит и каковы следующие шаги.','Answer five short questions to see what you can afford, which mortgage fits and what to do next.')}</p></div></div>
  <form class="panel journey-form" id="journeyForm" novalidate>
    ${field('income',T('Айлық таза табыс, ₸','Чистый доход в месяц, ₸','Net monthly income, ₸'),`<input id="j-income" data-journey-field="income" type="number" min="1" max="1000000000" step="10000" inputmode="numeric" value="${val(s.income)}" placeholder="500000">`)}
    ${field('savings',T('Қолдағы жинақ (бастапқы жарна), ₸','Накопления (первый взнос), ₸','Savings (down payment), ₸'),`<input id="j-savings" data-journey-field="savings" type="number" min="0" max="100000000000" step="100000" inputmode="numeric" value="${val(s.savings)}" placeholder="3000000">`)}
    ${field('city',T('Қала','Город','City'),`<select id="j-city" data-journey-field="city">${cities.map(c=>`<option value="${c[0]}"${s.city===c[0]?' selected':''}>${esc(c[1+n])}</option>`).join('')}</select>`)}
    ${field('age',T('Жасыңыз','Ваш возраст','Your age'),`<input id="j-age" data-journey-field="age" type="number" min="18" max="100" step="1" inputmode="numeric" value="${val(s.age)}" placeholder="30">`)}
    ${field('marital',T('Отбасы жағдайы','Семейное положение','Family status'),`<select id="j-marital" data-journey-field="marital">${[['single',T('Жалғызбын','Один/одна','Single')],['married',T('Отбасылымын','В браке','Married')],['singleParent',T('Жалғызбасты ата-анамын','Одинокий родитель','Single parent')]].map(([v,l])=>`<option value="${v}"${s.marital===v?' selected':''}>${l}</option>`).join('')}</select>`)}
  </form>
  <div id="journeyResult" aria-live="polite">${renderJourneyResult({lang,rules,rulesFailed,prices})}</div>`;
}

export function renderJourneyResult({lang,rules,rulesFailed,prices}){
  const n=idx(lang),T=(kk,ru,en)=>[kk,ru,en][n],s=journeyState;
  const locale=['kk-KZ','ru-RU','en-GB'][n],money=v=>new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(Math.round(v))+' ₸',num=v=>new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(v);
  if(rulesFailed)return `<div class="panel journey-note" role="alert"><p>${T('Ипотека ережелері жүктелмеді. Бетті жаңартып көріңіз.','Правила ипотеки не загрузились. Обновите страницу.','Mortgage rules failed to load. Refresh the page.')}</p></div>`;
  if(!rules)return `<div class="panel journey-note" role="status"><p>${T('Жүктелуде…','Загрузка…','Loading…')}</p></div>`;
  if(!journeyValid(s))return `<div class="panel journey-note"><p>${T('Табыс, жинақ және жасыңызды енгізіңіз: жоспар осы жерде пайда болады.','Введите доход, накопления и возраст: здесь появится ваш план.','Enter your income, savings and age and your plan will appear here.')}</p></div>${stepsBlock(n,T)}`;
  const r=computeJourney(s,rules);
  const cityRow=MATCHER_CITIES.find(c=>c[0]===s.city),priceRow=prices?.find(p=>p.city===cityRow?.[1]);
  const range=(a,b)=>Math.abs(a-b)<1?money(b):money(a)+' – '+money(b);
  const statusLabel=st=>st==='eligible'?mt('eligible',lang):mt('conditional',lang);
  let head;
  if(!r.best){
    head=`<section class="panel journey-hero journey-empty"><span class="journey-kicker">${T('Нәтиже','Результат','Result')}</span><h2>${T('Қазіргі жинақпен бағдарламалардың бірде-біріне жету қиын','С текущими накоплениями до программ пока не дотянуться','With current savings no programme is within reach yet')}</h2><p>${T('Бастапқы жарнаны көбейтсеңіз немесе табысты растасаңыз, нұсқалар пайда болады. Қанша жинау керегін есептеп көріңіз.','Если увеличить первый взнос или подтвердить доход, появятся варианты. Посчитайте, сколько нужно накопить.','Build a larger down payment or confirm more income and options appear. Work out how much to save.')}</p><div class="journey-actions"><a class="button primary" href="/savings" data-nav="savings">${T('Жинақ жоспары','План накоплений','Savings plan')}</a><a class="button" href="/matcher" data-nav="matcher">${T('Барлық бағдарламалар','Все программы','All programmes')}</a></div></section>`;
  }else{
    const b=r.best,est=b.result.estimate,area=priceRow?.new_price?b.price/priceRow.new_price:null;
    head=`<section class="panel journey-hero"><span class="journey-kicker">${T('Сіздің мүмкіндігіңіз','Ваши возможности','Your range')}</span>
    <h2>${T('Шамамен','Примерно до','About')} <strong>${money(b.price)}</strong> ${T('дейін үй алуға болады','можно купить жильё','is the home price you can aim for')}</h2>
    <dl class="journey-facts">
     <div><dt>${T('Айлық төлем','Платёж в месяц','Monthly payment')}</dt><dd>${est?range(est.low.payment,est.high.payment):T('банк есептейді','считает банк','bank calculates')}</dd></div>
     <div><dt>${T('Бастапқы жарна','Первый взнос','Down payment')}</dt><dd>${money(s.savings)}</dd></div>
     ${area?`<div><dt>${T('Шамамен көлемі','Примерная площадь','Approx. area')}</dt><dd>${num(area)} m²</dd></div>`:''}
    </dl>
    <p class="journey-basis">${b.result.status==='eligible'?T('Есеп «'+esc(b.program.name[lang]??b.program.name.kk)+'» бағдарламасы бойынша, төлем табысыңыздың 40%-ынан аспайды.','Расчёт по программе «'+esc(b.program.name[lang]??b.program.name.kk)+'»; платёж не выше 40% дохода.','Based on “'+esc(b.program.name[lang]??b.program.name.kk)+'”; the payment stays within 40% of income.'):T('Есеп «'+esc(b.program.name[lang]??b.program.name.kk)+'» бағдарламасы бойынша. Кейбір шарттарды растау керек (төменде).','Расчёт по программе «'+esc(b.program.name[lang]??b.program.name.kk)+'». Часть условий нужно подтвердить (ниже).','Based on “'+esc(b.program.name[lang]??b.program.name.kk)+'”. Some conditions need confirmation (below).')}${area?' '+T('Қала бойынша орташа жаңа үй бағасы м² үшін '+money(priceRow.new_price)+'.','Средняя цена нового жилья в городе: '+money(priceRow.new_price)+' за м².','City average for new homes: '+money(priceRow.new_price)+' per m².'):''}</p></section>`;
  }
  const cards=(r.usable||[]).slice(0,3).map(o=>{
    const est=o.result.estimate,issues=o.result.checks.filter(c=>c.kind!=='pass').slice(0,2);
    return `<article class="journey-card journey-${o.result.status}"><header><span>${esc(o.program.bank)}</span><h3>${esc(o.program.name[lang]??o.program.name.kk)}</h3><em>${statusLabel(o.result.status)}</em></header>
    <dl><div><dt>${T('Баға шегі','Потолок цены','Price ceiling')}</dt><dd>${money(o.price)}</dd></div><div><dt>${T('Айлық төлем','Платёж','Payment')}</dt><dd>${est?range(est.low.payment,est.high.payment):'—'}</dd></div><div><dt>${T('Ең аз жарна','Мин. взнос','Min. down')}</dt><dd>${money(o.result.minDown)}</dd></div></dl>
    ${issues.length?`<ul>${issues.map(c=>`<li>${esc(matcherReason(c,lang))}</li>`).join('')}</ul>`:''}</article>`;
  }).join('');
  const programs=cards?`<section class="journey-section"><h2>${T('Сізге сәйкес бағдарламалар','Подходящие вам программы','Programmes that fit you')}</h2><div class="journey-cards">${cards}</div>${r.blocked?`<p class="journey-small">${T(r.blocked+' бағдарлама қазір сәйкес келмейді. Себептерін ипотека іріктеу бетінен қараңыз.',r.blocked+' программ сейчас не подходят. Причины смотрите на странице подбора ипотеки.',r.blocked+' programmes do not fit right now. See the reasons on the matcher page.')}</p>`:''}</section>`:'';
  const steps=stepsBlock(n,T);
  const cta=`<section class="journey-section journey-next"><h2>${T('Келесі қадам','Что дальше','What next')}</h2><div class="journey-actions">${r.best?`<button type="button" class="button primary" data-action="journeyMatcher">${T('Ипотеканы толық тексеру','Полная проверка ипотеки','Run the full mortgage check')}</button><button type="button" class="button" data-action="journeyHomes">${s.city==='astana'?T('Бюджетіме сай ЖК картада','ЖК по бюджету на карте','Homes in budget on the map'):T('Бюджетіме сай үйлер','Жильё по бюджету','Homes in budget')}</button>`:''}<a class="button" href="/calculator" data-nav="mortgage">${T('Ипотека калькуляторы','Ипотечный калькулятор','Mortgage calculator')}</a></div></section>`;
  const note=`<p class="journey-disclaimer">${esc(mt('disclaimer',lang))} ${esc(mt('checked',lang))}: ${esc(rules.verifiedAt)}.</p>`;
  return head+programs+steps+cta+note;
}
function stepsBlock(n,T){
  return `<section class="journey-section"><h2>${T('Үй алу қадамдары','Шаги к покупке','Steps to buy a home')}</h2><ol class="journey-steps">${STEPS.map(([title,text],i)=>`<li class="${i===0?'is-done':''}"><span class="journey-num">${i+1}</span><div><h3>${title[n]}</h3><p>${text[n]}</p></div></li>`).join('')}</ol></section>`;
}
