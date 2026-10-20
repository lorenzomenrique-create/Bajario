import type { MarineForecast } from './contracts';
function record(v:unknown):Record<string,unknown> {
  if(!v || typeof v!=='object' || Array.isArray(v)) throw new Error('Respuesta marina no válida.');
  return v as Record<string,unknown>;
}
export function validatePoint(latitude:number,longitude:number) {
  if(!Number.isFinite(latitude) || Math.abs(latitude)>90 || !Number.isFinite(longitude) || Math.abs(longitude)>180) throw new Error('Punto marino no válido.');
}
export function parseMarine(value:unknown,latitude:number,longitude:number,now=new Date()):MarineForecast {
  validatePoint(latitude,longitude);
  const data=record(value),hourly=record(data.hourly),units=record(data.hourly_units);
  if(typeof data.latitude!=='number' || typeof data.longitude!=='number') throw new Error('Falta la cuadrícula marina.');
  validatePoint(data.latitude,data.longitude);
  if(units.time!=='unixtime' || units.wave_height!=='m' || units.wave_period!=='s' || units.wave_direction!=='°') throw new Error('Unidades no compatibles.');
  const times=hourly.time;
  if(!Array.isArray(times) || !times.length || times.length>48) throw new Error('Sin horas disponibles.');
  for(const key of ['wave_height','wave_period','wave_direction']) {
    if(!Array.isArray(hourly[key]) || hourly[key].length!==times.length) throw new Error('Previsión incompleta.');
  }
  function number(key:string,index:number):number|null {
    const v=(hourly[key] as unknown[])[index];
    if(v===null)return null;
    if(typeof v!=='number' || !Number.isFinite(v) || v<0 || (key==='wave_direction' && v>360))throw new Error('Valores no válidos.');
    return key==='wave_direction'?v%360:v;
  }
  const hours=times.map((time:unknown,index:number)=>{
    if(typeof time!=='number' || !Number.isSafeInteger(time) || time<0 || time>4102444800 || (index>0 && time<=times[index-1]))throw new Error('Horas no válidas.');
    return {validAtUTC:new Date(time*1000).toISOString(),heightM:number('wave_height',index),periodS:number('wave_period',index),directionDeg:number('wave_direction',index)};
  });
  return {provider:'Open-Meteo',model:'best_match',issuedAtUTC:null,retrievedAtUTC:now.toISOString(),requestedLatitude:latitude,requestedLongitude:longitude,gridLatitude:data.latitude,gridLongitude:data.longitude,hours};
}
// Called only after confirmation. cell_selection=sea lets the provider choose a nearby sea grid cell.
export async function fetchMarine(latitude:number,longitude:number,signal:AbortSignal,request:typeof fetch=fetch):Promise<MarineForecast> {
  validatePoint(latitude,longitude);
  const query=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),hourly:'wave_height,wave_period,wave_direction',forecast_hours:'48',timeformat:'unixtime',timezone:'GMT',cell_selection:'sea',length_unit:'metric'});
  const response=await request(`https://marine-api.open-meteo.com/v1/marine?${query}`,{signal});
  if(!response.ok)throw new Error('El proveedor marino no está disponible.');
  const forecast=parseMarine(await response.json(),latitude,longitude);
  if(!forecast.hours.some(hour=>hour.heightM!==null))throw new Error('Sin datos marinos disponibles cerca de esta ola.');
  return forecast;
}

export function marineDistanceKm(latitude:number,longitude:number,gridLatitude:number,gridLongitude:number):number {
  const rad=(n:number)=>n*Math.PI/180;
  const a=Math.sin(rad(gridLatitude-latitude)/2)**2+Math.cos(rad(latitude))*Math.cos(rad(gridLatitude))*Math.sin(rad(gridLongitude-longitude)/2)**2;
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,a))));
}