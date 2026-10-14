import type { BreakProfile, Observation, Spot, SwellComponent } from '../types/domain';
import type { ObservationDatabase, ObservationReader, ObservationWriter } from './observations';
import { createBackup, MAX_BACKUP_ROWS, observationShape, profileShape, spotShape, swellShape, validateBackup, type Backup, type BackupData, type Setting } from '../features/backups/format';

export type ConflictPolicy='keep'|'update';
export interface ImportPreview {token:string;counts:{label:string;added:number;existing:number}[]}
export interface ImportResult {added:number;updated:number;kept:number;theme:Setting['value']|null}
export async function readBackupData(db:ObservationReader):Promise<BackupData> {
  // Sequential reads also work inside Expo's exclusive transaction.
  const spots=await db.getAllAsync<Spot>(`SELECT * FROM spots ORDER BY id LIMIT ${MAX_BACKUP_ROWS+1}`);
  const observations=await db.getAllAsync<Observation>(`SELECT * FROM observations ORDER BY id LIMIT ${MAX_BACKUP_ROWS+1}`);
  const swells=await db.getAllAsync<SwellComponent>(`SELECT * FROM swell_components ORDER BY id LIMIT ${MAX_BACKUP_ROWS+1}`);
  const profiles=await db.getAllAsync<BreakProfile>(`SELECT * FROM break_profiles ORDER BY id LIMIT ${MAX_BACKUP_ROWS+1}`);
  const settings=await db.getAllAsync<Setting>('SELECT key,value FROM settings ORDER BY key');
  if(spots.length+observations.length+swells.length+profiles.length+settings.length>MAX_BACKUP_ROWS)throw new Error('Hay más de 100.000 registros. Esta versión no puede procesar una copia de ese tamaño.');
  return {spots,observations,swells,profiles,settings};
}
export async function exportBackup(db:ObservationDatabase):Promise<Backup> {
  let result:Backup|undefined;
  await db.withExclusiveTransactionAsync(async tx=>{result=createBackup(await readBackupData(tx));});
  return result!;
}
function verifyIdentity(local:BackupData,incoming:Backup) {
  const observationParents=new Map(local.observations.map(o=>[o.id,o.spotId]));
  const profileParents=new Map(local.profiles.map(p=>[p.id,p.spotId]));
  const swellParents=new Map(local.swells.map(s=>[s.id,s.observationId]));
  for(const o of incoming.observations)if(observationParents.has(o.id) && observationParents.get(o.id)!==o.spotId)throw new Error('Un identificador de jornada pertenece a otra ola. No se puede combinar esta copia.');
  for(const p of incoming.profiles)if(profileParents.has(p.id) && profileParents.get(p.id)!==p.spotId)throw new Error('Un identificador de perfil pertenece a otra ola.');
  for(const s of incoming.swells)if(swellParents.has(s.id) && swellParents.get(s.id)!==s.observationId)throw new Error('Un identificador de swell pertenece a otra jornada.');
}
function preview(local:BackupData,incoming:Backup):ImportPreview {
  verifyIdentity(local,incoming);
  return {token:JSON.stringify(local),counts:(['spots','observations','swells','profiles'] as const).map((key,i)=>{
    const ids=new Set(local[key].map(row=>row.id));const existing=incoming[key].filter(row=>ids.has(row.id)).length;
    return {label:['Olas','Jornadas','Swells','Perfiles'][i],added:incoming[key].length-existing,existing};
  })};
}
export async function previewImport(db:ObservationDatabase,value:unknown):Promise<ImportPreview> {
  const incoming=validateBackup(value);let result:ImportPreview|undefined;
  await db.withExclusiveTransactionAsync(async tx=>{result=preview(await readBackupData(tx),incoming);});return result!;
}
async function writeRow(tx:ObservationWriter,table:string,columns:string[],row:object,existing:boolean) {
  const record=row as Record<string,string|number|null>;
  if(existing) {
    const fields=columns.filter(k=>k!=='id');
    await tx.runAsync(`UPDATE ${table} SET ${fields.map(k=>`${k}=?`).join(',')} WHERE id=?`,...fields.map(k=>record[k]),record.id);
  } else await tx.runAsync(`INSERT INTO ${table} (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`,...columns.map(k=>record[k]));
}
export async function restoreBackup(db:ObservationDatabase,value:unknown,policy:ConflictPolicy,expectedToken:string,restoreSettings:boolean):Promise<ImportResult> {
  if(policy!=='keep' && policy!=='update')throw new Error('Elige cómo resolver los registros existentes.');
  const incoming=validateBackup(value);const result:ImportResult={added:0,updated:0,kept:0,theme:null};
  await db.withExclusiveTransactionAsync(async tx=>{
    const local=await readBackupData(tx);
    if(JSON.stringify(local)!==expectedToken)throw new Error('Los datos locales han cambiado. Vuelve a revisar la copia antes de restaurar.');
    verifyIdentity(local,incoming);
    const spots=new Map(local.spots.map(s=>[s.id,s]));const observations=new Map(local.observations.map(o=>[o.id,o]));const profiles=new Set(local.profiles.map(p=>p.id));
    for(const s of incoming.spots) {
      const old=spots.get(s.id);
      if(old && policy==='keep'){result.kept++;continue;}
      await writeRow(tx,'spots',Object.keys(spotShape),{...s,photoUri:old?.photoUri??null},!!old);
      if(old)result.updated++;else result.added++;
    }
    const writtenObservations=new Set<string>();
    for(const o of incoming.observations) {
      const old=observations.get(o.id);
      if(old && policy==='keep'){result.kept++;continue;}
      await writeRow(tx,'observations',Object.keys(observationShape),{...o,photoUri:old?.photoUri??null},!!old);
      writtenObservations.add(o.id);if(old)result.updated++;else result.added++;
      // Components form one observation: replacing that observation replaces its swell set.
      await tx.runAsync('DELETE FROM swell_components WHERE observationId=?',o.id);
    }
    for(const s of incoming.swells)if(writtenObservations.has(s.observationId))await writeRow(tx,'swell_components',Object.keys(swellShape),s,false);
    for(const p of incoming.profiles) {
      const exists=profiles.has(p.id);
      if(exists && policy==='keep'){result.kept++;continue;}
      await writeRow(tx,'break_profiles',Object.keys(profileShape),p,exists);if(exists)result.updated++;else result.added++;
    }
    // An absent theme row is the application's original light default.
    const settings:Setting[]=incoming.settings.length?incoming.settings:[{key:'theme',value:'light'}];
    if(restoreSettings)for(const setting of settings) {
      await tx.runAsync('INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',setting.key,setting.value);
      result.theme=setting.value;
    }
    if((await tx.getAllAsync('PRAGMA foreign_key_check')).length)throw new Error('La restauración no supera la comprobación de integridad.');
  });
  return result;
}
