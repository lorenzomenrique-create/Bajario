// V2: contracts only. No network calls or synthetic forecasts in the MVP.
export interface ForecastSnapshot {
  spotId: string; provider: string; model: string | null;
  issuedAtUTC: string; validAtUTC: string;
  sampleLatitude: number; sampleLongitude: number;
  variables: Record<string, number | null>; units: Record<string, string>;
}
export interface ForecastProvider {
  fetch(latitude: number, longitude: number): Promise<ForecastSnapshot[]>;
}
