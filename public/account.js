// Visitor account: sign up, sign in, own profile, delete. The server never receives more than this form shows.
import {MATCHER_CITIES,MATCHER_DEFAULTS} from './matcher-engine.js';
import {plain} from './money.js';

export const account={user:null,loaded:false,failed:false};
let mode='login',message=null,busy=false;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idx=lang=>Math.max(0,['kk','ru','en'].indexOf(lang));
const ERRORS={
 username:['Ник 3–24 таңба: әріп, сан, _ . -','Ник 3–24 символа: буквы, цифры, _ . -','Nickname: 3–24 letters, digits, _ . -'],
 password:['Пароль кемінде 8 таңба болсын және никпен бірдей болмасын.','Пароль не короче 8 символов и не совпадает с ником.','Password needs at least 8 characters and must differ from the nickname.'],
 name:['Аты мен тегіңізді әріппен жазыңыз.','Напишите имя и фамилию буквами.','Enter your first and last name using letters.'],
 consent:['Құпиялылық саясатымен келісуді белгілеңіз.','Отметьте согласие с политикой конфиденциальности.','Please accept the privacy policy.'],
 taken:['Бұл ник бос емес.','Этот ник уже занят.','That nickname is taken.'],
 credentials:['Ник немесе пароль дұрыс емес.','Неверный ник или пароль.','Wrong nickname or password.'],
 limit:['Әрекет тым көп. Біраздан кейін қайталаңыз.','Слишком много попыток. Повторите позже.','Too many attempts. Try again later.'],
 session:['Қайта кіріңіз.','Войдите заново.','Please sign in again.'],
 profile:['Деректерді тексеріңіз: мән шектен тыс.','Проверьте данные: значение вне диапазона.','Check your data: a value is out of range.'],
 network:['Серверге қосылу мүмкін болмады.','Не удалось связаться с сервером.','Could not reach the server.'],
 saved:['Сақталды.','Сохранено.','Saved.'],
 deleted:['Тіркелгі мен деректер жойылды.','Аккаунт и данные удалены.','Account and data deleted.']
};
async function api(path,method='GET',body){
  const response=await fetch(path,{method,credentials:'same-origin',headers:method==='GET'?{}:{'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(body||{})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||'network');
  return data;
}
export async function loadAccount(){
  try{account.user=(await api('/api/account')).user;account.failed=false;}catch{account.failed=true;}
  account.loaded=true;
}
// Fill the mortgage check from the saved profile without overwriting what the visitor already typed.
// When the signed-in user or their saved data changes, earlier values are cleared first, so that
// one person's numbers never stay on screen for the next person on a shared computer.
let applied='null';
const FIELDS={income:'income',savings:'downPayment',age:'age',city:'city',marital:'marital'};
export function applyProfile(target){
  const signature=JSON.stringify(account.user?[account.user.username,account.user.profile]:null);
  if(signature===applied)return;
  if(applied!=='null')for(const field of Object.values(FIELDS))target[field]=MATCHER_DEFAULTS[field];
  applied=signature;
  const p=account.user?.profile;if(!p)return;
  for(const [from,to] of Object.entries(FIELDS))if(p[from]!=null&&target[to]===MATCHER_DEFAULTS[to])target[to]=p[from];
}
export function renderAccount(lang){
  const n=idx(lang),T=(a,b,c)=>[a,b,c][n];
  const note=message?`<p class="acc-msg ${message.ok?'ok':''}" role="alert">${esc(ERRORS[message.code.split(':')[0]]?.[n]??ERRORS.network[n])}</p>`:'';
  const head=(title,text)=>`<div class="page-heading"><div><h1>${title}</h1><p>${text}</p></div></div>`;
  if(!account.loaded)return head(T('Жеке кабинет','Личный кабинет','My account'),T('Жүктелуде…','Загрузка…','Loading…'));
  const input=(id,label,type,extra='',value='')=>`<div class="field"><label for="acc-${id}">${label}</label><input id="acc-${id}" name="${id}" type="${type==='money'?'text" data-money inputmode="numeric':type}" value="${esc(value)}" ${extra}></div>`;
  if(!account.user){
    const register=mode==='register';
    return `${head(register?T('Тіркелу','Регистрация','Sign up'):T('Кіру','Вход','Sign in'),T('Тіркелсеңіз, деректеріңіз сақталып, ипотека іріктеу бетінде өзі толтырылады.','С аккаунтом ваши данные сохраняются и сами подставляются на странице подбора ипотеки.','With an account your data is saved and pre-filled on the mortgage check page.'))}
    <section class="panel acc"><div class="acc-tabs" role="group"><button type="button" data-acc-mode="login" class="${register?'':'on'}">${T('Кіру','Войти','Sign in')}</button><button type="button" data-acc-mode="register" class="${register?'on':''}">${T('Тіркелу','Регистрация','Sign up')}</button></div>
    <form id="accountAuth" novalidate>${register?`<div class="acc-grid">${input('firstName',T('Аты','Имя','First name'),'text','autocomplete="given-name" maxlength="40" required')}${input('lastName',T('Тегі','Фамилия','Last name'),'text','autocomplete="family-name" maxlength="40" required')}</div>`:''}${input('username',T('Ник','Ник','Nickname'),'text','autocomplete="username" maxlength="24" autocapitalize="none" spellcheck="false" required')}${input('password',T('Пароль','Пароль','Password'),'password',`autocomplete="${register?'new-password':'current-password'}" maxlength="128" required`)}
    ${register?`<label class="acc-check"><input type="checkbox" name="consent"> <span>${T('Аты-жөнім, нигім және енгізген деректерімнің сақталуына келісемін.','Согласен на хранение моих имени, фамилии, ника и введённых данных.','I agree that my name, nickname and the data I enter are stored.')} <a href="/privacy" data-nav="privacyPolicy">${T('Құпиялылық саясаты','Политика конфиденциальности','Privacy policy')}</a></span></label><p class="acc-hint">${T('Пароль ұмытылса, қалпына келтіру мүмкін емес: пошта мен телефон сұрамаймыз. ИИН немесе телефонды ник етпеңіз.','Забытый пароль восстановить нельзя: мы не спрашиваем почту и телефон. Не используйте ИИН или телефон как ник.','A forgotten password cannot be recovered: we ask for no e-mail or phone. Do not use your IIN or phone as a nickname.')}</p>`:''}
    ${note}<button class="button primary" type="submit" ${busy?'disabled':''}>${register?T('Тіркелу','Зарегистрироваться','Create account'):T('Кіру','Войти','Sign in')}</button></form></section>`;
  }
  const u=account.user,p=u.profile||{};
  const select=(id,label,options,value)=>`<div class="field"><label for="acc-${id}">${label}</label><select id="acc-${id}" name="${id}"><option value="">—</option>${options.map(([v,l])=>`<option value="${v}"${v===value?' selected':''}>${esc(l)}</option>`).join('')}</select></div>`;
  const cities=MATCHER_CITIES.filter(c=>c[0]!=='other').map(c=>[c[0],c[1+n]]);
  const statuses=[['single',T('Жалғызбын','Один/одна','Single')],['married',T('Отбасылымын','В браке','Married')],['singleParent',T('Жалғызбасты ата-анамын','Одинокий родитель','Single parent')]];
  const named=u.firstName&&u.lastName,full=named?`${u.firstName} ${u.lastName}`:u.username;
  const initials=(named?u.firstName[0]+u.lastName[0]:u.username.slice(0,2)).toUpperCase();
  const tenge=v=>v==null?'—':new Intl.NumberFormat('en-US').format(v)+' ₸';
  const label=(list,key)=>list.find(x=>x[0]===key)?.[1]??'—';
  const since=u.createdAt?new Intl.DateTimeFormat('ru-RU').format(u.createdAt):'';
  const facts=[[T('Айлық табыс','Доход в месяц','Monthly income'),tenge(p.income)],[T('Жинақ','Накопления','Savings'),tenge(p.savings)],[T('Жасы','Возраст','Age'),p.age??'—'],[T('Қала','Город','City'),label(cities,p.city)],[T('Отбасы жағдайы','Семейное положение','Family status'),label(statuses,p.marital)]];
  return `${head(T('Жеке кабинет','Личный кабинет','My account'),T('Сіздің профиліңіз бен деректеріңіз.','Ваш профиль и данные.','Your profile and data.'))}
  <div class="acc-cabinet"><aside class="panel acc-card"><div class="acc-avatar" aria-hidden="true">${esc(initials)}</div><h2>${esc(full)}</h2><p class="acc-nick">@${esc(u.username)}</p>${since?`<p class="acc-hint">${T('Тіркелген күні','Дата регистрации','Member since')}: ${esc(since)}</p>`:''}
  <dl class="acc-facts">${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  <a class="button primary" href="/matcher" data-nav="matcher">${T('Ипотеканы тексеру','Проверить ипотеку','Check my mortgage')}</a><button class="button ghost" type="button" data-acc-logout>${T('Шығу','Выйти','Sign out')}</button></aside>
  <section class="panel acc acc-wide"><h2>${T('Деректерімді өзгерту','Изменить мои данные','Edit my data')}</h2>${named?'':`<p class="acc-msg">${T('Аты мен тегіңізді толтырып, «Сақтау» басыңыз.','Заполните имя и фамилию и нажмите «Сохранить».','Add your first and last name, then press Save.')}</p>`}
  <form id="accountProfile" novalidate><div class="acc-grid">
  ${input('firstName',T('Аты','Имя','First name'),'text','autocomplete="given-name" maxlength="40" required',u.firstName)}
  ${input('lastName',T('Тегі','Фамилия','Last name'),'text','autocomplete="family-name" maxlength="40" required',u.lastName)}
  ${input('income',T('Айлық таза табыс, ₸','Чистый доход в месяц, ₸','Net monthly income, ₸'),'money','min="1"',p.income)}
  ${input('savings',T('Жинақ, ₸','Накопления, ₸','Savings, ₸'),'money','min="0"',p.savings)}
  ${input('age',T('Жасыңыз','Возраст','Age'),'number','min="18" max="100" step="1"',p.age)}
  ${select('city',T('Қала','Город','City'),cities,p.city)}
  ${select('marital',T('Отбасы жағдайы','Семейное положение','Family status'),statuses,p.marital)}
  </div>${note}<div class="acc-actions"><button class="button primary" type="submit" ${busy?'disabled':''}>${T('Сақтау','Сохранить','Save')}</button></div></form>
  <details class="acc-danger"><summary>${T('Тіркелгіні жою','Удалить аккаунт','Delete account')}</summary><form id="accountDelete" novalidate><p class="acc-hint">${T('Тіркелгі мен сақталған деректер біржола жойылады.','Аккаунт и сохранённые данные будут удалены навсегда.','Your account and saved data are deleted permanently.')}</p>${input('delpassword',T('Растау үшін пароль','Пароль для подтверждения','Password to confirm'),'password','autocomplete="current-password" maxlength="128"')}<button class="button" type="submit" ${busy?'disabled':''}>${T('Біржола жою','Удалить навсегда','Delete permanently')}</button></form></details></section></div>`;
}
export function initAccount(root,rerender){
  async function act(task){
    if(busy)return;busy=true;message=null;
    try{await task();}catch(e){message={code:e.message in ERRORS||e.message.startsWith('profile')?e.message:'network'};if(e.message==='session')account.user=null;}
    busy=false;rerender();
  }
  root.addEventListener('click',event=>{
    const tab=event.target.closest('[data-acc-mode]');
    if(tab){mode=tab.dataset.accMode;message=null;rerender();return;}
    if(event.target.closest('[data-acc-logout]'))act(async()=>{await api('/api/auth/logout','POST');account.user=null;});
  });
  root.addEventListener('submit',event=>{
    const form=event.target;if(!['accountAuth','accountProfile','accountDelete'].includes(form.id))return;
    event.preventDefault();const v=Object.fromEntries(new FormData(form));
    // Errors must not wipe what was typed, so only a successful request re-renders the fields.
    const keep=[...form.elements].filter(e=>e.name).map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]);
    act(async()=>{
      if(form.id==='accountAuth')account.user=(await api('/api/auth/'+mode,'POST',{username:v.username.trim(),password:v.password,consent:v.consent==='on',...(mode==='register'?{firstName:v.firstName,lastName:v.lastName}:{})})).user;
      else if(form.id==='accountDelete'){await api('/api/account','DELETE',{password:v.delpassword});account.user=null;mode='register';message={code:'deleted',ok:true};}
      else{
        const profile={city:v.city,marital:v.marital};
        for(const k of ['income','savings','age'])if(v[k]!=='')profile[k]=Number(plain(v[k]));
        account.user=(await api('/api/account/profile','PUT',{firstName:v.firstName,lastName:v.lastName,profile})).user;message={code:'saved',ok:true};
      }
    }).then(()=>{
      if(message&&!message.ok){const next=root.querySelector('#'+form.id);if(next)for(const [name,value] of keep){const el=next.elements[name];if(!el)continue;if(el.type==='checkbox')el.checked=value;else el.value=value;}}
    });
  });
}
