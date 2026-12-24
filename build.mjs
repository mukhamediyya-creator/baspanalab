import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
const publicFiles={};for(const name of ['index.html','styles.css','app.js','i18n.js','finance.js','admin.html','admin.js','gbg.js','legal.js','journey.js','budget-extras.js','delta-w.js','gbg-data.js','banks.js','dashboard.js','theme.css','matcher-engine.js','matcher-i18n.js','matcher.js','matcher.css','mortgage-rules.json','astana-map.js','astana-map-model.js','astana-map-i18n.js','astana-map.css','astana-projects.json','vendor/leaflet.js','vendor/leaflet.css','vendor/leaflet.markercluster.js','vendor/MarkerCluster.css','vendor/leaflet-LICENSE.txt','vendor/markercluster-LICENSE.txt'])publicFiles[name]=readFileSync('public/'+name,'utf8');
publicFiles['dashboard-home.webp']=readFileSync('public/dashboard-home.webp').toString('base64');
publicFiles['fonts/GolosText.ttf']=readFileSync('public/fonts/GolosText.ttf').toString('base64');
publicFiles['fonts/GolosText-OFL.txt']=readFileSync('public/fonts/GolosText-OFL.txt','utf8');
const seed=JSON.parse(readFileSync('worker/seed.json','utf8'));
const code='const ASSETS='+JSON.stringify(publicFiles)+';\nconst SEED='+JSON.stringify(seed)+';\n'+readFileSync('worker/index.js','utf8');
rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});writeFileSync('dist/server/index.js',code);writeFileSync('dist/.openai/hosting.json',readFileSync('.openai/hosting.json'));
console.log('Worker build ready');
