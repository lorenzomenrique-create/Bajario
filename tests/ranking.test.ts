import test from 'node:test';
import assert from 'node:assert/strict';
import { windFit, compatibility, type Reference } from '../src/services/forecast/compatibility';
import { affinityBand } from '../src/design/affinity';
import { rankForecasts, collectForecasts, type ForecastEntry } from '../src/services/forecast/ranking';
import type { Spot } from '../src/types/domain';
const ref:Reference={label:'Calma',quality:1,direction:[45,45],height:[1,2],period:[10,12],wind:[0,0],windDirection:null};
const spot=(id:string):Spot=>({id,name:id,latitude:28,longitude:-16,sampleLatitude:null,sampleLongitude:null,description:'',photoUri:null,isPrivate:1,isFavorite:0,createdAt:'',updatedAt:''});
const entry=(id:string,direction:number):ForecastEntry=>({spot:spot(id),refs:[ref],forecast:{provider:'Open-Meteo',model:'best_match',issuedAtUTC:null,retrievedAtUTC:'2026-10-20T10:00:00Z',requestedLatitude:28,requestedLongitude:-16,gridLatitude:28,gridLongitude:-16,hours:[{validAtUTC:'2026-10-20T12:00:00Z',heightM:1.5,periodS:11,directionDeg:direction,windSpeedKmh:14}]}});
test('calm wind is tolerant through 10 km/h, 14 scores 84, strong wind declines monotonically',()=>{
  assert.equal(windFit(0,[0,0]),1);assert.equal(windFit(10,[0,0]),1);
  assert.equal(Math.round(windFit(14,[0,0])*100),84);
  let last=1;for(let speed=0;speed<=60;speed++){const fit=windFit(speed,[0,0]);assert.ok(fit<=last && fit>=0);last=fit;}
  assert.equal(windFit(25,[0,0]),0.25);assert.equal(windFit(50,[0,0]),0);
  assert.equal(windFit(70,[50,null]),1);
  const hour=entry('a',45).forecast!.hours[0];
  assert.ok(compatibility(hour,[ref]).score!>=90);
});
test('affinity colour thresholds include zero and keep unknown neutral',()=>{
  assert.equal(affinityBand(null),null);
  for(const [score,band] of [[0,'red'],[14,'red'],[15,'orange'],[25,'orange'],[35,'yellow'],[59,'yellow'],[60,'lime'],[79,'lime'],[80,'green'],[100,'green']] as const)assert.equal(affinityBand(score),band);
});
test('ranking sorts best score first, unknown last, respects period and isolates references',()=>{
  const a=entry('NE',45),b=entry('NW',315),c:ForecastEntry={spot:spot('Error'),forecast:null,refs:[],error:'offline'};
  const now=new Date('2026-10-20T10:00:00Z');
  const ranked=rankForecasts([c,b,a],'today',now);assert.deepEqual(ranked.map(r=>r.spot.id),['NE','NW','Error']);
  assert.equal(rankForecasts([a],'tomorrow',now)[0].score,null);
  assert.equal(rankForecasts([{...a,refs:[]}],'today',now)[0].score,null);
  assert.equal(rankForecasts([a,b],'today',now)[0].score,compatibility(a.forecast!.hours[0],[ref]).score);
});
test('bulk runner limits concurrency and cancellation stops further work',async()=>{
  let active=0,max=0;const results:number[]=[];
  await collectForecasts([1,2,3,4,5],async n=>{active++;max=Math.max(active,max);await new Promise(resolve=>setTimeout(resolve,5));active--;return n;},new AbortController().signal,n=>results.push(n));
  assert.equal(max,2);assert.deepEqual(results.sort(),[1,2,3,4,5]);
  const controller=new AbortController();let started=0;
  await collectForecasts([1,2,3,4],async n=>{started++;controller.abort();return n;},controller.signal,()=>assert.fail('No results after cancellation'));
  assert.equal(started,1);
});
