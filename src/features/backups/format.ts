import type { BreakProfile, Observation, Spot, SwellComponent } from '../../types/domain';

export const MAX_BACKUP_BYTES=20*1024*1024;
export const MAX_BACKUP_ROWS=100000;
export function utf8Size(text:string) {
  let size=0;for(const character of text){const code=character.codePointAt(0)!;size+=code<=0x7f?1:code<=0x7ff?2:code<=0xffff?3:4;}return size;
}
export interface Setting {key:'theme';value:'light'|'dark'|'system'}
export interface BackupData {spots:Spot[];observations:Observation[];swells:SwellComponent[];profiles:BreakProfile[];settings:Setting[]}
export interface Backup extends BackupData {
  format:'bajario';formatVersion:1;schemaVersion:1;exportedAtUTC:string;
  photos:{included:false;omittedCount:number};
}
type Row=Record<string,unknown>;
type Check=(value:unknown)=>boolean;
const string=(max:number):Check=>v=>typeof v==='string' && v.length<=max;
const nonempty=(max:number):Check=>v=>string(max)(v) && (v as string).trim().length>0;
const nullable=(check:Check):Check=>v=>v===null || check(v);
const number=(min=-Infinity,max=Infinity):Check=>v=>typeof v==='number' && Number.isFinite(v) && v>=min && v<=max;
const oneOf=(values:readonly unknown[]):Check=>v=>values.includes(v);
const id:Check=v=>typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const utc:Check=v=>{
  if(typeof v!=='string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v))return false;
  const n=Date.parse(v);return Number.isFinite(n) && new Date(n).toISOString()===v;
};
const angle=nullable((v)=>number(0,360)(v) && v!==360);
const positive=nullable((v)=>number(0)(v) && v!==0);
const magnitude=nullable(number(0));
const quality=oneOf(['perfecta','buena','moderada','mala','no_funciona']);
const tide=oneOf(['desconocida','subiendo','bajando','pleamar','bajamar']);
const provider=nullable(string(2000));
export const spotShape={id,name:nonempty(120),latitude:number(-90,90),longitude:number(-180,180),sampleLatitude:nullable(number(-90,90)),sampleLongitude:nullable(number(-180,180)),description:string(100000),photoUri:oneOf([null]),isPrivate:oneOf([1]),isFavorite:oneOf([0,1]),createdAt:utc,updatedAt:utc};
export const observationShape={id,spotId:id,observedAtUTC:utc,quality,waveHeightM:magnitude,waveDirectionDeg:angle,wavePeriodS:positive,waveEnergyKJ:magnitude,energyProvider:provider,windSpeedKmh:magnitude,windDirectionDeg:angle,windGustKmh:magnitude,tidePhase:tide,tideHeightM:nullable(number()),tideDatum:provider,sourceType:oneOf(['manual','modelo','instrumento']),sourceProvider:provider,notes:string(100000),photoUri:oneOf([null]),createdAt:utc,updatedAt:utc};
export const swellShape={id,observationId:id,componentOrder:oneOf([1,2,3]),heightM:magnitude,directionDeg:angle,periodS:positive,energyKJ:magnitude,energyProvider:provider};
export const profileShape={id,spotId:id,title:nonempty(2000),expectedQuality:quality,directionFrom:angle,directionTo:angle,minHeightM:magnitude,maxHeightM:magnitude,maxWindKmh:magnitude,tidePhase:tide,notes:string(100000)};
function object(v:unknown):v is Row {return v!==null && typeof v==='object' && !Array.isArray(v);}
function checkRow(v:unknown,shape:Record<string,Check>,label:string):asserts v is Row {
  if(!object(v) || Object.keys(v).length!==Object.keys(shape).length || Object.keys(v).some(k=>!Object.hasOwn(shape,k)))throw new Error(`${label}: estructura no válida.`);
  for(const [key,check] of Object.entries(shape))if(!check(v[key]))throw new Error(`${label}: campo ${key} no válido.`);
}
function array<T>(value:unknown,shape:Record<string,Check>,label:string):T[] {
  if(!Array.isArray(value) || value.length>MAX_BACKUP_ROWS)throw new Error(`${label}: lista no válida o demasiado grande.`);
  const ids=new Set<string>();
  value.forEach((row,index)=>{
    checkRow(row,shape,`${label} ${index+1}`);
    const key=String(row.id??row.key);
    if(ids.has(key))throw new Error(`${label}: identificador duplicado.`);
    ids.add(key);
  });
  return value as T[];
}
export function validateBackup(value:unknown):Backup {
  if(!object(value) || value.format!=='bajario')throw new Error('No es una copia JSON de Bajario. GeoJSON no sirve para restaurar el diario.');
  if(value.formatVersion!==1 || value.schemaVersion!==1)throw new Error('Versión de copia incompatible. No se ha modificado ningún dato.');
  const keys=['format','formatVersion','schemaVersion','exportedAtUTC','photos','spots','observations','swells','profiles','settings'];
  if(Object.keys(value).length!==keys.length || Object.keys(value).some(k=>!keys.includes(k)) || !utc(value.exportedAtUTC))throw new Error('Cabecera de copia no válida.');
  checkRow(value.photos,{included:oneOf([false]),omittedCount:v=>number(0,MAX_BACKUP_ROWS)(v) && Number.isInteger(v)},'Fotografías');
  const spots=array<Spot>(value.spots,spotShape,'Olas');
  const observations=array<Observation>(value.observations,observationShape,'Jornadas');
  const swells=array<SwellComponent>(value.swells,swellShape,'Swells');
  const profiles=array<BreakProfile>(value.profiles,profileShape,'Perfiles');
  const settings=array<Setting>(value.settings,{key:oneOf(['theme']),value:oneOf(['light','dark','system'])},'Preferencias');
  if(spots.length+observations.length+swells.length+profiles.length+settings.length>MAX_BACKUP_ROWS)throw new Error('La copia supera el límite de 100.000 registros.');
  const spotIds=new Set(spots.map(s=>s.id));const observationIds=new Set(observations.map(o=>o.id));const orders=new Set<string>();
  for(const s of spots)if((s.sampleLatitude===null)!==(s.sampleLongitude===null))throw new Error('Punto marino incompleto.');
  for(const o of observations) {
    if(!spotIds.has(o.spotId))throw new Error('Jornada sin su ola en la copia.');
    if(o.tideHeightM!==null && !o.tideDatum?.trim())throw new Error('Altura de marea sin datum.');
  }
  for(const s of swells) {
    if(!observationIds.has(s.observationId))throw new Error('Swell sin su jornada en la copia.');
    const key=`${s.observationId}:${s.componentOrder}`;
    if(orders.has(key))throw new Error('Orden de swell duplicado en una jornada.');orders.add(key);
  }
  for(const p of profiles) {
    if(!spotIds.has(p.spotId))throw new Error('Perfil sin su ola en la copia.');
    if(p.minHeightM!==null && p.maxHeightM!==null && p.minHeightM>p.maxHeightM)throw new Error('Rango de altura de perfil invertido.');
  }
  if((value.photos.omittedCount as number)>spots.length+observations.length)throw new Error('Recuento de fotos no válido.');
  // Return only validated fields; never derive SQL columns from imported keys.
  return {format:'bajario',formatVersion:1,schemaVersion:1,exportedAtUTC:value.exportedAtUTC as string,photos:{included:false,omittedCount:value.photos.omittedCount as number},spots,observations,swells,profiles,settings};
}
export function parseBackup(text:string):Backup {
  if(text.length>MAX_BACKUP_BYTES || utf8Size(text)>MAX_BACKUP_BYTES)throw new Error('La copia supera el límite de 20 MB.');
  let value:unknown;try {value=JSON.parse(text.replace(/^\uFEFF/,''));}catch {throw new Error('El archivo no contiene JSON válido o está incompleto.');}
  return validateBackup(value);
}
export function createBackup(data:BackupData,exportedAtUTC=new Date().toISOString()):Backup {
  return validateBackup({format:'bajario',formatVersion:1,schemaVersion:1,exportedAtUTC,
    photos:{included:false,omittedCount:data.spots.filter(s=>s.photoUri!==null).length+data.observations.filter(o=>o.photoUri!==null).length},
    ...data,spots:data.spots.map(s=>({...s,photoUri:null})),observations:data.observations.map(o=>({...o,photoUri:null}))});
}
export function toGeoJSON(backup:Backup) {
  return {type:'FeatureCollection' as const,features:backup.spots.map(s=>({type:'Feature' as const,id:s.id,
    geometry:{type:'Point' as const,coordinates:[s.longitude,s.latitude]},
    properties:{name:s.name,description:s.description,isPrivate:true,isFavorite:s.isFavorite===1,sampleLatitude:s.sampleLatitude,sampleLongitude:s.sampleLongitude,createdAt:s.createdAt,updatedAt:s.updatedAt},
  }))};
}
