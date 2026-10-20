import type { Observation, SwellComponent } from '../types/domain';
type Value=string|number|null;
export interface ObservationReader {
  getAllAsync<T>(sql:string,...params:Value[]):Promise<T[]>;
  getFirstAsync<T>(sql:string,...params:Value[]):Promise<T|null>;
}
export interface ObservationWriter extends ObservationReader {
  runAsync(sql:string,...params:Value[]):Promise<{changes:number}>;
}
export interface ObservationDatabase extends ObservationWriter {
  withExclusiveTransactionAsync(task:(tx:ObservationWriter)=>Promise<void>):Promise<void>;
}
export interface ObservationSummary extends Observation {spotName:string}
export interface ObservationRecord {observation:Observation;swells:SwellComponent[]}
export interface HistoryFilter {quality?:string;tidePhase?:string;fromUTC?:string;untilUTC?:string;minHeight?:number;minPeriod?:number}
export async function queryHistory(db:ObservationReader,spotId:string,filter:HistoryFilter,limit=30,offset=0) {
  const clauses=['o.spotId=?'];const params:Value[]=[spotId];
  const add=(sql:string,value:Value|undefined)=>{if(value!==undefined){clauses.push(sql);params.push(value);}};
  add('o.quality=?',filter.quality);add('o.tidePhase=?',filter.tidePhase);add('o.observedAtUTC>=?',filter.fromUTC);add('o.observedAtUTC<?',filter.untilUTC);
  add('o.waveHeightM>=?',filter.minHeight);add('o.wavePeriodS>=?',filter.minPeriod);
  return db.getAllAsync<ObservationSummary>(`SELECT o.*,s.name AS spotName FROM observations o JOIN spots s ON s.id=o.spotId WHERE ${clauses.join(' AND ')} ORDER BY o.observedAtUTC DESC,o.id DESC LIMIT ? OFFSET ?`,...params,limit,offset);
}
const columns=['waveHeightMaxM','wavePeriodMaxS','waveEnergyMaxKJ','windSpeedCategory','id','spotId','observedAtUTC','quality','waveHeightM','waveDirectionDeg','wavePeriodS','waveEnergyKJ','energyProvider','windSpeedKmh','windDirectionDeg','windGustKmh','tidePhase','tideHeightM','tideDatum','sourceType','sourceProvider','notes','photoUri','createdAt','updatedAt'] as const;
export async function listObservations(db:ObservationReader,spotId?:string,limit=100,offset=0) {
  return db.getAllAsync<ObservationSummary>(`SELECT o.*,s.name AS spotName FROM observations o JOIN spots s ON s.id=o.spotId
    ${spotId?'WHERE o.spotId=?':''} ORDER BY o.observedAtUTC DESC,o.id DESC LIMIT ? OFFSET ?`,...(spotId?[spotId]:[]),limit,offset);
}
export async function getObservation(db:ObservationReader,id:string):Promise<ObservationRecord|null> {
  const observation=await db.getFirstAsync<Observation>('SELECT * FROM observations WHERE id=?',id);
  if(!observation)return null;
  const swells=await db.getAllAsync<SwellComponent>('SELECT * FROM swell_components WHERE observationId=? ORDER BY componentOrder',id);
  return {observation,swells};
}
export async function saveObservation(db:ObservationDatabase,o:Observation,swells:SwellComponent[],editing:boolean) {
  await db.withExclusiveTransactionAsync(async tx=>{
    if(editing) {
      const fields=columns.filter(k=>!['id','spotId','createdAt'].includes(k));
      const result=await tx.runAsync(`UPDATE observations SET ${fields.map(k=>`${k}=?`).join(',')} WHERE id=? AND spotId=?`,...fields.map(k=>o[k]??null),o.id,o.spotId);
      if(result.changes!==1)throw new Error('El registro ya no existe. Vuelve al historial.');
    } else await tx.runAsync(`INSERT INTO observations (${columns.join(',')}) VALUES (${columns.map(()=>'?').join(',')})`,...columns.map(k=>o[k]??null));
    await tx.runAsync('DELETE FROM swell_components WHERE observationId=?',o.id);
    for(const s of swells) {
      if(s.observationId!==o.id)throw new Error('El swell no pertenece al registro.');
      await tx.runAsync('INSERT INTO swell_components (id,observationId,componentOrder,heightM,directionDeg,periodS,energyKJ,energyProvider,heightMaxM,periodMaxS,energyMaxKJ) VALUES (?,?,?,?,?,?,?,?,?,?,?)',s.id,o.id,s.componentOrder,s.heightM,s.directionDeg,s.periodS,s.energyKJ,s.energyProvider,s.heightMaxM??null,s.periodMaxS??null,s.energyMaxKJ??null);
    }
  });
}
export async function deleteObservation(db:ObservationWriter,id:string) {
  await db.runAsync('DELETE FROM observations WHERE id=?',id);
}
