import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PAGES,withMeta,sitemap,robots} from '../worker/pages.js';

const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const origin='https://example.test';

test('every page gets its own title, description, canonical and preview tags',()=>{
  const titles=new Set();
  for(const path of Object.keys(PAGES)){
    const out=withMeta(html,path,origin);
    const title=out.match(/<title>([^<]*)<\/title>/)[1];titles.add(title);
    assert.equal(out.match(/<title>/g).length,1);
    assert.equal(out.match(/name="description"/g).length,1);
    assert.ok(out.includes(`<link rel="canonical" href="${origin}${path}">`),path);
    assert.ok(out.includes('property="og:image"'));
  }
  assert.equal(titles.size,Object.keys(PAGES).length);
});
test('old address points search engines at the real page, private pages are not indexed',()=>{
  assert.ok(withMeta(html,'/plan',origin).includes(`href="${origin}/matcher"`));
  assert.ok(withMeta(html,'/account',origin).includes('content="noindex"'));
  assert.ok(!sitemap(origin).includes('/account'));
  assert.ok(robots(origin).includes('Disallow: /admin'));
});
