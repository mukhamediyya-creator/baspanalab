// Search and link-preview metadata. The app renders in the browser, so crawlers and
// messengers only see what the server puts into the HTML head.
const SITE='БаспанаLab';
export const PAGES={
 '/':['Қазақстанда үй алуға арналған ипотека іріктеу және есептеу','Ипотека бағдарламаларын іріктеңіз, айлық төлемді есептеңіз, қала бағаларын салыстырыңыз. Тегін және түсінікті есептер.'],
 '/matcher':['Жеке ипотека іріктеу','Табысыңыз бен жағдайыңызды енгізіп, қай ипотека бағдарламасы сәйкес келетінін және неге екенін біліңіз.'],
 '/budget':['Бюджет және ипотека калькуляторы','Пәтердің бағасын, бағдарлама мен мерзімді таңдап, айлық төлем мен жалпы төлейтін соманы есептеңіз.'],
 '/rent':['Жалдау ма, ипотека ма?','Жалдау мен ипотеканың бірдей мерзімдегі шығындарын және таза капиталды салыстырыңыз.'],
 '/savings':['Алғашқы жарнаға жинау','Ай сайынғы салыммен бастапқы жарнаны қанша уақытта жинайтыныңызды есептеңіз.'],
 '/prices':['Қалалардағы үй бағалары','Қазақстанның 20 қаласындағы жаңа және қайталама тұрғын үйдің м² орташа бағасы.'],
 '/listings':['Баспана іздеу','Жаңа тұрғын үй кешендері мен қайталама пәтерлерді қала және баға бойынша қараңыз.'],
 '/astana-map':['Астананың жаңа үйлері картада','Астанадағы салынып жатқан және дайын тұрғын үй кешендерін картадан қараңыз.'],
 '/gbg':['GBG компаниясының жобалары','GBG компаниясының тұрғын үй кешендері мен сатып алу ұсыныстары.'],
 '/gbg/ozat':['OZAT тұрғын үй кешені','Астанадағы OZAT кешені: пәтер жоспарлары, бағасы және суреттері.'],
 '/gbg/kokjiek':['KÖKJIEK тұрғын үй кешені','Астанадағы KÖKJIEK кешені: пәтер жоспарлары, бағасы және суреттері.'],
 '/gbg/shyrai-residence':['SHYRAI RESIDENCE тұрғын үй кешені','Шымкенттегі SHYRAI RESIDENCE кешені: пәтер жоспарлары және суреттері.'],
 '/nak':['NAK компаниясының жобалары','NAK компаниясының салынып жатқан және дайын тұрғын үй кешендері.'],
 '/compare':['Кешендерді салыстыру','GBG мен NAK тұрғын үй кешендерін қатар салыстырыңыз.'],
 '/privacy':['Құпиялылық саясаты','БаспанаLab қандай деректерді сақтайтыны және оларды қалай жоюға болатыны.'],
 '/terms':['Пайдалану шарттары','БаспанаLab сайтын пайдалану шарттары.'],
 '/account':['Жеке кабинет','Тіркеліп, есептеуге керек деректеріңізді сақтаңыз.'],
 '/scenarios':['Сценарийлерім','Сақталған есептеулеріңіз.']
};
const ALIAS={'/plan':'/matcher','/calculator':'/budget','/dashboard':'/','/developers':'/listings'};
const PRIVATE=['/account','/scenarios'];
const attr=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
export function withMeta(html,path,origin){
 const canonical=ALIAS[path]||path,[name,description]=PAGES[canonical]||PAGES['/'];
 const title=canonical==='/'?SITE+' · '+name:name+' · '+SITE,url=origin+(canonical==='/'?'/':canonical);
 const tags=[
  `<link rel="canonical" href="${attr(url)}">`,
  PRIVATE.includes(canonical)?'<meta name="robots" content="noindex">':'',
  `<meta property="og:type" content="website">`,`<meta property="og:site_name" content="${SITE}">`,`<meta property="og:locale" content="kk_KZ">`,
  `<meta property="og:title" content="${attr(title)}">`,`<meta property="og:description" content="${attr(description)}">`,
  `<meta property="og:url" content="${attr(url)}">`,`<meta property="og:image" content="${attr(origin)}/dashboard-home.webp">`
 ].join('');
 return html.replace(/<title>[^<]*<\/title>/,()=>`<title>${attr(title)}</title>`)
  .replace(/<meta name="description" content="[^"]*"\s*\/?>/,()=>`<meta name="description" content="${attr(description)}">`)
  .replace('</head>',()=>tags+'</head>');
}
export const isPage=path=>path in PAGES||path in ALIAS||path==='/admin';
export const sitemap=origin=>'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+Object.keys(PAGES).filter(p=>!PRIVATE.includes(p)).map(p=>`<url><loc>${origin}${p}</loc></url>`).join('')+'</urlset>';
export const robots=origin=>`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`;
export const NOT_FOUND='<!doctype html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Бет табылмады · БаспанаLab</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f8f5;color:#153d35;font:16px/1.6 system-ui,sans-serif;text-align:center;padding:24px}a{display:inline-block;margin-top:12px;padding:12px 22px;border-radius:12px;background:#0f3731;color:#fff;text-decoration:none;font-weight:700}</style></head><body><main><h1>Бет табылмады</h1><p>Сілтеме қате немесе бет жылжытылған.<br>Страница не найдена.</p><a href="/">Басты бетке</a></main></body></html>';
