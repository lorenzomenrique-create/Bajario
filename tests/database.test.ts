import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { migrate, migration1 } from '../src/data/schema';
function adapter(db:DatabaseSync) {
  return {
    async execAsync(sql:string) {db.exec(sql);},
    async getFirstAsync<T>(sql:string) {return (db.prepare(sql).get()??null) as T|null;},
    async withTransactionAsync(task:()=>Promise<void>) {
      db.exec('BEGIN');try {await task();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
    },
  };
}
const now='2026-10-14T12:00:00.000Z';
function addSpot(db:DatabaseSync,id=randomUUID()) {
  db.prepare('INSERT INTO spots(id,name,latitude,longitude,createdAt,updatedAt) VALUES (?,?,?,?,?,?)').run(id,'Ola de prueba',28,-16,now,now);return id;
}
test('migration is repeatable, rejects newer schemas, preserves 20 spots across restart',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'bajario-test-')); const file=join(dir,'test.db');let db=new DatabaseSync(file);
  try {
    await migrate(adapter(db)); await migrate(adapter(db));
    for(let i=0;i<20;i++)addSpot(db);
    db.close(); db=new DatabaseSync(file); await migrate(adapter(db));
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM spots').get()?.n,20);
    assert.equal(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys,1);
    db.exec('PRAGMA user_version=999'); await assert.rejects(()=>migrate(adapter(db)),/más reciente/);
  } finally {db.close();rmSync(dir,{recursive:true,force:true});}
});
test('independent observations, updates, deletion and cascading foreign keys',async()=>{
  const db=new DatabaseSync(':memory:');
  try {
    await migrate(adapter(db)); const spotId=addSpot(db);
    const insert=db.prepare('INSERT INTO observations(id,spotId,observedAtUTC,quality,createdAt,updatedAt) VALUES (?,?,?,?,?,?)');
    const first=randomUUID(),second=randomUUID();
    insert.run(first,spotId,now,'perfecta',now,now);insert.run(second,spotId,now,'no_funciona',now,now);
    assert.throws(()=>insert.run(randomUUID(),'missing',now,'buena',now,now));
    db.prepare('UPDATE observations SET quality=? WHERE id=?').run('moderada',first);
    assert.equal(db.prepare('SELECT quality FROM observations WHERE id=?').get(second)?.quality,'no_funciona');
    assert.equal(db.prepare('SELECT waveHeightM FROM observations WHERE id=?').get(second)?.waveHeightM,null);
    db.prepare('DELETE FROM observations WHERE id=?').run(first);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM observations').get()?.n,1);
    db.prepare('INSERT INTO swell_components(id,observationId,componentOrder) VALUES (?,?,?)').run(randomUUID(),second,1);
    db.prepare('UPDATE spots SET name=? WHERE id=?').run('Nuevo nombre',spotId);
    assert.equal(db.prepare('SELECT name FROM spots WHERE id=?').get(spotId)?.name,'Nuevo nombre');
    db.prepare('DELETE FROM spots WHERE id=?').run(spotId);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM observations').get()?.n,0);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM swell_components').get()?.n,0);
  } finally {db.close();}
});
test('database constraints reject invalid coordinates and incomplete marine point',async()=>{
  const db=new DatabaseSync(':memory:');
  try {await migrate(adapter(db)); const id=addSpot(db);
    assert.throws(()=>db.prepare('UPDATE spots SET latitude=91 WHERE id=?').run(id));
    assert.throws(()=>db.prepare('UPDATE spots SET sampleLatitude=28 WHERE id=?').run(id));
    assert.throws(()=>db.prepare('UPDATE spots SET isPrivate=0 WHERE id=?').run(id));
  } finally {db.close();}
});

test('schema two migrates existing observations and swells without data loss and restores foreign keys',async()=>{
  const db=new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys=ON;');db.exec(migration1);const spot=addSpot(db);
    db.prepare('INSERT INTO observations(id,spotId,observedAtUTC,quality,waveHeightM,tideHeightM,tideDatum,windSpeedKmh,createdAt,updatedAt) VALUES (?,?,?,?,?,?,?,?,?,?)').run('old',spot,now,'buena',1.5,0.4,'local',8,now,now);
    db.exec("INSERT INTO swell_components(id,observationId,componentOrder,heightM) VALUES ('s','old',1,0.5)");
    await migrate(adapter(db));await migrate(adapter(db));
    assert.equal(db.prepare('PRAGMA user_version').get()?.user_version,2);
    assert.equal(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys,1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM swell_components').get()?.n,1);
    const row=db.prepare("SELECT * FROM observations WHERE id='old'").get();
    assert.equal(row?.waveHeightM,1.5);assert.equal(row?.waveHeightMaxM,null);assert.equal(row?.windSpeedKmh,8);
    db.exec("UPDATE observations SET tideDatum=NULL, waveHeightMaxM=1.7 WHERE id='old'");
    assert.throws(()=>db.exec("UPDATE observations SET waveHeightMaxM=1 WHERE id='old'"));
    db.exec("DELETE FROM observations WHERE id='old'");assert.equal(db.prepare('SELECT COUNT(*) AS n FROM swell_components').get()?.n,0);
  } finally {db.close();}
});

test('failed schema migration rolls back and leaves foreign keys active',async()=>{
  const db=new DatabaseSync(':memory:');
  try {
    db.exec('PRAGMA foreign_keys=ON;');db.exec(migration1);addSpot(db);
    const base=adapter(db);const failing={...base,async execAsync(sql:string){
      await base.execAsync(sql);
      if(sql.includes('PRAGMA user_version = 2'))throw new Error('fallo inducido');
    }};
    await assert.rejects(()=>migrate(failing),/inducido/);
    assert.equal(db.prepare('PRAGMA user_version').get()?.user_version,1);
    assert.equal(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys,1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM spots').get()?.n,1);
    await migrate(base);assert.equal(db.prepare('PRAGMA user_version').get()?.user_version,2);
  } finally {db.close();}
});
