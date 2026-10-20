import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate, migration1, ensureCurrentSchema } from '../src/data/schema';
import { deleteObservation, getObservation, listObservations, queryHistory, saveObservation, type ObservationDatabase, type ObservationWriter } from '../src/data/observations';
import { canaryCandidates, canaryFields } from '../src/utils/dates';
import { observationDraft, parseObservation, parseSwell, emptySwell } from '../src/features/observations/model';
import type { Observation, SwellComponent } from '../src/types/domain';

function adapter(db:DatabaseSync) {
  const result:ObservationDatabase & {execAsync:(sql:string)=>Promise<void>;withTransactionAsync:(task:()=>Promise<void>)=>Promise<void>}={
    async execAsync(sql){db.exec(sql);},
    async getFirstAsync<T>(sql:string,...args:(string|number|null)[]){return (db.prepare(sql).get(...args)??null) as T|null;},
    async getAllAsync<T>(sql:string,...args:(string|number|null)[]){return db.prepare(sql).all(...args) as T[];},
    async runAsync(sql,...args){return {changes:Number(db.prepare(sql).run(...args).changes)};},
    async withTransactionAsync(task){db.exec('BEGIN');try{await task();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}},
    async withExclusiveTransactionAsync(task:(tx:ObservationWriter)=>Promise<void>){await result.withTransactionAsync(()=>task(result));},
  };return result;
}
const now='2026-10-14T12:00:00.000Z';
function record(id:string):Observation {
  const d=observationDraft();d.quality='buena';
  return {...parseObservation(d),id,spotId:'spot',observedAtUTC:now,photoUri:null,createdAt:now,updatedAt:now};
}
function swell(id:string,observationId:string):SwellComponent {
  return {id,observationId,componentOrder:1,heightM:1.5,directionDeg:359,periodS:14,energyKJ:null,energyProvider:null};
}
test('observation repository persists independent journeys, swells and nulls across restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'bajario-observations-'));const path=join(dir,'test.db');let native=new DatabaseSync(path);let db=adapter(native);
  try {
    await migrate(db);await db.runAsync('INSERT INTO spots(id,name,latitude,longitude,createdAt,updatedAt) VALUES (?,?,?,?,?,?)','spot','Test privado',28,-16,now,now);
    const first=record('first'),second={...record('second'),quality:'no_funciona' as const};
    await saveObservation(db,first,[swell('s1','first')],false);await saveObservation(db,second,[],false);
    await saveObservation(db,{...first,quality:'perfecta',notes:"Mar de fondo; 'texto'"},[swell('s2','first'),{...swell('s3','first'),componentOrder:2}],true);
    assert.equal((await getObservation(db,'second'))?.observation.quality,'no_funciona');
    native.close();native=new DatabaseSync(path);db=adapter(native);await migrate(db);
    assert.equal((await getObservation(db,'first'))?.swells.length,2);
    assert.equal((await getObservation(db,'first'))?.observation.notes,"Mar de fondo; 'texto'");
    assert.equal((await getObservation(db,'second'))?.observation.waveHeightM,null);
    await deleteObservation(db,'first');assert.equal(await getObservation(db,'first'),null);
    assert.equal((await listObservations(db,'spot')).length,1);
    assert.equal((await db.getAllAsync('SELECT * FROM swell_components')).length,0);
    await assert.rejects(()=>saveObservation(db,first,[],true),/ya no existe/);
    assert.equal((await getObservation(db,'second'))?.observation.quality,'no_funciona');
  } finally {native.close();rmSync(dir,{recursive:true,force:true});}
});
test('failed swell writes roll back observation edits and keep prior components',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await db.runAsync('INSERT INTO spots(id,name,latitude,longitude,createdAt,updatedAt) VALUES (?,?,?,?,?,?)','spot','Test',28,-16,now,now);
    const o=record('first');await saveObservation(db,o,[swell('s1',o.id)],false);
    await assert.rejects(()=>saveObservation(db,{...o,quality:'mala'},[{...swell('bad',o.id),periodS:-1}],true));
    assert.equal((await getObservation(db,o.id))?.observation.quality,'buena');
    assert.equal((await getObservation(db,o.id))?.swells[0].id,'s1');
    await assert.rejects(()=>saveObservation(db,{...record('other'),spotId:'missing'},[],false));
    assert.equal(await getObservation(db,'other'),null);
    await assert.rejects(()=>saveObservation(db,record('new'),[swell('foreign','wrong')],false),/no pertenece/);
    assert.equal(await getObservation(db,'new'),null);
  } finally {native.close();}
});
test('history filters and pagination retain zero, exclude unknown and prevent SQL interpolation',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await db.runAsync('INSERT INTO spots(id,name,latitude,longitude,createdAt,updatedAt) VALUES (?,?,?,?,?,?)','spot','Test',28,-16,now,now);
    for(let i=0;i<35;i++)await saveObservation(db,{...record(String(i)),observedAtUTC:`2026-10-14T12:${String(i).padStart(2,'0')}:00.000Z`,waveHeightM:i===0?null:i-1,quality:i%2?'buena':'mala',tidePhase:'bajando'},[],false);
    assert.equal((await queryHistory(db,'spot',{},30)).length,30);
    assert.equal((await queryHistory(db,'spot',{},30,30)).length,5);
    assert.equal((await queryHistory(db,'spot',{minHeight:0},50)).length,34);
    assert.equal((await queryHistory(db,'spot',{quality:'buena',tidePhase:'bajando'},50)).length,17);
    assert.equal((await queryHistory(db,'spot',{quality:"buena' OR 1=1 --"})).length,0);
    assert.equal((await queryHistory(db,'spot',{fromUTC:'2026-10-14T12:02:00.000Z',untilUTC:'2026-10-14T12:04:00.000Z'})).length,2);
  } finally {native.close();}
});
test('form validates incomplete observations, decimal comma, providers and signed tide heights',()=>{
  const draft=observationDraft();assert.throws(()=>parseObservation(draft),/calidad/);
  draft.quality='no_funciona';let parsed=parseObservation(draft);assert.equal(parsed.waveHeightM,null);assert.equal(parsed.windSpeedKmh,null);
  draft.wave.heightM='0';draft.wave.periodS='12,5';draft.wave.directionDeg='360';draft.tideHeightM='-0,5';
  assert.equal(parseObservation(draft).tideDatum,null);draft.tideDatum='Referencia local';
  parsed=parseObservation(draft);assert.equal(parsed.tideHeightM,-0.5);assert.equal(parsed.waveDirectionDeg,0);assert.equal(parsed.waveHeightM,0);assert.equal(parsed.wavePeriodS,12.5);
  draft.wave.energyKJ='500';assert.equal(parseObservation(draft).energyProvider,null);draft.wave.energyProvider='Proveedor declarado';
  assert.equal(parseObservation(draft).waveEnergyKJ,500);
  draft.sourceType='instrumento';assert.throws(()=>parseObservation(draft),/instrumento/);
  draft.sourceProvider='Instrumento local';assert.equal(parseObservation(draft).sourceType,'instrumento');
  assert.throws(()=>parseSwell({...emptySwell('s'),periodS:'0'}),/mayor/);
  assert.throws(()=>parseSwell({...emptySwell('s'),heightM:'-1'}),/cero/);
});
test('Canary form time conversion rejects impossible dates and spring gaps, resolves autumn folds explicitly',()=>{
  assert.deepEqual(canaryCandidates('2026-07-15','09:30'),['2026-07-15T08:30:00.000Z']);
  assert.deepEqual(canaryCandidates('2026-01-15','09:30'),['2026-01-15T09:30:00.000Z']);
  assert.throws(()=>canaryCandidates('2026-03-29','01:30'),/inexistente/);
  assert.deepEqual(canaryCandidates('2026-10-25','01:30'),['2026-10-25T00:30:00.000Z','2026-10-25T01:30:00.000Z']);
  assert.throws(()=>canaryCandidates('2026-02-29','12:00'));
  assert.throws(()=>canaryCandidates('2026-04-31','12:00'));
  assert.throws(()=>canaryCandidates('2026-10-14','24:00'));
  assert.deepEqual(canaryFields('2026-07-15T23:30:00.000Z'),{date:'2026-07-16',time:'00:30'});
});

test('ranges, compass and wind categories survive save, editing and reread',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await db.runAsync('INSERT INTO spots(id,name,latitude,longitude,createdAt,updatedAt) VALUES (?,?,?,?,?,?)','spot','Test',28,-16,now,now);
    const d=observationDraft();d.quality='buena';d.wave.heightM='1,5';d.wave.heightMaxM='1,7';
    d.wave.periodS='12';d.wave.periodMaxS='14';d.wave.energyKJ='0';d.wave.energyMaxKJ='100';
    d.wave.directionDeg='337.5';d.windSpeedCategory='0-15';d.tideHeightM='0,5';
    const values=parseObservation(d);await saveObservation(db,{...record('range'),...values},[],false);
    const saved=(await getObservation(db,'range'))!.observation;const edited=observationDraft(saved);
    assert.equal(edited.wave.heightMaxM,'1.7');assert.equal(edited.windSpeedCategory,'0-15');
    assert.equal(saved.waveDirectionDeg,337.5);assert.equal(saved.windSpeedKmh,null);assert.equal(saved.tideDatum,null);
    assert.equal(saved.energyProvider,null);assert.equal(saved.waveEnergyMaxKJ,100);
    edited.wave.heightMaxM='1';assert.throws(()=>parseObservation(edited),/máximo/);
    edited.wave.heightM='';assert.throws(()=>parseObservation(edited),/mínimo/);
    edited.wave.heightM='1';edited.wave.heightMaxM='';edited.wave.periodMaxS='0';assert.throws(()=>parseObservation(edited),/mayor/);
  } finally {native.close();}
});

test('editing legacy records preserves hidden metadata and exact values',()=>{
  const old={...record('legacy'),waveDirectionDeg:301,windSpeedKmh:7,windGustKmh:11,energyProvider:'Original',tideDatum:'Original datum'};
  const d=observationDraft(old);d.notes='Nueva nota';const parsed=parseObservation(d);
  assert.equal(parsed.waveDirectionDeg,301);assert.equal(parsed.windSpeedKmh,7);
  assert.equal(parsed.windGustKmh,11);assert.equal(parsed.energyProvider,'Original');assert.equal(parsed.tideDatum,'Original datum');
});

test('saving a draft after Fast Refresh upgrades the old schema and preserves existing spots',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await db.execAsync(migration1);
    await db.runAsync('INSERT INTO spots(id,name,latitude,longitude,createdAt,updatedAt) VALUES (?,?,?,?,?,?)','spot','Test',28,-16,now,now);
    const o={...record('refresh'),waveHeightM:1.5,waveHeightMaxM:1.7,tideHeightM:0.5,tideDatum:null};
    await assert.rejects(()=>saveObservation(db,o,[],false),/column/);
    await ensureCurrentSchema(db);
    await saveObservation(db,o,[],false);
    assert.equal((await getObservation(db,o.id))?.observation.waveHeightMaxM,1.7);
    assert.equal((await db.getAllAsync('SELECT * FROM spots')).length,1);
    await ensureCurrentSchema(db);
    assert.equal((await listObservations(db)).length,1);
  } finally {native.close();}
});
