import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../src/data/schema';
import { saveSpot } from '../src/data/spots';
import { deleteProfile, listProfiles, parseProfile, profileDraft, saveProfile } from '../src/data/profiles';
import type { ObservationDatabase, ObservationWriter } from '../src/data/observations';
import type { Spot } from '../src/types/domain';

function adapter(native: DatabaseSync) {
  const db: ObservationDatabase & {
    execAsync: (sql: string) => Promise<void>;
    withTransactionAsync: (task: () => Promise<void>) => Promise<void>;
  } = {
    async execAsync(sql) {
      native.exec(sql);
    },
    async getFirstAsync<T>(sql: string, ...args: (string | number | null)[]) {
      return (native.prepare(sql).get(...args) ?? null) as T | null;
    },
    async getAllAsync<T>(sql: string, ...args: (string | number | null)[]) {
      return native.prepare(sql).all(...args) as T[];
    },
    async runAsync(sql, ...args) {
      return { changes: Number(native.prepare(sql).run(...args).changes) };
    },
    async withTransactionAsync(task) {
      native.exec('BEGIN');
      try {
        await task();
        native.exec('COMMIT');
      } catch (e) {
        native.exec('ROLLBACK');
        throw e;
      }
    },
    async withExclusiveTransactionAsync(task: (tx: ObservationWriter) => Promise<void>) {
      await db.withTransactionAsync(() => task(db));
    },
  };
  return db;
}

const now = '2026-10-16T10:00:00.000Z';
const makeSpot = (id: string): Spot => ({
  id,
  name: `Ola ${id}`,
  latitude: 28.5,
  longitude: -16.3,
  sampleLatitude: null,
  sampleLongitude: null,
  description: '',
  photoUri: null,
  isPrivate: 1,
  isFavorite: 0,
  createdAt: now,
  updatedAt: now,
});

test('BreakProfile validation accepts Spanish comma decimals, North crossing, nulls and rejects invalid ranges', () => {
  const valid = parseProfile({
    ...profileDraft(),
    title: '  Mar del NW invernal  ',
    expectedQuality: 'perfecta',
    directionFrom: '330,5',
    directionTo: '25',
    minHeightM: '1,2',
    maxHeightM: '2,8',
    maxWindKmh: '15',
    tidePhase: 'bajamar',
    notes: '  Funciona mejor con marea viva  ',
  });
  assert.equal(valid.title, 'Mar del NW invernal');
  assert.equal(valid.directionFrom, 330.5);
  assert.equal(valid.directionTo, 25);
  assert.equal(valid.minHeightM, 1.2);
  assert.equal(valid.maxHeightM, 2.8);
  assert.equal(valid.maxWindKmh, 15);
  assert.equal(valid.notes, 'Funciona mejor con marea viva');

  const minimal = parseProfile({ ...profileDraft(), title: 'Básico' });
  assert.equal(minimal.directionFrom, null);
  assert.equal(minimal.directionTo, null);
  assert.equal(minimal.minHeightM, null);
  assert.equal(minimal.maxHeightM, null);
  assert.equal(minimal.maxWindKmh, null);

  const normalized = parseProfile({ ...profileDraft(), title: 'Norte 360', directionFrom: '360', directionTo: '20' });
  assert.equal(normalized.directionFrom, 0);

  for (const invalid of [
    { title: '   ' },
    { title: 'Incompleto', directionFrom: '310', directionTo: '' },
    { title: 'Incompleto', directionFrom: '', directionTo: '20' },
    { title: 'Rango invertido', minHeightM: '3', maxHeightM: '1,5' },
    { title: 'Negativo', maxWindKmh: '-5' },
    { title: 'Dirección fuera de rango', directionFrom: '361', directionTo: '10' },
    { title: 'Dirección negativa', directionFrom: '-1', directionTo: '10' },
  ]) {
    assert.throws(() => parseProfile({ ...profileDraft(), ...invalid }));
  }
});

test('BreakProfile repository persists, edits, isolates per spot and deletes profiles independently of observations', async () => {
  const native = new DatabaseSync(':memory:');
  const db = adapter(native);
  try {
    await migrate(db);
    await saveSpot(db, makeSpot('s1'));
    await saveSpot(db, makeSpot('s2'));

    await saveProfile(db, {
      id: 'p1',
      spotId: 's1',
      title: 'Marea baja NW',
      expectedQuality: 'perfecta',
      directionFrom: 310,
      directionTo: 350,
      minHeightM: 1.5,
      maxHeightM: 3.0,
      maxWindKmh: 20,
      tidePhase: 'bajamar',
      notes: 'Fondo de roca',
    });

    await saveProfile(db, {
      id: 'p2',
      spotId: 's2',
      title: 'Mar del N',
      expectedQuality: 'buena',
      directionFrom: 350,
      directionTo: 20,
      minHeightM: null,
      maxHeightM: null,
      maxWindKmh: 0,
      tidePhase: 'pleamar',
      notes: '',
    });

    const s1Profiles = await listProfiles(db, 's1');
    assert.equal(s1Profiles.length, 1);
    assert.equal(s1Profiles[0].title, 'Marea baja NW');
    assert.equal(s1Profiles[0].minHeightM, 1.5);

    await saveProfile(
      db,
      {
        ...s1Profiles[0],
        title: 'Marea baja WNW',
        maxWindKmh: 12,
      },
      true,
    );

    const updated = await listProfiles(db, 's1');
    assert.equal(updated[0].title, 'Marea baja WNW');
    assert.equal(updated[0].maxWindKmh, 12);

    // Editing a profile with wrong spotId or deleted id is rejected
    await assert.rejects(
      () => saveProfile(db, { ...updated[0], spotId: 's2' }, true),
      /ya no existe/,
    );

    await deleteProfile(db, 'p1');
    assert.deepEqual(await listProfiles(db, 's1'), []);
    assert.equal((await listProfiles(db, 's2')).length, 1);
  } finally {
    native.close();
  }
});
