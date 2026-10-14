import type { SQLiteDatabase } from 'expo-sqlite';
import type { Spot } from '../types/domain';
import { removePhoto } from '../services/photos';
export interface SpotSummary extends Spot { observationCount: number; lastObservedAt: string | null }
export async function listSpots(db: SQLiteDatabase): Promise<SpotSummary[]> {
  return db.getAllAsync<SpotSummary>(`SELECT s.*, COUNT(o.id) AS observationCount, MAX(o.observedAtUTC) AS lastObservedAt
    FROM spots s LEFT JOIN observations o ON s.id=o.spotId GROUP BY s.id ORDER BY s.name COLLATE NOCASE`);
}
export async function saveSpot(db: SQLiteDatabase, spot: Spot) {
  await db.runAsync(`INSERT INTO spots (id,name,latitude,longitude,sampleLatitude,sampleLongitude,description,photoUri,isPrivate,isFavorite,createdAt,updatedAt)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET
    name=excluded.name,latitude=excluded.latitude,longitude=excluded.longitude,sampleLatitude=excluded.sampleLatitude,
    sampleLongitude=excluded.sampleLongitude,description=excluded.description,isFavorite=excluded.isFavorite,updatedAt=excluded.updatedAt`,
  spot.id, spot.name.trim(), spot.latitude, spot.longitude, spot.sampleLatitude, spot.sampleLongitude,
  spot.description, spot.photoUri, spot.isPrivate, spot.isFavorite, spot.createdAt, spot.updatedAt);
}
export async function deleteSpot(db: SQLiteDatabase, id: string) {
  const photos=await db.getAllAsync<{photoUri:string|null}>('SELECT photoUri FROM observations WHERE spotId=?',id);
  await db.runAsync('DELETE FROM spots WHERE id=?', id);
  photos.forEach(p=>removePhoto(p.photoUri));
}
