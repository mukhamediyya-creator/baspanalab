// Paints the snowed-over house from the summer picture. Run it, open http://localhost:5191,
// look at the result and it is saved to web/public/winter-house.webp.
import {createServer} from 'node:http';
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../../',import.meta.url);
createServer((req,res)=>{
 if(req.method==='POST'&&req.url==='/save'){
  const parts=[];req.on('data',c=>parts.push(c));req.on('end',()=>{const file=Buffer.concat(parts);writeFileSync(new URL('web/public/winter-house.webp',root),file);res.end(String(file.length))});return;
 }
 if(req.url==='/src.webp'){res.setHeader('Content-Type','image/webp');res.end(readFileSync(new URL('web/public/dashboard-home.webp',root)));return}
 res.setHeader('Content-Type','text/html; charset=utf-8');res.end(readFileSync(new URL('draw.html',import.meta.url)));
}).listen(5191,'127.0.0.1');
