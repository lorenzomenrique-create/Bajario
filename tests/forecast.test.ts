import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMarine, fetchMarine, marineDistanceKm } from '../src/services/forecast/openMeteo';
const fixture=()=>({latitude:28,longitude:-16,hourly_units:{time:'unixtime',wave_height:'m',wave_period:'s',wave_direction:'°'},hourly:{time:[1792497600,1792501200],wave_height:[0,null],wave_period:[8,null],wave_direction:[360,null]}});
test('marine data preserves zero, unknown values, UTC and separate retrieval metadata',()=>{
  const f=parseMarine(fixture(),28.1,-16.1,new Date('2026-10-20T10:00:00Z'));
  assert.equal(f.hours[0].heightM,0);assert.equal(f.hours[1].heightM,null);assert.equal(f.hours[1].directionDeg,null);
  assert.equal(f.hours[0].directionDeg,0);assert.equal(f.hours[0].validAtUTC,new Date(1792497600000).toISOString());
  assert.equal(f.issuedAtUTC,null);assert.equal(f.retrievedAtUTC,'2026-10-20T10:00:00.000Z');assert.equal(f.gridLatitude,28);assert.equal(f.requestedLatitude,28.1);
});
test('marine parser rejects mismatched arrays, units, invalid coordinates and dates',()=>{
  const a=fixture();a.hourly.wave_period.pop();assert.throws(()=>parseMarine(a,28,-16));
  const b=fixture();b.hourly_units.wave_height='ft';assert.throws(()=>parseMarine(b,28,-16));
  const c=fixture();c.hourly.time.reverse();assert.throws(()=>parseMarine(c,28,-16));
  const d=fixture();d.hourly.wave_height[0]=-1;assert.throws(()=>parseMarine(d,28,-16));
  assert.throws(()=>parseMarine(fixture(),NaN,-16));assert.throws(()=>parseMarine(fixture(),28,181));
});
test('request uses only explicit point and marine parameters, passes cancellation',async()=>{
  const controller=new AbortController();let calls=0;
  const request:typeof fetch=async(input,init)=>{
    calls++;const url=new URL(String(input));assert.equal(url.origin,'https://marine-api.open-meteo.com');
    assert.equal(url.searchParams.get('latitude'),'28');assert.equal(url.searchParams.get('forecast_hours'),'48');
    assert.equal(url.searchParams.get('timeformat'),'unixtime');assert.equal(init?.signal,controller.signal);
    assert.equal(url.searchParams.get('cell_selection'),'sea');assert.equal(url.searchParams.has('spotId'),false);return new Response(JSON.stringify(fixture()));
  };
  await fetchMarine(28,-16,controller.signal,request);assert.equal(calls,1);
  await assert.rejects(fetchMarine(91,-16,controller.signal,request));assert.equal(calls,1);
});
test('provider errors and network failures do not fabricate forecasts',async()=>{
  const signal=new AbortController().signal;
  await assert.rejects(fetchMarine(28,-16,signal,async()=>new Response('',{status:429})));
  await assert.rejects(fetchMarine(28,-16,signal,async()=>{throw new Error('offline');}));
  await assert.rejects(fetchMarine(28,-16,signal,async()=>new Response('{}')));
});

test('nearby sea cell must contain height data, while zero height remains valid',async()=>{
  const signal=new AbortController().signal;
  const empty=fixture();empty.hourly.wave_height=[null,null];
  await assert.rejects(fetchMarine(28,-16,signal,async()=>new Response(JSON.stringify(empty))),/Sin datos marinos/);
  const forecast=await fetchMarine(28.1,-16.1,signal,async()=>new Response(JSON.stringify(fixture())));
  assert.equal(forecast.gridLatitude,28);assert.equal(forecast.requestedLatitude,28.1);
  assert.equal(forecast.hours[0].heightM,0);
});
test('distance uses returned grid coordinates including across the date line',()=>{
  assert.equal(marineDistanceKm(28,-16,28,-16),0);
  assert.ok(Math.abs(marineDistanceKm(0,0,0,1)-111.195)<0.01);
  assert.ok(Math.abs(marineDistanceKm(0,179.5,0,-179.5)-111.195)<0.01);
});