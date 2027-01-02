import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const css=read('../web/src/components/map/map.css').replace(/\/\*[\s\S]*?\*\//g,''),theme=read('../web/src/index.css');

test('the map keeps the design rules: tokens only, known tokens, nothing under 12px, no growing under the pointer',()=>{
 assert.doesNotMatch(css,/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|gradient\(/i,'a raw colour or a gradient');
 const own=new Set([...css.matchAll(/(--[\w-]+):/g)].map(m=>m[1]));
 for(const [,name] of css.matchAll(/var\((--[\w-]+)/g))assert.ok(own.has(name)||theme.includes(`  ${name}: `),name+' is not a token');
 for(const [,size,unit] of css.matchAll(/font-size: ([\d.]+)(rem|px)/g))assert.ok(size*(unit==='rem'?16:1)>=12,size+unit);
 for(const [,selector,body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))if(selector.includes(':hover'))assert.doesNotMatch(body,/transform/,selector.trim());
});
test('the drawn map of Astana uses the colours of the theme',()=>{
 const tokens=new Set([...theme.matchAll(/--map-[\w-]+: (#[0-9a-f]{6});/g)].map(m=>m[1]));
 for(const [color] of read('../web/public/astana-map.svg').matchAll(/#[0-9a-f]{6}/g))assert.ok(tokens.has(color),color);
});
