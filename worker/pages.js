// Search and link-preview metadata. The app renders in the browser, so crawlers and
// messengers only see what the server puts into the HTML head.
const SITE='БаспанаLab';
export const PAGES={
 '/':['Қазақстанда үй алуға арналған ипотека іріктеу және есептеу','Астананың 49 құрылыс компаниясының үйлері, ипотека бағдарламалары мен депозиттер бір сайтта. Тегін және түсінікті есептер.'],
 '/homes':['Төлемге сай үйлер','Бөлме саны мен айлық төлемді таңдап, Астанада қай кешендердің бағасы сізге келетінін көріңіз.'],
 '/matcher':['Жеке ипотека іріктеу','Табысыңыз бен жағдайыңызды енгізіп, қай ипотека бағдарламасы сәйкес келетінін және неге екенін біліңіз.'],
 '/budget':['Бюджет және ипотека калькуляторы','Пәтердің бағасын, бағдарлама мен мерзімді таңдап, айлық төлем мен жалпы төлейтін соманы есептеңіз.'],
 '/rent':['Жалдау ма, ипотека ма?','Жалдаған тиімді ме, әлде ипотекаға алған ба: бірдей ақша жұмсағанда соңында қайсысында көбірек қалатынын есептеңіз.'],
 '/savings':['Алғашқы жарнаға жинау','Ай сайынғы салыммен бастапқы жарнаны қанша уақытта жинайтыныңызды есептеңіз.'],
 '/prices':['Қалалардағы үй бағалары','Қазақстанның 20 қаласындағы жаңа және қайталама тұрғын үйдің м² орташа бағасы.'],
 '/listings':['Баспана іздеу','Жаңа тұрғын үй кешендері мен қайталама пәтерлерді қала және баға бойынша қараңыз.'],
 '/astana-map':['Астананың жаңа үйлері картада','Астанадағы салынып жатқан және дайын тұрғын үй кешендерін картадан қараңыз.'],
 '/gbg':['GBG компаниясының жобалары','GBG компаниясының тұрғын үй кешендері мен сатып алу ұсыныстары.'],
 '/gbg/ozat':['OZAT тұрғын үй кешені','Астанадағы OZAT кешені: пәтер жоспарлары, бағасы және суреттері.'],
 '/gbg/kokjiek':['KÖKJIEK тұрғын үй кешені','Астанадағы KÖKJIEK кешені: пәтер жоспарлары, бағасы және суреттері.'],
 '/gbg/murager':['MURAGER тұрғын үй кешені, Алматы','Алматының Алатау ауданындағы GBG компаниясының MURAGER кешені: орналасқан жері, тапсыру мерзімі және суреттері.'],
 '/gbg/shyrai-residence':['SHYRAI RESIDENCE тұрғын үй кешені','Шымкенттегі SHYRAI RESIDENCE кешені: пәтер жоспарлары және суреттері.'],
 '/nak':['NAK компаниясының жобалары','NAK компаниясының салынып жатқан және дайын тұрғын үй кешендері.'],
 '/developers':['Астананың құрылыс компаниялары','Астанада пәтер сататын құрылыс компаниялары мен олардың тұрғын үй кешендері бір жерде.'],
 '/for-developers':['Құрылыс компанияларына','Тұрғын үй кешеніңізді БаспанаLab сайтына қосыңыз.'],
 '/compare':['Пәтерлерді салыстыру','Астана компанияларының пәтерлерін қатар салыстырыңыз: бағасы, ауданы, тапсыру мерзімі.'],
 '/privacy':['Құпиялылық саясаты','БаспанаLab қандай деректерді сақтайтыны және оларды қалай жоюға болатыны.'],
 '/terms':['Пайдалану шарттары','БаспанаLab сайтын пайдалану шарттары.'],
 '/account':['Жеке кабинет','Тіркеліп, есептеуге керек деректеріңізді сақтаңыз.'],
 '/scenarios':['Сценарийлерім','Сақталған есептеулеріңіз.']
};
const ALIAS={'/plan':'/matcher','/calculator':'/budget','/dashboard':'/'};
// Pages of the catalogue, filled in by build.mjs. Tests load this file alone, without them.
const catalogue=()=>typeof HUB==='undefined'?{}:HUB;
function hubMeta(path){
 const page=Object.hasOwn(catalogue(),path)?catalogue()[path]:null;if(!page)return null;
 const [kind,name,extra]=page;
 return kind==='zhk'?[`${name} тұрғын үй кешені, Астана`,`${name} (${extra}): мекенжайы, бағасы, тапсыру мерзімі және маңындағы ұқсас кешендер.`]
  :[`${name}: Астанадағы кешендері`,`${name} компаниясының Астанада сатылымдағы тұрғын үй кешендері: ${extra}.`];
}
const PRIVATE=['/account','/scenarios'];
const attr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
export function withMeta(html,path,origin){
 const canonical=ALIAS[path]||path,[name,description]=PAGES[canonical]||hubMeta(canonical)||PAGES['/'];
 const title=canonical==='/'?SITE+' · '+name:name+' · '+SITE,url=origin+(canonical==='/'?'/':canonical);
 // A link to a GBG house, sent in a messenger, shows the house itself.
 const house=canonical.match(/^\/gbg\/([a-z-]+)$/),image=house?`/renders/${house[1]}/facade-1-1600.webp`:'/home.webp';
 const tags=[
  `<link rel="canonical" href="${attr(url)}">`,
  PRIVATE.includes(canonical)?'<meta name="robots" content="noindex">':'',
  `<meta property="og:type" content="website">`,`<meta property="og:site_name" content="${SITE}">`,`<meta property="og:locale" content="kk_KZ">`,
  `<meta property="og:title" content="${attr(title)}">`,`<meta property="og:description" content="${attr(description)}">`,
  `<meta property="og:url" content="${attr(url)}">`,`<meta property="og:image" content="${attr(origin+image)}">`
 ].join('');
 return html.replace(/<title>[^<]*<\/title>/,()=>`<title>${attr(title)}</title>`)
  .replace(/<meta name="description" content="[^"]*"\s*\/?>/,()=>`<meta name="description" content="${attr(description)}">`)
  .replace('</head>',()=>tags+'</head>');
}
export const isPage=path=>Object.hasOwn(PAGES,path)||Object.hasOwn(ALIAS,path)||path==='/admin'||hubMeta(path)!==null;
export const sitemap=origin=>'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...Object.keys(PAGES).filter(p=>!PRIVATE.includes(p)),...Object.keys(catalogue())].map(p=>`<url><loc>${origin}${p}</loc></url>`).join('')+'</urlset>';
export const robots=origin=>`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
export const NOT_FOUND='<!doctype html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Бет табылмады · БаспанаLab</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#efe3cc;color:#3a2a17;font:16px/1.6 system-ui,sans-serif;text-align:center;padding:24px}a{display:inline-block;margin-top:12px;padding:12px 22px;border-radius:12px;background:#5a3d1b;color:#fff;text-decoration:none;font-weight:700}</style></head><body><main><h1>Бет табылмады</h1><p>Сілтеме қате немесе бет жылжытылған.<br>Страница не найдена.</p><a href="/">Басты бетке</a></main></body></html>';
