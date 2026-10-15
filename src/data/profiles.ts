import type { BreakProfile, Quality, TidePhase } from '../types/domain';
import type { ObservationReader, ObservationWriter } from './observations';
import { qualities, tides } from '../features/observations/model';
import { direction, magnitude } from '../utils/validation';

export interface ProfileDraft {
  title: string;
  expectedQuality: Quality;
  directionFrom: string;
  directionTo: string;
  minHeightM: string;
  maxHeightM: string;
  maxWindKmh: string;
  tidePhase: TidePhase;
  notes: string;
}

const str = (v: number | null | undefined) => (v == null ? '' : String(v));

export function profileDraft(p?: BreakProfile): ProfileDraft {
  return {
    title: p?.title ?? '',
    expectedQuality: p?.expectedQuality ?? 'buena',
    directionFrom: str(p?.directionFrom),
    directionTo: str(p?.directionTo),
    minHeightM: str(p?.minHeightM),
    maxHeightM: str(p?.maxHeightM),
    maxWindKmh: str(p?.maxWindKmh),
    tidePhase: p?.tidePhase ?? 'desconocida',
    notes: p?.notes ?? '',
  };
}

export function parseProfile(draft: ProfileDraft): Omit<BreakProfile, 'id' | 'spotId'> {
  const title = draft.title.trim();
  if (!title) {
    throw new Error('Escribe un título para el perfil de rompiente.');
  }
  if (!qualities.some((q) => q.value === draft.expectedQuality)) {
    throw new Error('Selecciona la calidad esperada del perfil.');
  }
  if (!tides.some((t) => t.value === draft.tidePhase)) {
    throw new Error('Selecciona una fase de marea válida.');
  }

  const directionFrom = direction(draft.directionFrom);
  const directionTo = direction(draft.directionTo);
  if ((directionFrom === null) !== (directionTo === null)) {
    throw new Error('Indica tanto la dirección inicial como la final, o deja ambas vacías.');
  }

  const minHeightM = magnitude(draft.minHeightM, 'Altura mínima');
  const maxHeightM = magnitude(draft.maxHeightM, 'Altura máxima');
  if (minHeightM !== null && maxHeightM !== null && maxHeightM < minHeightM) {
    throw new Error('La altura máxima no puede ser menor que la altura mínima.');
  }

  const maxWindKmh = magnitude(draft.maxWindKmh, 'Viento máximo');

  return {
    title,
    expectedQuality: draft.expectedQuality,
    directionFrom,
    directionTo,
    minHeightM,
    maxHeightM,
    maxWindKmh,
    tidePhase: draft.tidePhase,
    notes: draft.notes.trim(),
  };
}

export async function listProfiles(db: ObservationReader, spotId: string): Promise<BreakProfile[]> {
  return db.getAllAsync<BreakProfile>(
    'SELECT * FROM break_profiles WHERE spotId = ? ORDER BY title COLLATE NOCASE, id',
    spotId,
  );
}

export async function saveProfile(db: ObservationWriter, profile: BreakProfile, editing = false): Promise<void> {
  const parsed = parseProfile({
    title: profile.title,
    expectedQuality: profile.expectedQuality,
    directionFrom: str(profile.directionFrom),
    directionTo: str(profile.directionTo),
    minHeightM: str(profile.minHeightM),
    maxHeightM: str(profile.maxHeightM),
    maxWindKmh: str(profile.maxWindKmh),
    tidePhase: profile.tidePhase,
    notes: profile.notes,
  });

  if (editing) {
    const res = await db.runAsync(
      `UPDATE break_profiles
       SET title=?, expectedQuality=?, directionFrom=?, directionTo=?, minHeightM=?, maxHeightM=?, maxWindKmh=?, tidePhase=?, notes=?
       WHERE id=? AND spotId=?`,
      parsed.title,
      parsed.expectedQuality,
      parsed.directionFrom,
      parsed.directionTo,
      parsed.minHeightM,
      parsed.maxHeightM,
      parsed.maxWindKmh,
      parsed.tidePhase,
      parsed.notes,
      profile.id,
      profile.spotId,
    );
    if (res.changes !== 1) {
      throw new Error('Este perfil ya no existe.');
    }
    return;
  }

  await db.runAsync(
    `INSERT INTO break_profiles (id, spotId, title, expectedQuality, directionFrom, directionTo, minHeightM, maxHeightM, maxWindKmh, tidePhase, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    profile.id,
    profile.spotId,
    parsed.title,
    parsed.expectedQuality,
    parsed.directionFrom,
    parsed.directionTo,
    parsed.minHeightM,
    parsed.maxHeightM,
    parsed.maxWindKmh,
    parsed.tidePhase,
    parsed.notes,
  );
}

export async function deleteProfile(db: ObservationWriter, id: string): Promise<void> {
  await db.runAsync('DELETE FROM break_profiles WHERE id = ?', id);
}
