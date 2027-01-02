// Builds the Worker: seed data, visitor accounts, requests, page metadata and the API in one file.
// The React app is built first by Vite into dist/client and served through the ASSETS binding.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {developerPage,hasOwnPage,projectPage,projectSlugs} from './web/src/core/hub.js';
const part=name=>readFileSync('worker/'+name,'utf8').replace(/^export (?!default)/gm,'');
const seed=JSON.parse(readFileSync('worker/seed.json','utf8'));
// Every development and developer of the catalogue has an address: the Worker knows them for titles and the sitemap.
const {projects}=JSON.parse(readFileSync('web/public/astana-projects.json','utf8')),slugs=projectSlugs(projects),hub={};
for(const project of projects){
 if(!hasOwnPage(project))hub[projectPage(project,slugs)]=['zhk',project.name,project.developer];
 const page=developerPage(project.developer);if(page.startsWith('/developers/'))hub[page]=['developer',project.developer,projects.filter(other=>other.developer===project.developer).length];
}
const code='const SEED='+JSON.stringify(seed)+';\nconst HUB='+JSON.stringify(hub)+';\n'+part('auth.js')+'\n'+part('leads.js')+'\n'+part('pages.js')+'\n'+part('index.js');
// The 3D district is shown on the owner's own computer only.
rmSync('dist/client/city',{recursive:true,force:true});
mkdirSync('dist/server',{recursive:true});writeFileSync('dist/server/index.js',code);
console.log('Worker build ready');
