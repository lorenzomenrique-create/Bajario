import type { Observation, Quality, SwellComponent, TidePhase } from '../../types/domain';
import { decimal, direction, magnitude } from '../../utils/validation';

export const qualities: {value: Quality; label: string}[] = [
  {value:'perfecta',label:'Perfecta'}, {value:'buena',label:'Buena'}, {value:'moderada',label:'Moderada'},
  {value:'mala',label:'Mala'}, {value:'no_funciona',label:'No funciona'},
];
export const tides: {value:TidePhase;label:string}[] = ['desconocida','subiendo','bajando','pleamar','bajamar'].map(value=>({value:value as TidePhase,label:value==='desconocida'?'Sin dato':value[0].toUpperCase()+value.slice(1)}));
export const sources: {value:Observation['sourceType'];label:string}[] = [
  {value:'manual',label:'Observación manual'}, {value:'instrumento',label:'Instrumento'}, {value:'modelo',label:'Modelo (anotado manualmente)'},
];
export const waveFields = [
  {key:'heightM',label:'Altura (m)'}, {key:'periodS',label:'Periodo (s)'},
  {key:'directionDeg',label:'Dirección de procedencia (°)'}, {key:'energyKJ',label:'Energía (kJ)'},
] as const;
export interface SwellDraft {id:string; heightM:string; periodS:string; directionDeg:string; energyKJ:string; energyProvider:string}
export const emptySwell = (id:string):SwellDraft => ({id,heightM:'',periodS:'',directionDeg:'',energyKJ:'',energyProvider:''});
const str = (v:number|null|undefined) => v==null?'':String(v);
export function swellDraft(s:SwellComponent):SwellDraft {
  return {id:s.id,heightM:str(s.heightM),periodS:str(s.periodS),directionDeg:str(s.directionDeg),energyKJ:str(s.energyKJ),energyProvider:s.energyProvider??''};
}
export interface ObservationDraft {
  quality:Quality|''; wave:SwellDraft; windSpeedKmh:string; windDirectionDeg:string; windGustKmh:string;
  tidePhase:TidePhase; tideHeightM:string; tideDatum:string; sourceType:Observation['sourceType']; sourceProvider:string; notes:string;
}
export function observationDraft(o?:Observation):ObservationDraft {
  return {quality:o?.quality??'',wave:{id:'main',heightM:str(o?.waveHeightM),periodS:str(o?.wavePeriodS),directionDeg:str(o?.waveDirectionDeg),energyKJ:str(o?.waveEnergyKJ),energyProvider:o?.energyProvider??''},
    windSpeedKmh:str(o?.windSpeedKmh),windDirectionDeg:str(o?.windDirectionDeg),windGustKmh:str(o?.windGustKmh),
    tidePhase:o?.tidePhase??'desconocida',tideHeightM:str(o?.tideHeightM),tideDatum:o?.tideDatum??'',sourceType:o?.sourceType??'manual',sourceProvider:o?.sourceProvider??'',notes:o?.notes??''};
}
const nullableText = (s:string) => s.trim() || null;
export function parseSwell(s:SwellDraft) {
  const energyKJ=magnitude(s.energyKJ,'Energía');
  const energyProvider=nullableText(s.energyProvider);
  if(energyKJ!==null && !energyProvider)throw new Error('Energía: indica el proveedor original.');
  return {heightM:magnitude(s.heightM,'Altura'),periodS:magnitude(s.periodS,'Periodo',true),directionDeg:direction(s.directionDeg),energyKJ,energyProvider};
}
export function parseObservation(d:ObservationDraft) {
  if(!qualities.some(q=>q.value===d.quality))throw new Error('Selecciona la calidad observada.');
  const wave=parseSwell(d.wave); const tideHeightM=decimal(d.tideHeightM,'Altura de marea');
  const tideDatum=nullableText(d.tideDatum);
  if(tideHeightM!==null && !tideDatum)throw new Error('Altura de marea: indica su referencia vertical (datum).');
  if(d.sourceType!=='manual' && !d.sourceProvider.trim())throw new Error('Indica el instrumento o proveedor del modelo.');
  return {quality:d.quality as Quality,waveHeightM:wave.heightM,wavePeriodS:wave.periodS,waveDirectionDeg:wave.directionDeg,waveEnergyKJ:wave.energyKJ,energyProvider:wave.energyProvider,
    windSpeedKmh:magnitude(d.windSpeedKmh,'Viento'),windDirectionDeg:direction(d.windDirectionDeg),windGustKmh:magnitude(d.windGustKmh,'Rachas'),
    tidePhase:d.tidePhase,tideHeightM,tideDatum,sourceType:d.sourceType,sourceProvider:nullableText(d.sourceProvider),notes:d.notes.trim()};
}
