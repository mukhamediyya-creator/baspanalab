import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';

// store.use() is a React hook that ESLint does not recognise. After &&, || or ? it is skipped
// on some renders, and React then closes the whole page (the rent page did this on an empty field).
test('store.use() is never called conditionally',()=>{
  const root=new URL('../web/src/',import.meta.url);
  const bad=[];
  for(const file of readdirSync(root,{recursive:true})){
    if(!/\.tsx?$/.test(file))continue;
    readFileSync(new URL(file,root),'utf8').split('\n').forEach((line,i)=>{
      if(/(&&|\|\||\?).*\.use\(\)/.test(line))bad.push(`${file}:${i+1}`);
    });
  }
  assert.deepEqual(bad,[]);
});
