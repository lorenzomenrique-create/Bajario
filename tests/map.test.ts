import test from 'node:test';
import assert from 'node:assert/strict';
import { scriptJson, validPoint, mapHtml } from '../src/components/map/mapHtml';
test('map bridge rejects malformed coordinates',()=>{
  assert.equal(validPoint({latitude:28,longitude:-16}),true);
  for(const point of [null,{}, {latitude:91,longitude:0},{latitude:0,longitude:181},{latitude:'28',longitude:0},{latitude:NaN,longitude:0}])assert.equal(validPoint(point),false);
});
test('spot text cannot escape the injected JavaScript payload',()=>{
  const name='</script><script>alert(1)</script>';
  const payload=scriptJson({name});
  assert.equal(payload.includes('<'),false);assert.equal(JSON.parse(payload).name,name);
});
test('map bundles Leaflet locally and provides OSM attribution',()=>{
  const html=mapHtml({latitude:28.3,longitude:-16.4},7);
  assert.ok(html.includes('https://tile.openstreetmap.org/{z}/{x}/{y}.png'));
  assert.ok(html.includes('https://www.openstreetmap.org/copyright'));
  assert.ok(!html.includes('<script src='));
  assert.ok(html.includes('label.textContent=p.name'));
});
