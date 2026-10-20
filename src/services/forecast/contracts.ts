export interface MarineHour {
  windSpeedKmh?: number | null; windDirectionDeg?: number | null; validAtUTC: string; heightM: number | null; periodS: number | null; directionDeg: number | null;
}
export interface MarineForecast {
  provider: 'Open-Meteo'; model: 'best_match'; issuedAtUTC: null; retrievedAtUTC: string;
  requestedLatitude: number; requestedLongitude: number; gridLatitude: number; gridLongitude: number;
  windUnavailable?: boolean; hours: MarineHour[];
}
