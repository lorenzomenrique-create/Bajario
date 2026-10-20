import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { migrate } from '../src/data/schema';
import type { ObservationDatabase, ObservationWriter } from '../src/data/observations';
import { exportBackup, previewImport, readBackupData, restoreBackup } from '../src/data/backups';
import { createBackup, MAX_BACKUP_BYTES, parseBackup, toGeoJSON, utf8Size, validateBackup, type Backup, type BackupData } from '../src/features/backups/format';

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
function fixture():Backup {
  const spotId=randomUUID(),observationId=randomUUID();
  const data:BackupData={
    spots:[{id:spotId,name:"Peña '); DROP TABLE spots; --",latitude:28.2,longitude:-16.4,sampleLatitude:28.3,sampleLongitude:-16.5,description:'Nota privada ∿',photoUri:'local-photo.jpg',isPrivate:1,isFavorite:1,createdAt:now,updatedAt:now}],
    observations:[{id:observationId,spotId,observedAtUTC:now,quality:'no_funciona',waveHeightM:0,waveDirectionDeg:359,wavePeriodS:14,waveEnergyKJ:500,energyProvider:'Proveedor anotado',windSpeedKmh:0,windDirectionDeg:1,windGustKmh:null,tidePhase:'bajando',tideHeightM:-0.4,tideDatum:'Datum local',sourceType:'instrumento',sourceProvider:'Boya anotada',notes:'Sin datos inventados',photoUri:'observation.jpg',createdAt:now,updatedAt:now}],
    swells:[{id:randomUUID(),observationId,componentOrder:1,heightM:null,directionDeg:1,periodS:12,energyKJ:null,energyProvider:null}],
    profiles:[{id:randomUUID(),spotId,title:'Perfil circular',expectedQuality:'buena',directionFrom:350,directionTo:10,minHeightM:0,maxHeightM:2,maxWindKmh:8,tidePhase:'subiendo',notes:'Perfil independiente'}],
    settings:[{key:'theme',value:'dark'}],
  };return createBackup(data,now);
}
async function importAll(db:ObservationDatabase,b:Backup,policy:'keep'|'update'='keep',settings=true) {
  return restoreBackup(db,b,policy,(await previewImport(db,b)).token,settings);
}
test('backup round-trip restores every structured table, IDs, nulls, units and preferences after reopening SQLite',async()=>{
  const folder=mkdtempSync(join(tmpdir(),'bajario-backup-'));const path=join(folder,'restored.db');let native=new DatabaseSync(path);let db=adapter(native);
  const original=fixture();
  try {
    await migrate(db);await importAll(db,parseBackup(JSON.stringify(original)));
    native.close();native=new DatabaseSync(path);db=adapter(native);await migrate(db);
    const exported=parseBackup(JSON.stringify(await exportBackup(db)));
    for(const key of ['spots','observations','swells','profiles','settings'] as const)assert.deepEqual(exported[key],original[key]);
    assert.equal((await db.getFirstAsync<{integrity_check:string}>('PRAGMA integrity_check'))?.integrity_check,'ok');
    assert.deepEqual(await db.getAllAsync('PRAGMA foreign_key_check'),[]);
    assert.equal(exported.photos.included,false);assert.equal(exported.photos.omittedCount,0);
  } finally {native.close();rmSync(folder,{recursive:true,force:true});}
});
test('keep policy adds new journeys under an existing spot, preserves local data and is idempotent',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);const b=fixture();
  try {
    await migrate(db);await importAll(db,b);
    await db.runAsync('UPDATE spots SET name=?,photoUri=? WHERE id=?','Nombre local','keep.jpg',b.spots[0].id);
    await db.runAsync('UPDATE observations SET notes=?,photoUri=? WHERE id=?','Nota local','keep-observation.jpg',b.observations[0].id);
    const changed=structuredClone(b);changed.spots[0].name='Nombre de copia';changed.swells=[];
    changed.observations.push({...b.observations[0],id:randomUUID(),quality:'perfecta'});
    const result=await importAll(db,changed,'keep',false);assert.equal(result.added,1);assert.equal(result.kept,3);
    let local=await readBackupData(db);assert.equal(local.spots[0].name,'Nombre local');assert.equal(local.spots[0].photoUri,'keep.jpg');assert.equal(local.swells.length,1);
    assert.equal(local.observations.find(o=>o.id===b.observations[0].id)?.notes,'Nota local');
    await importAll(db,changed,'keep',false);local=await readBackupData(db);assert.equal(local.observations.length,2);assert.equal(local.swells.length,1);
  } finally {native.close();}
});
test('update policy replaces only matched records and their swell sets, preserving local photos and unrelated journeys',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);const b=fixture();
  try {
    await migrate(db);await importAll(db,b);
    const extra={...b.observations[0],id:randomUUID()};const local=structuredClone(b);local.observations.push(extra);await importAll(db,local);
    await db.runAsync('UPDATE observations SET photoUri=? WHERE id=?','keep.jpg',b.observations[0].id);
    await db.runAsync('UPDATE settings SET value=? WHERE key=?','light','theme');
    const changed=structuredClone(b);changed.observations[0].notes='Restaurada';changed.swells=[];changed.spots[0].name='Actualizada';
    const result=await importAll(db,changed,'update',false);assert.equal(result.updated,3);
    let rows=await readBackupData(db);assert.equal(rows.observations.length,2);assert.equal(rows.swells.length,0);assert.equal(rows.spots[0].name,'Actualizada');
    assert.equal(rows.observations.find(o=>o.id===b.observations[0].id)?.photoUri,'keep.jpg');assert.equal(rows.settings[0].value,'light');
    await importAll(db,changed,'update',true);rows=await readBackupData(db);assert.equal(rows.settings[0].value,'dark');
  } finally {native.close();}
});
test('stale preview aborts when any local data changes before confirmation',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);const b=fixture();
  try {
    await migrate(db);const review=await previewImport(db,b);await db.runAsync('INSERT INTO settings(key,value) VALUES (?,?)','theme','light');
    await assert.rejects(()=>restoreBackup(db,b,'update',review.token,true),/han cambiado/);
    assert.equal((await readBackupData(db)).spots.length,0);
  } finally {native.close();}
});
test('database failure halfway through restore rolls back parent rows, children and preferences',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);const b=fixture();
  try {
    await migrate(db);await importAll(db,b);const before=await readBackupData(db);
    const incoming=fixture();incoming.settings[0].value='light';
    native.exec("CREATE TRIGGER reject_profile BEFORE INSERT ON break_profiles BEGIN SELECT RAISE(ABORT,'failure for test'); END;");
    await assert.rejects(()=>importAll(db,incoming,'update',true),/failure for test/);
    assert.deepEqual(await readBackupData(db),before);
  } finally {native.close();}
});
test('colliding identifiers cannot reparent a journey, swell or profile',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);const existing=fixture();
  try {
    await migrate(db);await importAll(db,existing);const before=await readBackupData(db);
    for(const key of ['observations','swells','profiles'] as const) {
      const other=fixture();other[key][0].id=existing[key][0].id;
      if(key==='observations')other.swells[0].observationId=other.observations[0].id;
      await assert.rejects(()=>previewImport(db,other),/pertenece/);
      assert.deepEqual(await readBackupData(db),before);
    }
  } finally {native.close();}
});
test('corrupt and incompatible backups are rejected before any SQLite write',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);const valid=fixture();
  try {
    await migrate(db);await importAll(db,valid);const before=await readBackupData(db);const review=await previewImport(db,valid);
    const edits:((b:Record<string,unknown>)=>void)[]=[
      b=>{b.formatVersion=999;},b=>{b.schemaVersion=999;},b=>{b.spots=null;},b=>{b.exportedAtUTC='2026-02-30T00:00:00.000Z';},
      b=>{(b.spots as Backup['spots'])[0].latitude=91;},b=>{(b.spots as Backup['spots'])[0].sampleLongitude=null;},
      b=>{(b.spots as Backup['spots'])[0].photoUri='file:///private/external.jpg';},
      b=>{(b.observations as Backup['observations'])[0].spotId=randomUUID();},
      b=>{(b.observations as Backup['observations'])[0].wavePeriodS=0;},
      b=>{(b.observations as Backup['observations'])[0].waveHeightMaxM=-1;},
      b=>{(b.observations as Backup['observations'])[0].id='not-a-uuid';},
      b=>{(b.swells as Backup['swells']).push({...valid.swells[0],id:randomUUID()});},
      b=>{(b.profiles as Backup['profiles'])[0].maxHeightM=-1;},
      b=>{(b.spots as Backup['spots']).push({...valid.spots[0]});},
      b=>{(b.settings as unknown[]).push({key:'unexpected',value:'x'});},
      b=>{b.unexpected='must not be silently lost';},
    ];
    for(const edit of edits) {
      const value=structuredClone(valid) as unknown as Record<string,unknown>;edit(value);
      await assert.rejects(()=>restoreBackup(db,value,'keep',review.token,false));
      assert.deepEqual(await readBackupData(db),before);
    }
    assert.throws(()=>parseBackup('{"format":"bajario"'));
    assert.throws(()=>parseBackup('null'));
    assert.throws(()=>parseBackup(JSON.stringify(toGeoJSON(valid))),/GeoJSON/);
  } finally {native.close();}
});
test('exports explicitly exclude photos and file paths, and GeoJSON uses WGS84 longitude before latitude',()=>{
  const b=fixture();assert.equal(b.photos.omittedCount,2);assert.equal(b.spots[0].photoUri,null);assert.equal(b.observations[0].photoUri,null);
  const text=JSON.stringify(b);assert.ok(!text.includes('local-photo.jpg'));assert.ok(!text.includes('observation.jpg'));
  const geo=toGeoJSON(b);assert.equal(geo.type,'FeatureCollection');assert.equal(geo.features[0].geometry.type,'Point');
  assert.deepEqual(geo.features[0].geometry.coordinates,[-16.4,28.2]);assert.equal(geo.features[0].id,b.spots[0].id);
  assert.equal(geo.features[0].properties.isPrivate,true);assert.ok(!JSON.stringify(geo).includes('photoUri'));
});
test('empty backup is valid, makes no deletions and preserves existing records',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);const empty=await exportBackup(db);assert.deepEqual(toGeoJSON(empty).features,[]);
    await importAll(db,fixture());const before=await readBackupData(db);await importAll(db,empty,'update',false);assert.deepEqual(await readBackupData(db),before);
  } finally {native.close();}
});
test('file size is measured in UTF-8 bytes and BOM JSON is accepted',()=>{
  assert.equal(utf8Size('aé∿🌊'),10);
  const backup=fixture();assert.deepEqual(parseBackup('\uFEFF'+JSON.stringify(backup)),backup);
  assert.throws(()=>parseBackup('a'.repeat(MAX_BACKUP_BYTES+1)),/20 MB/);
  const invalid=fixture();invalid.swells[0].heightM=Infinity;assert.throws(()=>validateBackup(invalid));
});
test('restoring appearance from an untouched installation restores its light default only when requested',async()=>{
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);const empty=await exportBackup(db);
    await db.runAsync('INSERT INTO settings(key,value) VALUES (?,?)','theme','dark');
    await importAll(db,empty,'keep',false);assert.equal((await readBackupData(db)).settings[0].value,'dark');
    await importAll(db,empty,'keep',true);assert.equal((await readBackupData(db)).settings[0].value,'light');
  } finally {native.close();}
});

test('range backup round-trip and legacy version one import preserve values',async()=>{
  const original=fixture();const o=original.observations[0];
  o.waveHeightM=1.5;o.waveHeightMaxM=1.7;o.wavePeriodS=12;o.wavePeriodMaxS=14;
  o.waveEnergyKJ=100;o.waveEnergyMaxKJ=200;o.windSpeedKmh=null;o.windSpeedCategory='15-25';
  o.tideDatum=null;
  original.swells[0].heightM=0.5;original.swells[0].heightMaxM=0.8;
  const native=new DatabaseSync(':memory:');const db=adapter(native);
  try {
    await migrate(db);await importAll(db,parseBackup(JSON.stringify(original)));
    const exported=await exportBackup(db);
    assert.deepEqual(exported.observations,original.observations);
    assert.deepEqual(exported.swells,original.swells);
    const legacy=JSON.parse(JSON.stringify(fixture()));legacy.formatVersion=1;legacy.schemaVersion=1;
    for(const row of legacy.observations)for(const k of ['waveHeightMaxM','wavePeriodMaxS','waveEnergyMaxKJ','windSpeedCategory'])delete row[k];
    for(const row of legacy.swells)for(const k of ['heightMaxM','periodMaxS','energyMaxKJ'])delete row[k];
    const upgraded=parseBackup(JSON.stringify(legacy));
    assert.equal(upgraded.formatVersion,2);assert.equal(upgraded.observations[0].waveHeightMaxM,null);
    assert.equal(upgraded.observations[0].waveHeightM,legacy.observations[0].waveHeightM);
    const bad=structuredClone(original);bad.observations[0].waveHeightM=null;
    assert.throws(()=>parseBackup(JSON.stringify(bad)),/Rango/);
  } finally {native.close();}
});
