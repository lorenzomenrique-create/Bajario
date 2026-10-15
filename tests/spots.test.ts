import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from '../src/data/schema';
import { deleteSpot, listSpots, saveSpot, type SpotSummary } from '../src/data/spots';
import type { ObservationDatabase, ObservationWriter } from '../src/data/observations';
import { filterSpots, parseSpot, type SpotDraft } from '../src/features/spots/model';
import type { Spot } from '../src/types/domain';

function adapter(native:DatabaseSync) {
  const db:ObservationDatabase & {execAsync:(sql:string)=>Promise<void>;withTransactionAsync:(task:()=>Promise<void>)=>Promise<void>}={
    async execAsync(sql){native.exec(sql);},
    async getFirstAsync<T>(sql:string,...args:(string|number|null)[]){return (native.prepare(sql).get(...args)??null) as T|null;},
    async getAllAsync<T>(sql:string,...args:(string|number|null)[]){return native.prepare(sql).all(...args) as T[];},
    async runAsync(sql,...args){return {changes:Number(native.prepare(sql).run(...args).changes)};},
    async withTransactionAsync(task){native.exec('BEGIN');try{await task();native.exec('COMMIT');}catch(e){native.exec('ROLLBACK');throw e;}},
    async withExclusiveTransactionAsync(task:(tx:ObservationWriter)=>Promise<void>){await db.withTransactionAsync(()=>task(db));},
  };return db;
}
const now='2026-10-14T12:00:00.000Z';
const draft:SpotDraft={name:'  Ola de prueba  ',lat:'28,3',lon:'-16,4',sampleLat:'',sampleLon:'',description:'Nota privada',favorite:false};
const spot=(id:string):Spot=>({id,...parseSpot(draft),photoUri:null,createdAt:now,updatedAt:now});

test('phase 2: actual repository creates and persists 20 distinct spots, edits favorites and preserves timestamps',async()=>{
  const folder=mkdtempSync(join(tmpdir(),'bajario-spots-'));const file=join(folder,'test.db');let native=new DatabaseSync(file);let db=adapter(native);
  try {
    await migrate(db);
    for(let i=0;i<20;i++)await saveSpot(db,{...spot(`s${i}`),name:`Ola ${i}`,latitude:28+i/100});
    let rows=await listSpots(db);assert.equal(rows.length,20);assert.equal(new Set(rows.map(s=>s.id)).size,20);
    assert.ok(rows.every(s=>s.isPrivate===1 && s.observationCount===0 && s.lastObservedAt===null));
    const changed={...spot('s0'),name:"Peña '); DROP TABLE spots; --",description:'Cambio',latitude:0,longitude:0,sampleLatitude:28.1,sampleLongitude:-16.2,isFavorite:1 as const,createdAt:'2000-01-01T00:00:00.000Z',updatedAt:'2026-10-15T12:00:00.000Z'};
    await saveSpot(db,changed,true);
    native.close();native=new DatabaseSync(file);db=adapter(native);await migrate(db);await migrate(db);
    rows=await listSpots(db);assert.equal(rows.length,20);const result=rows.find(s=>s.id==='s0')!;
    assert.equal(result.name,changed.name);assert.equal(result.createdAt,now);assert.equal(result.updatedAt,changed.updatedAt);
    assert.equal(result.isFavorite,1);assert.equal(result.latitude,0);assert.equal(result.longitude,0);assert.equal(result.sampleLongitude,-16.2);
    assert.equal(rows.find(s=>s.id==='s1')?.name,'Ola 1');
    await saveSpot(db,{...result,isFavorite:0,sampleLatitude:null,sampleLongitude:null},true);
    const cleared=(await listSpots(db)).find(s=>s.id==='s0')!;assert.equal(cleared.isFavorite,0);assert.equal(cleared.sampleLatitude,null);
    assert.equal((await db.getFirstAsync<{integrity_check:string}>('PRAGMA integrity_check'))?.integrity_check,'ok');
    assert.deepEqual(await db.getAllAsync('PRAGMA foreign_key_check'),[]);
  } finally {native.close();rmSync(folder,{recursive:true,force:true});}
});
test('phase 2: duplicate IDs, invalid edits and stale editors cannot replace or resurrect a spot',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await saveSpot(db,spot('a'));
    await assert.rejects(()=>saveSpot(db,{...spot('a'),name:'Duplicado'}));
    for(const invalid of [{latitude:91},{longitude:-181},{sampleLatitude:28,sampleLongitude:null},{name:'   '}]) {
      await assert.rejects(()=>saveSpot(db,{...spot('a'),...invalid},true));
      assert.equal((await listSpots(db))[0].name,'Ola de prueba');
    }
    await deleteSpot(db,'a');await assert.rejects(()=>saveSpot(db,spot('a'),true),/ya no existe/);
    assert.equal((await listSpots(db)).length,0);
  } finally {native.close();}
});
test('phase 2: summaries count journeys; delete cascades only selected spot and returns only its photos',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await saveSpot(db,{...spot('a'),photoUri:'cover-a.jpg'});await saveSpot(db,{...spot('b'),photoUri:'cover-b.jpg'});
    for(const [id,parent,date] of [['o1','a',now],['o2','a','2026-10-15T12:00:00.000Z'],['o3','b',now]]) {
      await db.runAsync('INSERT INTO observations(id,spotId,observedAtUTC,quality,photoUri,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?)',id,parent,date,'buena',`${id}.jpg`,now,now);
      await db.runAsync('INSERT INTO swell_components(id,observationId,componentOrder) VALUES (?,?,?)',`s-${id}`,id,1);
      await db.runAsync('INSERT INTO break_profiles(id,spotId,title,expectedQuality) VALUES (?,?,?,?)',`p-${id}`,parent,'Perfil','buena');
    }
    const a=(await listSpots(db)).find(s=>s.id==='a')!;assert.equal(a.observationCount,2);assert.equal(a.lastObservedAt,'2026-10-15T12:00:00.000Z');assert.equal(a.photoUri,'cover-a.jpg');
    await saveSpot(db,{...a,name:'Nueva etiqueta',photoUri:'cover-a-v2.jpg'},true);assert.equal((await listSpots(db)).find(s=>s.id==='a')?.photoUri,'cover-a-v2.jpg');
    assert.deepEqual((await deleteSpot(db,'a')).sort(),['cover-a-v2.jpg','o1.jpg','o2.jpg']);
    assert.deepEqual((await listSpots(db)).map(s=>s.id),['b']);
    for(const table of ['observations','swell_components','break_profiles'])assert.equal((await db.getAllAsync(`SELECT * FROM ${table}`)).length,1);
    assert.deepEqual(await deleteSpot(db,'missing'),[]);
  } finally {native.close();}
});
test('phase 2: failed delete rolls back cascades and does not return files for removal',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await saveSpot(db,spot('a'));
    await db.runAsync('INSERT INTO observations(id,spotId,observedAtUTC,quality,photoUri,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?)','o','a',now,'buena','owned.jpg',now,now);
    native.exec("CREATE TRIGGER prevent_delete BEFORE DELETE ON spots BEGIN SELECT RAISE(ABORT, 'test failure'); END;");
    await assert.rejects(()=>deleteSpot(db,'a'),/test failure/);
    assert.equal((await listSpots(db))[0].observationCount,1);
    assert.equal((await db.getFirstAsync<{photoUri:string}>('SELECT photoUri FROM observations'))?.photoUri,'owned.jpg');
  } finally {native.close();}
});
test('phase 2: form accepts boundaries/comma/zero and rejects incomplete coordinates without inventing values',()=>{
  const parsed=parseSpot(draft);assert.equal(parsed.name,'Ola de prueba');assert.equal(parsed.longitude,-16.4);assert.equal(parsed.sampleLatitude,null);
  const origin=parseSpot({...draft,lat:'0',lon:'0',sampleLat:'0',sampleLon:'0'});assert.equal(origin.latitude,0);assert.equal(origin.sampleLongitude,0);
  assert.equal(parseSpot({...draft,lat:'-90',lon:'180'}).latitude,-90);
  for(const invalid of [{name:'  '},{lat:''},{lon:''},{lat:'90,01'},{lon:'-180,1'},{lat:'NaN'},{lat:'Infinity'},{lat:'28 grados'},{sampleLat:'28',sampleLon:''},{sampleLat:'',sampleLon:'-16'},{sampleLat:'91',sampleLon:'-16'}])assert.throws(()=>parseSpot({...draft,...invalid}));
});
test('phase 2: library search, combined filters and both sort modes leave original data unchanged',()=>{
  const rows:SpotSummary[]=[
    {...spot('a'),name:'Peña Alta',isFavorite:1,observationCount:2,lastObservedAt:'2026-10-16T12:00:00.000Z'},
    {...spot('b'),name:'Baja',observationCount:0,lastObservedAt:null},
    {...spot('c'),name:'El Veril',isFavorite:1,observationCount:1,lastObservedAt:'2026-10-13T12:00:00.000Z'},
  ];
  const original=JSON.stringify(rows);
  assert.deepEqual(filterSpots(rows,'  PEÑA  ','Todas',false).map(s=>s.id),['a']);
  assert.deepEqual(filterSpots(rows,'pena','Favoritas',false).map(s=>s.id),['a']);
  assert.deepEqual(filterSpots(rows,'','Sin registros',false).map(s=>s.id),['b']);
  assert.deepEqual(filterSpots(rows,'','Con registros',false).map(s=>s.id),['c','a']);
  assert.deepEqual(filterSpots(rows,'','Todas',false).map(s=>s.id),['b','c','a']);
  assert.deepEqual(filterSpots(rows,'','Todas',true).map(s=>s.id),['a','b','c']);
  assert.deepEqual(filterSpots(rows,'inexistente','Todas',false),[]);assert.equal(JSON.stringify(rows),original);
});
