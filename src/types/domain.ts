export type Quality = 'perfecta' | 'buena' | 'moderada' | 'mala' | 'no_funciona';
export type TidePhase = 'subiendo' | 'bajando' | 'pleamar' | 'bajamar' | 'desconocida';
export type WindCategory = 'calma' | '0-15' | '15-25' | '25-35' | '35-50' | '50+';
export interface Spot {
  id: string; name: string; latitude: number; longitude: number;
  sampleLatitude: number | null; sampleLongitude: number | null;
  description: string; photoUri: string | null; isPrivate: 1; isFavorite: 0 | 1;
  createdAt: string; updatedAt: string;
}
export interface Observation {
  waveHeightMaxM?: number | null; wavePeriodMaxS?: number | null; waveEnergyMaxKJ?: number | null;
  windSpeedCategory?: WindCategory | null;
  id: string; spotId: string; observedAtUTC: string; quality: Quality;
  waveHeightM: number | null; waveDirectionDeg: number | null; wavePeriodS: number | null;
  waveEnergyKJ: number | null; energyProvider: string | null;
  windSpeedKmh: number | null; windDirectionDeg: number | null; windGustKmh: number | null;
  tidePhase: TidePhase; tideHeightM: number | null; tideDatum: string | null;
  sourceType: 'manual' | 'modelo' | 'instrumento'; sourceProvider: string | null;
  notes: string; photoUri: string | null; createdAt: string; updatedAt: string;
}
export interface SwellComponent {
  heightMaxM?: number | null; periodMaxS?: number | null; energyMaxKJ?: number | null;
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
