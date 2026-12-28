// Builds the Worker: seed data, visitor accounts, page metadata and the API in one file.
// The React app is built first by Vite into dist/client and served through the ASSETS binding.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
// The parts end up in one scope, so their imports of each other are dropped.
const part=name=>readFileSync('worker/'+name,'utf8').replace(/^import .* from '\.\/.*';\n/gm,'').replace(/^export (?!default)/gm,'');
const seed=JSON.parse(readFileSync('worker/seed.json','utf8'));
const code='const SEED='+JSON.stringify(seed)+';\n'+part('google.js')+'\n'+part('auth.js')+'\n'+part('pages.js')+'\n'+part('index.js');
mkdirSync('dist/server',{recursive:true});writeFileSync('dist/server/index.js',code);
console.log('Worker build ready');
