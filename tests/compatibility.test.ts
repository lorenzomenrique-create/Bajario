import test from 'node:test';
import assert from 'node:assert/strict';
import { compatibility, directionFit, rangeFit, type Reference } from '../src/services/forecast/compatibility';
import { periodHours } from '../src/services/forecast/periods';
import { fetchForecast, mergeWind, parseMarine } from '../src/services/forecast/openMeteo';
import type { MarineHour } from '../src/services/forecast/contracts';
const ref:Reference={label:'NE buena',quality:1,direction:[45,45],height:[1.5,1.7],period:[10,12],wind:[0,15],windDirection:45};
const hour:MarineHour={validAtUTC:'2026-10-20T12:00:00Z',heightM:1.6,periodS:11,directionDeg:45,windSpeedKmh:10,windDirectionDeg:45};
test('NE, NNE, NW and opposite swell directions progressively reduce compatibility',()=>{
  const score=(d:number)=>compatibility({...hour,directionDeg:d},[ref]).score!;
  assert.equal(score(45),100);assert.ok(score(22.5)>score(315));assert.ok(score(315)<20);assert.ok(score(225)<20);
  assert.ok(directionFit(359,0,0)>0.99);assert.equal(directionFit(0,350,10),1);
});
test('height period and wind deviations reduce match smoothly outside ranges',()=>{
  for(const field of ['heightM','periodS','windSpeedKmh'] as const){
    const base=hour[field]!;const a=compatibility({...hour,[field]:base+10},[ref]).score!;
    const b=compatibility({...hour,[field]:base+20},[ref]).score!;assert.ok(a<100);assert.ok(b<=a);
  }
  assert.equal(rangeFit(1.5,[1.5,1.7],0.5),1);assert.equal(rangeFit(1.7,[1.5,1.7],0.5),1);
  assert.equal(rangeFit(70,[50,null],10),1);
});
test('unknown data never earns full match and cannot substitute for direction or height',()=>{
  assert.equal(compatibility(hour,[]).score,null);
  assert.equal(compatibility({...hour,directionDeg:null},[ref]).score,null);
  assert.equal(compatibility({...hour,heightM:null},[ref]).score,null);
  const partial=compatibility({...hour,windSpeedKmh:null,windDirectionDeg:null},[ref]);
  assert.equal(partial.score,80);assert.equal(partial.coverage,80);
  assert.equal(compatibility(hour,[{...ref,direction:null}]).score,null);
});
test('similar unfavourable records lower score; duplicate positive records do not inflate it',()=>{
  assert.ok(compatibility(hour,[ref,{...ref,label:'No funciona',quality:0}]).score!<compatibility(hour,[ref]).score!);
  assert.equal(compatibility(hour,[ref,ref]).score,compatibility(hour,[ref]).score);
  assert.equal(compatibility(hour,[{...ref,quality:0}]).score,null);
});
const h=(utc:string):MarineHour=>({...hour,validAtUTC:utc});
test('today and tomorrow follow Canary midnight, not UTC midnight',()=>{
  const now=new Date('2026-07-20T22:30:00Z');
  const hours=[h('2026-07-20T22:00:00Z'),h('2026-07-20T23:00:00Z'),h('2026-07-21T22:00:00Z'),h('2026-07-21T23:00:00Z')];
  assert.equal(periodHours(hours,'today',now).length,1);assert.equal(periodHours(hours,'tomorrow',now).length,2);
});
test('week spans seven Canary calendar days and DST repeated hours remain distinct',()=>{
  const now=new Date('2026-10-24T12:00:00Z');
  const hours=[h('2026-10-25T00:00:00Z'),h('2026-10-25T01:00:00Z'),h('2026-10-30T23:00:00Z'),h('2026-10-31T00:00:00Z')];
  assert.equal(periodHours(hours,'tomorrow',now).length,2);assert.equal(periodHours(hours,'week',now).length,3);
});
const marine=()=>({latitude:28,longitude:-16,hourly_units:{time:'unixtime',wave_height:'m',wave_period:'s',wave_direction:'°'},hourly:{time:[1792497600,1792501200],wave_height:[1,2],wave_period:[8,9],wave_direction:[45,45]}});
const weather=()=>({hourly_units:{time:'unixtime',wind_speed_10m:'km/h',wind_direction_10m:'°'},hourly:{time:[1792501200],wind_speed_10m:[0],wind_direction_10m:[360]}});
test('wind joins by UTC time, preserves zero, rejects incorrect units and invalid data',()=>{
  const forecast=parseMarine(marine(),28,-16),merged=mergeWind(forecast,weather());
  assert.equal(merged.hours[0].windSpeedKmh,null);assert.equal(merged.hours[1].windSpeedKmh,0);assert.equal(merged.hours[1].windDirectionDeg,0);
  const invalid=weather();invalid.hourly_units.wind_speed_10m='mph';assert.throws(()=>mergeWind(forecast,invalid));
  const bad=weather();bad.hourly.wind_speed_10m=[-1];assert.throws(()=>mergeWind(forecast,bad));
});
test('weather failure preserves marine data; abort cancels combined results',async()=>{
  const request:typeof fetch=async(input)=>String(input).includes('marine-api')?new Response(JSON.stringify(marine())):new Response('',{status:503});
  const controller=new AbortController(),result=await fetchForecast(28,-16,controller.signal,request);
  assert.equal(result.windUnavailable,true);assert.equal(result.hours[0].heightM,1);assert.equal(result.hours[0].windSpeedKmh,null);
  controller.abort();await assert.rejects(fetchForecast(28,-16,controller.signal,request));
});
