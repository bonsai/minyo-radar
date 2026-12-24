import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import worker from '../src/worker.js';

test('fixed map grid and tile bounds', async () => {
  const get = path => worker.fetch(new Request('https://example.test'+path), {});
  const grid = await (await get('/map-grid?area=kainan')).json();
  assert.equal(grid.z,15);
  assert.equal((await get('/map-tile/std/15/0/0')).status,404);
  const original=globalThis.fetch;
  try {
    let upstream;
    globalThis.fetch=async url=>{upstream=String(url);return new Response('tile');};
    assert.equal((await get(`/map-tile/std/15/${grid.x0}/${grid.y0}`)).status,200);
    assert.match(upstream,/^https:\/\/cyberjapandata\.gsi\.go\.jp\/xyz\/std\/15\/\d+\/\d+\.png$/);
  } finally { globalThis.fetch=original; }
});

test('river geometry and browser scripts', async () => {
  const root=new URL('../',import.meta.url);
  const rivers=JSON.parse(await readFile(new URL('public/data/waterways.geojson',root),'utf8'));
  assert.equal(rivers.type,'FeatureCollection');
  assert.ok(rivers.features.some(f=>f.properties.name==='大窪川'));
  for(const file of ['open-map.js','field-guide.js'])
    new vm.Script(await readFile(new URL('public/'+file,root),'utf8'));
  const html=await readFile(new URL('public/index.html',root),'utf8');
  for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))
    new vm.Script(match[1]);
});
