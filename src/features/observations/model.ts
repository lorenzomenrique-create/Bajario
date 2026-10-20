import type { Observation, Quality, SwellComponent, TidePhase, WindCategory } from '../../types/domain';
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
  {key:'energyKJ',label:'Energía (kJ)'},
] as const;
export interface SwellDraft {id:string; heightM:string; heightMaxM?:string; periodS:string; periodMaxS?:string; energyMaxKJ?:string; directionDeg:string; energyKJ:string; energyProvider:string}
export const emptySwell = (id:string):SwellDraft => ({id,heightM:'',periodS:'',directionDeg:'',energyKJ:'',energyProvider:''});
const str = (v:number|null|undefined) => v==null?'':String(v);
export function swellDraft(s:SwellComponent):SwellDraft {
  return {id:s.id,heightM:str(s.heightM),heightMaxM:str(s.heightMaxM),periodS:str(s.periodS),periodMaxS:str(s.periodMaxS),energyMaxKJ:str(s.energyMaxKJ),directionDeg:str(s.directionDeg),energyKJ:str(s.energyKJ),energyProvider:s.energyProvider??''};
}
export interface ObservationDraft {
  quality:Quality|''; wave:SwellDraft; windSpeedCategory?:WindCategory|''; windSpeedKmh:string; windDirectionDeg:string; windGustKmh:string;
  tidePhase:TidePhase; tideHeightM:string; tideDatum:string; sourceType:Observation['sourceType']; sourceProvider:string; notes:string;
}
export function observationDraft(o?:Observation):ObservationDraft {
  return {quality:o?.quality??'',wave:{id:'main',heightM:str(o?.waveHeightM),heightMaxM:str(o?.waveHeightMaxM),periodS:str(o?.wavePeriodS),periodMaxS:str(o?.wavePeriodMaxS),energyMaxKJ:str(o?.waveEnergyMaxKJ),directionDeg:str(o?.waveDirectionDeg),energyKJ:str(o?.waveEnergyKJ),energyProvider:o?.energyProvider??''},
    windSpeedCategory:o?.windSpeedCategory??'',windSpeedKmh:str(o?.windSpeedKmh),windDirectionDeg:str(o?.windDirectionDeg),windGustKmh:str(o?.windGustKmh),
    tidePhase:o?.tidePhase??'desconocida',tideHeightM:str(o?.tideHeightM),tideDatum:o?.tideDatum??'',sourceType:o?.sourceType??'manual',sourceProvider:o?.sourceProvider??'',notes:o?.notes??''};
}
const nullableText = (s:string) => s.trim() || null;
export function parseSwell(s:SwellDraft) {
  const energyKJ=magnitude(s.energyKJ,'Energía');
  const energyProvider=nullableText(s.energyProvider);
  const heightM=magnitude(s.heightM,'Altura'),periodS=magnitude(s.periodS,'Periodo',true);
  return {heightM,periodS,heightMaxM:rangeMaximum(heightM,s.heightMaxM,'Altura'),periodMaxS:rangeMaximum(periodS,s.periodMaxS,'Periodo',true),energyMaxKJ:rangeMaximum(energyKJ,s.energyMaxKJ,'Energía'),directionDeg:direction(s.directionDeg),energyKJ,energyProvider};
}
export function parseObservation(d:ObservationDraft) {
  if(!qualities.some(q=>q.value===d.quality))throw new Error('Selecciona la calidad observada.');
  const wave=parseSwell(d.wave); const tideHeightM=decimal(d.tideHeightM,'Altura de marea');
  const tideDatum=nullableText(d.tideDatum);
  if(d.windSpeedCategory && !windCategories.some(c=>c.value===d.windSpeedCategory))throw new Error('Selecciona una categoría de viento válida.');
  if(d.sourceType!=='manual' && !d.sourceProvider.trim())throw new Error('Indica el instrumento o proveedor del modelo.');
  return {quality:d.quality as Quality,waveHeightMaxM:wave.heightMaxM,wavePeriodMaxS:wave.periodMaxS,waveEnergyMaxKJ:wave.energyMaxKJ,waveHeightM:wave.heightM,wavePeriodS:wave.periodS,waveDirectionDeg:wave.directionDeg,waveEnergyKJ:wave.energyKJ,energyProvider:wave.energyProvider,
    windSpeedCategory:d.windSpeedCategory || null,windSpeedKmh:d.windSpeedCategory?null:magnitude(d.windSpeedKmh,'Viento'),windDirectionDeg:direction(d.windDirectionDeg),windGustKmh:magnitude(d.windGustKmh,'Rachas'),
    tidePhase:d.tidePhase,tideHeightM,tideDatum,sourceType:d.sourceType,sourceProvider:nullableText(d.sourceProvider),notes:d.notes.trim()};
}

export function rangeMaximum(min:number|null,text:string|undefined,label:string,positive=false) {
  const max=magnitude(text??'',`${label} máxima`,positive);
  if(max!==null && min===null)throw new Error(`${label}: indica el mínimo o deja ambos campos vacíos.`);
  if(max!==null && min!==null && max<min)throw new Error(`${label}: el máximo no puede ser menor que el mínimo.`);
  return max;
}
export const compass = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'] as const;
export const directionOptions = [{value:'',label:'Sin dato'},...compass.map((label,i)=>({value:String(i*22.5),label}))];
export function directionLabel(value:number|null) {
  if(value===null)return 'Sin dato';
  return `${compass[Math.round(value/22.5)%16]} (${value.toLocaleString('es-ES')}°)`;
}
export const windCategories: {value:WindCategory;label:string}[] = [
  {value:'calma',label:'0 · Calma'},{value:'0-15',label:'0–15 km/h'},
  {value:'15-25',label:'15–25 km/h'},{value:'25-35',label:'25–35 km/h'},
  {value:'35-50',label:'35–50 km/h'},{value:'50+',label:'Más de 50 km/h'},
];
export function windLabel(speed:number|null,category?:WindCategory|null) {
  return category ? windCategories.find(c=>c.value===category)?.label : speed===null?'Sin dato':`${speed.toLocaleString('es-ES')} km/h`;
}
