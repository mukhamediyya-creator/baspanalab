const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const updated={kk:'Соңғы жаңарту: 2026 жылғы 25 желтоқсан',ru:'Последнее обновление: 25 декабря 2026 года',en:'Last updated: 25 December 2026'};
const docs={
privacy:{
 title:{kk:'Құпиялылық саясаты',ru:'Политика конфиденциальности',en:'Privacy policy'},
 lead:{
  kk:'БаспанаLab Қазақстандағы баспана, ипотека және жинақ туралы ақпараттық және есептеу сайты. Осы бетте сайтты пайдалану кезінде қандай деректер өңделетіні түсіндіріледі.',
  ru:'БаспанаLab: информационный и расчётный сайт о жилье, ипотеке и накоплениях в Казахстане. На этой странице объяснено, какие данные обрабатываются при использовании сайта.',
  en:'БаспанаLab is an information and calculation website about housing, mortgages and savings in Kazakhstan. This page explains what data is processed when you use it.'},
 sections:[
 {h:{kk:'Құрылғыңызда қалатын деректер',ru:'Что остаётся на вашем устройстве',en:'What stays on your device'},p:{
  kk:['Калькуляторларға енгізген сандар браузеріңізде есептеледі. Олар серверге тек жеке кабинетте «Сақтау» батырмасын басқанда ғана жіберіледі.','Сақталған сценарийлер мен таңдалған тіл браузердің жергілікті жадында (baspanaPlansV1 және baspanaLanguage кілттері) сақталады. Оларды сценарийлер бетінен немесе браузер баптауларынан жоюға болады.','«Сілтемені көшіру» батырмасы жоспарды сілтеменің # белгісінен кейінгі бөлігіне жазады. Браузер бұл бөлікті серверге жібермейді, бірақ сілтемені алған адам сіздің сандарыңызды көреді.'],
  ru:['Числа, которые вы вводите в калькуляторы, считаются в вашем браузере. На сервер они отправляются только когда вы нажимаете «Сохранить» в личном кабинете.','Сохранённые сценарии и выбранный язык хранятся в локальной памяти браузера (ключи baspanaPlansV1 и baspanaLanguage). Их можно удалить на странице сценариев или в настройках браузера.','Кнопка «Скопировать ссылку» записывает план в часть ссылки после знака #. Браузер не отправляет эту часть на сервер, но тот, кому вы передадите ссылку, увидит ваши числа.'],
  en:['The numbers you enter into the calculators are computed in your browser. They are sent to our server only when you press “Save” in your account.','Saved scenarios and your chosen language are kept in your browser’s local storage (keys baspanaPlansV1 and baspanaLanguage). You can delete them on the scenarios page or in your browser settings.','The “Copy link” button writes the plan into the part of the link after the # sign. Browsers do not send that part to the server, but anyone you give the link to will see your numbers.']}},
 {h:{kk:'Біздің сервер не алады',ru:'Что получает наш сервер',en:'What our server receives'},p:{
  kk:['Сервер беттер мен ашық деректер (бағалар, жобалар, хабарландырулар) сұрауларын ғана алады. Аналитика мен жарнамалық трекерлер жоқ. Тіркелу міндетті емес.','Хостинг провайдері жұмысты қамтамасыз ету және қауіпсіздік үшін техникалық журналдар (IP мекенжай, уақыт, браузер түрі) жүргізуі мүмкін.'],
  ru:['Сервер получает только запросы на страницы и открытые данные (цены, проекты, объявления). Аналитики и рекламных трекеров нет. Регистрация необязательна.','Хостинг-провайдер может вести технические журналы (IP-адрес, время, тип браузера) для работы и безопасности.'],
  en:['The server only receives requests for pages and public data (prices, projects, listings). There is no analytics or advertising tracking. Signing up is optional.','The hosting provider may keep technical logs (IP address, time, browser type) for operation and security.']}},
 {h:{kk:'Тіркелгі (міндетті емес)',ru:'Учётная запись (по желанию)',en:'Account (optional)'},p:{
  kk:['Тіркелсеңіз, серверде атыңыз, тегіңіз, никіңіз, пароліңіздің қайтарылмайтын хэші және жеке кабинетке өзіңіз жазған деректер (табыс, жинақ, жас, қала, отбасы жағдайы) сақталады. ИИН, телефон немесе пошта сұралмайды.','Кірген күйде қалу үшін bl_session атты бір cookie 30 күнге қойылады. Дөрекі құпиясөз іріктеуден қорғау үшін IP мекенжайдың хэші қысқа мерзімге тіркеледі.','Дерекқор Cloudflare қызметінде орналасқан, оның серверлері Қазақстаннан тыс болуы мүмкін. Тіркелу арқылы бұған келісесіз.','Жеке кабинеттегі «Тіркелгіні жою» батырмасы атыңызды, никіңізді және деректеріңізді біржола өшіреді.'],
  ru:['Если вы регистрируетесь, на сервере хранятся ваши имя, фамилия, ник, необратимый хэш пароля и данные, которые вы сами записали в кабинете (доход, накопления, возраст, город, семейное положение). ИИН, телефон и почту мы не спрашиваем.','Чтобы вы оставались в системе, ставится один cookie bl_session на 30 дней. Для защиты от подбора пароля на короткое время записывается хэш IP-адреса.','База данных размещена в Cloudflare, серверы могут находиться за пределами Казахстана. Регистрируясь, вы соглашаетесь с этим.','Кнопка «Удалить аккаунт» в кабинете навсегда удаляет имя, ник и данные.'],
  en:['If you sign up, the server stores your first and last name, nickname, an irreversible hash of your password and the data you write in your account (income, savings, age, city, family status). We do not ask for an IIN, phone or e-mail.','To keep you signed in, one cookie named bl_session is set for 30 days. To stop password guessing, a hash of the IP address is recorded for a short time.','The database is hosted by Cloudflare, whose servers may be outside Kazakhstan. By signing up you agree to this.','The “Delete account” button in your account permanently removes your name, nickname and data.']}},
 {h:{kk:'Үшінші тарап ресурстары',ru:'Ресурсы третьих сторон',en:'Third-party resources'},p:{
  kk:['Белгішелер қаріпі әр беттегі unpkg.com қызметінен жүктеледі. Астана картасы бетінде карта тақталары OpenStreetMap қызметінен (tile.openstreetmap.org) жүктеледі. Банктер мен компаниялардың логотиптері біздің серверде тұрады.','Мұндай жүктеу кезінде сіздің IP мекенжайыңыз бен браузер деректері сол қызметтерге көрінеді. Оларды өңдеу сол қызметтердің өз саясаттарына бағынады.','Банктер мен дереккөздерге апаратын сілтемелер сыртқы сайттарға өтеді. Ол сайттардың құпиялылық саясаты басқа.'],
  ru:['Шрифт значков загружается со службы unpkg.com на каждой странице. На странице карты Астаны плитки карты загружаются с OpenStreetMap (tile.openstreetmap.org). Логотипы банков и компаний хранятся на нашем сервере.','При такой загрузке ваш IP-адрес и данные браузера видны этим службам. Их обработка регулируется собственными политиками этих служб.','Ссылки на банки и источники ведут на внешние сайты, у которых своя политика конфиденциальности.'],
  en:['The icon font is loaded from unpkg.com on every page. On the Astana map page, map tiles are loaded from OpenStreetMap (tile.openstreetmap.org). Bank and company logos are stored on our own server.','When these load, your IP address and browser details are visible to those services, and their own policies govern how they handle them.','Links to banks and sources lead to external sites with their own privacy policies.']}},
 {h:{kk:'Сайтты басқару',ru:'Управление сайтом',en:'Site administration'},p:{
  kk:['Ашық деректерді (бағалар, жобалар, хабарландырулар) тек сайт иесі өзгерте алады. Ол үшін иесі ChatGPT тіркелгісі арқылы кіреді. Келушілерге бұл кіру қолжетімсіз, келушілерден жеке куәлік деректерін жинамаймыз.'],
  ru:['Публичные данные (цены, проекты, объявления) может менять только владелец сайта. Для этого он входит через учётную запись ChatGPT. Посетителям этот вход недоступен, удостоверяющие личность данные посетителей мы не собираем.'],
  en:['Only the site owner can change the public data (prices, projects, listings). The owner signs in with a ChatGPT account for that. This sign-in is not available to visitors, and we do not collect visitors’ identity documents.']}},
 {h:{kk:'Сіздің таңдауыңыз',ru:'Ваш выбор',en:'Your choices'},p:{
  kk:['Браузер деректерін кез келген уақытта жоюға болады, сонда сақталған сценарийлер мен тіл таңдауы өшеді. Осы саясатқа қатысты сұрақты сайт иесіне қоюға болады. Саясат өзгерсе, беттің басындағы күн жаңартылады.'],
  ru:['Данные браузера можно удалить в любой момент: сохранённые сценарии и выбор языка исчезнут. Вопрос по этой политике можно задать владельцу сайта. Если политика изменится, дата вверху страницы обновится.'],
  en:['You can clear your browser data at any time, which removes saved scenarios and your language choice. You can ask the site owner a question about this policy. If the policy changes, the date at the top of the page will be updated.']}}
 ]},
terms:{
 title:{kk:'Пайдалану шарттары',ru:'Условия использования',en:'Terms of use'},
 lead:{
  kk:'Сайтты пайдалану арқылы сіз төмендегі шарттармен келісесіз. Келіспесеңіз, сайтты пайдаланбаңыз.',
  ru:'Используя сайт, вы соглашаетесь с условиями ниже. Если вы не согласны, не пользуйтесь сайтом.',
  en:'By using the site you agree to the terms below. If you do not agree, please do not use it.'},
 sections:[
 {h:{kk:'Сайттың сипаты',ru:'Характер сайта',en:'What the site is'},p:{
  kk:['БаспанаLab ақпараттық және есептеу құралы. Ол қаржылық, инвестициялық немесе заң кеңесі емес, банк ұсынысы да, несиені мақұлдау да емес.','Нәтижелер сіз енгізген сандар мен жеңілдетілген модельдер негізінде есептелген болжам. Нақты шарттарды банк немесе компания анықтайды.'],
  ru:['БаспанаLab: информационный и расчётный инструмент. Это не финансовая, инвестиционная или юридическая консультация, не предложение банка и не одобрение кредита.','Результаты: оценка на основе введённых вами чисел и упрощённых моделей. Окончательные условия определяет банк или компания.'],
  en:['БаспанаLab is an information and calculation tool. It is not financial, investment or legal advice, not a bank offer and not a loan approval.','Results are estimates based on the numbers you enter and simplified models. The final terms are set by the bank or the company.']}},
 {h:{kk:'Деректердің дәлдігі',ru:'Точность данных',en:'Accuracy of data'},p:{
  kk:['Бағалар, бағдарламалар мен жобалар туралы деректер ашық дереккөздерден алынады және ескіруі мүмкін. Дереккөзге сілтеме берілген жерде шешім алдында сол дереккөзден тексеріңіз.','Құрылыс компаниялары мен хабарландырулар тізімі толық емес, ол белгілі бір күнгі көрініс. Ол жарнама немесе сатып алуға ұсыныс емес.'],
  ru:['Данные о ценах, программах и проектах взяты из открытых источников и могут устареть. Если дана ссылка на источник, проверяйте информацию там перед решением.','Списки застройщиков и объявлений неполные и отражают состояние на определённую дату. Это не реклама и не предложение о покупке.'],
  en:['Data on prices, programmes and projects comes from public sources and may be out of date. Where a source link is given, check it before making a decision.','The lists of developers and listings are incomplete snapshots taken on a given date. They are not advertising or an offer to sell.']}},
 {h:{kk:'Сіздің жауапкершілігіңіз',ru:'Ваша ответственность',en:'Your responsibility'},p:{
  kk:['Шешім қабылдау алдында нәтижені банкпен, құрылыс компаниясымен немесе тәуелсіз кеңесшімен тексеріңіз. Сайтты өз тәуекеліңізбен пайдаланасыз.'],
  ru:['Перед принятием решения проверьте результат в банке, у застройщика или у независимого консультанта. Вы используете сайт на свой риск.'],
  en:['Before making a decision, check the result with the bank, the developer or an independent adviser. You use the site at your own risk.']}},
 {h:{kk:'Қолжетімділік және жауапкершілік шегі',ru:'Доступность и пределы ответственности',en:'Availability and liability'},p:{
  kk:['Сайт «бар күйінде» беріледі. Ол өзгеруі немесе уақытша қолжетімсіз болуы мүмкін. Заң рұқсат ететін шекте сайт иесі сайтты пайдаланудан туындаған шығындарға жауап бермейді.'],
  ru:['Сайт предоставляется «как есть». Он может меняться или быть временно недоступным. В пределах, разрешённых законом, владелец сайта не отвечает за убытки, возникшие из-за использования сайта.'],
  en:['The site is provided “as is”. It may change or be temporarily unavailable. To the extent the law allows, the site owner is not liable for losses arising from its use.']}},
 {h:{kk:'Рұқсат етілген пайдалану',ru:'Допустимое использование',en:'Acceptable use'},p:{
  kk:['Сайттың жұмысына кедергі келтіруге, басқару бетіне рұқсатсыз кіруге және заңға қайшы мақсаттарға пайдалануға тыйым салынады.'],
  ru:['Нельзя мешать работе сайта, пытаться получить несанкционированный доступ к странице управления и использовать сайт в противоправных целях.'],
  en:['You may not disrupt the site, attempt unauthorised access to the administration page, or use the site for unlawful purposes.']}},
 {h:{kk:'Үшінші тарап атаулары және лицензиялар',ru:'Названия третьих сторон и лицензии',en:'Third-party names and licences'},p:{
  kk:['Банктер мен құрылыс компаниялары атаулары мен логотиптері олардың иелеріне тиесілі және тек сәйкестендіру үшін көрсетіледі.','Golos Text қарпі SIL OFL 1.1, Leaflet және MarkerCluster кітапханалары өз лицензиялары бойынша қолданылады. Лицензия мәтіндері сайтта бар.'],
  ru:['Названия и логотипы банков и застройщиков принадлежат их владельцам и показаны только для идентификации.','Шрифт Golos Text используется по лицензии SIL OFL 1.1, библиотеки Leaflet и MarkerCluster по своим лицензиям. Тексты лицензий доступны на сайте.'],
  en:['Names and logos of banks and developers belong to their owners and are shown for identification only.','The Golos Text font is used under the SIL OFL 1.1 licence, and the Leaflet and MarkerCluster libraries under their own licences. The licence texts are available on the site.']}},
 {h:{kk:'Өзгерістер және қолданылатын құқық',ru:'Изменения и применимое право',en:'Changes and governing law'},p:{
  kk:['Шарттар жаңартылуы мүмкін, ағымдағы нұсқа осы бетте тұрады. Қолданылатын құқық: Қазақстан Республикасының заңнамасы.'],
  ru:['Условия могут обновляться, действующая версия находится на этой странице. Применимое право: законодательство Республики Казахстан.'],
  en:['The terms may be updated, and the current version is on this page. Governing law: the law of the Republic of Kazakhstan.']}}
 ]}
};
export function renderLegal(kind,lang){
 const doc=docs[kind]||docs.privacy;
 return `<article class="legal"><header><h1>${esc(doc.title[lang])}</h1><p class="legal-date">${esc(updated[lang])}</p><p class="legal-lead">${esc(doc.lead[lang])}</p></header>${doc.sections.map(s=>`<section><h2>${esc(s.h[lang])}</h2>${s.p[lang].map(x=>`<p>${esc(x)}</p>`).join('')}</section>`).join('')}</article>`;
}
