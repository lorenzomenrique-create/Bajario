export const schemaVersion = 2;
export const migration1 = `
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE spots (
 id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL CHECK(length(trim(name)) > 0),
 latitude REAL NOT NULL CHECK(latitude BETWEEN -90 AND 90), longitude REAL NOT NULL CHECK(longitude BETWEEN -180 AND 180),
 sampleLatitude REAL CHECK(sampleLatitude BETWEEN -90 AND 90), sampleLongitude REAL CHECK(sampleLongitude BETWEEN -180 AND 180),
 description TEXT NOT NULL DEFAULT '', photoUri TEXT,
 isPrivate INTEGER NOT NULL DEFAULT 1 CHECK(isPrivate = 1), isFavorite INTEGER NOT NULL DEFAULT 0 CHECK(isFavorite IN (0,1)),
 createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL,
 CHECK((sampleLatitude IS NULL) = (sampleLongitude IS NULL))
);
CREATE TABLE observations (
 id TEXT PRIMARY KEY NOT NULL, spotId TEXT NOT NULL REFERENCES spots(id) ON DELETE CASCADE,
 observedAtUTC TEXT NOT NULL,
 quality TEXT NOT NULL CHECK(quality IN ('perfecta','buena','moderada','mala','no_funciona')),
 waveHeightM REAL CHECK(waveHeightM >= 0), waveDirectionDeg REAL CHECK(waveDirectionDeg >= 0 AND waveDirectionDeg < 360),
 wavePeriodS REAL CHECK(wavePeriodS > 0), waveEnergyKJ REAL CHECK(waveEnergyKJ >= 0), energyProvider TEXT,
 windSpeedKmh REAL CHECK(windSpeedKmh >= 0), windDirectionDeg REAL CHECK(windDirectionDeg >= 0 AND windDirectionDeg < 360), windGustKmh REAL CHECK(windGustKmh >= 0),
 tidePhase TEXT NOT NULL DEFAULT 'desconocida' CHECK(tidePhase IN ('subiendo','bajando','pleamar','bajamar','desconocida')),
 tideHeightM REAL, tideDatum TEXT,
 sourceType TEXT NOT NULL DEFAULT 'manual' CHECK(sourceType IN ('manual','modelo','instrumento')), sourceProvider TEXT,
 notes TEXT NOT NULL DEFAULT '', photoUri TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL,
 CHECK(tideHeightM IS NULL OR length(trim(tideDatum)) > 0 AND tideDatum IS NOT NULL)
);
CREATE INDEX observation_spot_date ON observations(spotId, observedAtUTC DESC);
CREATE TABLE swell_components (
 id TEXT PRIMARY KEY NOT NULL, observationId TEXT NOT NULL REFERENCES observations(id) ON DELETE CASCADE,
 componentOrder INTEGER NOT NULL CHECK(componentOrder BETWEEN 1 AND 3),
 heightM REAL CHECK(heightM >= 0), directionDeg REAL CHECK(directionDeg >= 0 AND directionDeg < 360),
 periodS REAL CHECK(periodS > 0), energyKJ REAL CHECK(energyKJ >= 0), energyProvider TEXT,
 UNIQUE(observationId, componentOrder)
);
CREATE TABLE break_profiles (
 id TEXT PRIMARY KEY NOT NULL, spotId TEXT NOT NULL REFERENCES spots(id) ON DELETE CASCADE, title TEXT NOT NULL,
 expectedQuality TEXT NOT NULL CHECK(expectedQuality IN ('perfecta','buena','moderada','mala','no_funciona')),
 directionFrom REAL CHECK(directionFrom >= 0 AND directionFrom < 360), directionTo REAL CHECK(directionTo >= 0 AND directionTo < 360),
 minHeightM REAL CHECK(minHeightM >= 0), maxHeightM REAL CHECK(maxHeightM >= minHeightM), maxWindKmh REAL CHECK(maxWindKmh >= 0),
 tidePhase TEXT NOT NULL DEFAULT 'desconocida', notes TEXT NOT NULL DEFAULT ''
);
PRAGMA user_version = 1;
`;
export interface MigrationDatabase {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
// Fast Refresh can update a form while SQLiteProvider still holds an older schema.
// Check before writing without remounting the form or discarding its draft.
export async function ensureCurrentSchema(db: MigrationDatabase) {
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version !== schemaVersion) await migrate(db);
}
export async function migrate(db: MigrationDatabase) {
  await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  const version = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  if (version > schemaVersion) throw new Error('Esta base de datos necesita una versión más reciente de Bajario.');
  if (version < 1) await db.withTransactionAsync(() => db.execAsync(migration1));
  if (version < 2) {
    // SQLite requires a table rebuild to remove the legacy mandatory datum check.
    // Foreign keys are disabled only for this atomic migration, then restored.
    await db.execAsync('PRAGMA foreign_keys = OFF;');
    try {
      await db.withTransactionAsync(async () => {
        const original = migration1.slice(migration1.indexOf('CREATE TABLE observations'), migration1.indexOf('CREATE INDEX observation_spot_date'));
        const replacement = original.replace('CREATE TABLE observations', 'CREATE TABLE observations_v2')
          .replace(",\n CHECK(tideHeightM IS NULL OR length(trim(tideDatum)) > 0 AND tideDatum IS NOT NULL)", '');
        await db.execAsync(`${replacement}
          INSERT INTO observations_v2 SELECT * FROM observations;
          DROP TABLE observations;
          ALTER TABLE observations_v2 RENAME TO observations;
          CREATE INDEX observation_spot_date ON observations(spotId, observedAtUTC DESC);
          ALTER TABLE observations ADD COLUMN waveHeightMaxM REAL CHECK(waveHeightMaxM IS NULL OR (waveHeightM IS NOT NULL AND waveHeightMaxM >= waveHeightM));
          ALTER TABLE observations ADD COLUMN wavePeriodMaxS REAL CHECK(wavePeriodMaxS IS NULL OR (wavePeriodS IS NOT NULL AND wavePeriodMaxS >= wavePeriodS));
          ALTER TABLE observations ADD COLUMN waveEnergyMaxKJ REAL CHECK(waveEnergyMaxKJ IS NULL OR (waveEnergyKJ IS NOT NULL AND waveEnergyMaxKJ >= waveEnergyKJ));
          ALTER TABLE observations ADD COLUMN windSpeedCategory TEXT CHECK(windSpeedCategory IS NULL OR (windSpeedCategory IN ('calma','0-15','15-25','25-35','35-50','50+') AND windSpeedKmh IS NULL));
          ALTER TABLE swell_components ADD COLUMN heightMaxM REAL CHECK(heightMaxM IS NULL OR (heightM IS NOT NULL AND heightMaxM >= heightM));
          ALTER TABLE swell_components ADD COLUMN periodMaxS REAL CHECK(periodMaxS IS NULL OR (periodS IS NOT NULL AND periodMaxS >= periodS));
          ALTER TABLE swell_components ADD COLUMN energyMaxKJ REAL CHECK(energyMaxKJ IS NULL OR (energyKJ IS NOT NULL AND energyMaxKJ >= energyKJ));
          PRAGMA user_version = 2;`);
        if (await db.getFirstAsync('PRAGMA foreign_key_check')) throw new Error('La migración no supera la comprobación de integridad.');
      });
    } finally { await db.execAsync('PRAGMA foreign_keys = ON;'); }
  }
}
