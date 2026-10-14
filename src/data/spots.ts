import type { Spot } from '../types/domain';
import type { ObservationDatabase, ObservationReader, ObservationWriter } from './observations';
export interface SpotSummary extends Spot { observationCount: number; lastObservedAt: string | null }
export async function listSpots(db: ObservationReader): Promise<SpotSummary[]> {
  return db.getAllAsync<SpotSummary>(`SELECT s.*, COUNT(o.id) AS observationCount, MAX(o.observedAtUTC) AS lastObservedAt
    FROM spots s LEFT JOIN observations o ON s.id=o.spotId GROUP BY s.id ORDER BY s.name COLLATE NOCASE`);
}
export async function saveSpot(db: ObservationWriter, spot: Spot, editing=false) {
  if(editing) {
    const result=await db.runAsync(`UPDATE spots SET name=?,latitude=?,longitude=?,sampleLatitude=?,sampleLongitude=?,description=?,photoUri=?,isFavorite=?,updatedAt=? WHERE id=?`,
      spot.name.trim(),spot.latitude,spot.longitude,spot.sampleLatitude,spot.sampleLongitude,spot.description,spot.photoUri,spot.isFavorite,spot.updatedAt,spot.id);
    if(result.changes!==1)throw new Error('Esta ola ya no existe. Vuelve a Mis olas.');
    return;
  }
  await db.runAsync(`INSERT INTO spots (id,name,latitude,longitude,sampleLatitude,sampleLongitude,description,photoUri,isPrivate,isFavorite,createdAt,updatedAt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
  spot.id, spot.name.trim(), spot.latitude, spot.longitude, spot.sampleLatitude, spot.sampleLongitude,
  spot.description, spot.photoUri, spot.isPrivate, spot.isFavorite, spot.createdAt, spot.updatedAt);
}
export async function deleteSpot(db: ObservationDatabase, id: string):Promise<string[]> {
  let photos:string[]=[];
  await db.withExclusiveTransactionAsync(async tx=>{
    const rows=await tx.getAllAsync<{photoUri:string|null}>('SELECT photoUri FROM observations WHERE spotId=? UNION ALL SELECT photoUri FROM spots WHERE id=?',id,id);
    await tx.runAsync('DELETE FROM spots WHERE id=?',id);
    photos=rows.flatMap(p=>p.photoUri?[p.photoUri]:[]);
  });
  // Files are removed by the caller only after the database commits successfully.
  return photos;
}
