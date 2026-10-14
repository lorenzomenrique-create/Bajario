export type Quality = 'perfecta' | 'buena' | 'moderada' | 'mala' | 'no_funciona';
export type TidePhase = 'subiendo' | 'bajando' | 'pleamar' | 'bajamar' | 'desconocida';
export interface Spot {
  id: string; name: string; latitude: number; longitude: number;
  sampleLatitude: number | null; sampleLongitude: number | null;
  description: string; photoUri: string | null; isPrivate: 1; isFavorite: 0 | 1;
  createdAt: string; updatedAt: string;
}
export interface Observation {
  id: string; spotId: string; observedAtUTC: string; quality: Quality;
  waveHeightM: number | null; waveDirectionDeg: number | null; wavePeriodS: number | null;
  waveEnergyKJ: number | null; energyProvider: string | null;
  windSpeedKmh: number | null; windDirectionDeg: number | null; windGustKmh: number | null;
  tidePhase: TidePhase; tideHeightM: number | null; tideDatum: string | null;
  sourceType: 'manual' | 'modelo' | 'instrumento'; sourceProvider: string | null;
  notes: string; photoUri: string | null; createdAt: string; updatedAt: string;
}
export interface SwellComponent {
  id: string; observationId: string; componentOrder: 1 | 2 | 3;
  heightM: number | null; directionDeg: number | null; periodS: number | null;
  energyKJ: number | null; energyProvider: string | null;
}
export interface BreakProfile {
  id: string; spotId: string; title: string; expectedQuality: Quality;
  directionFrom: number | null; directionTo: number | null;
  minHeightM: number | null; maxHeightM: number | null; maxWindKmh: number | null;
  tidePhase: TidePhase; notes: string;
}
