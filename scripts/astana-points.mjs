// The home page draws every Astana development as a dot. It needs only coordinates and status,
// so they are extracted here instead of loading the full 1.2 MB catalogue.
import {readFileSync,writeFileSync} from 'node:fs';
const {projects,collectedAt}=JSON.parse(readFileSync(new URL('../web/public/astana-projects.json',import.meta.url),'utf8'));
const points=projects.filter(p=>Array.isArray(p.coordinates)).map(p=>[Number(p.coordinates[1].toFixed(4)),Number(p.coordinates[0].toFixed(4)),p.status]);
writeFileSync(new URL('../web/src/core/astana-points.json',import.meta.url),JSON.stringify({collectedAt,total:projects.length,points})+'\n');
console.log(points.length+' map points written');
