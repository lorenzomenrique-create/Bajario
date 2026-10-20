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
  if(!Array.isArray(times) || !times.length || times.length>192) throw new Error('Sin horas disponibles.');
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
// Called only when the user taps Consultar. cell_selection=sea lets the provider choose a nearby sea grid cell.
export async function fetchMarine(latitude:number,longitude:number,signal:AbortSignal,request:typeof fetch=fetch):Promise<MarineForecast> {
  validatePoint(latitude,longitude);
  const query=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),hourly:'wave_height,wave_period,wave_direction',forecast_days:'8',timeformat:'unixtime',timezone:'GMT',cell_selection:'sea',length_unit:'metric'});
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
export function mergeWind(forecast:MarineForecast,value:unknown):MarineForecast {
  const data=record(value),hourly=record(data.hourly),units=record(data.hourly_units);
  if(units.time!=='unixtime' || units.wind_speed_10m!=='km/h' || units.wind_direction_10m!=='°')throw new Error('Unidades de viento no compatibles.');
  const times=hourly.time,speeds=hourly.wind_speed_10m,directions=hourly.wind_direction_10m;
  if(!Array.isArray(times) || !times.length || times.length>192 || !Array.isArray(speeds) || !Array.isArray(directions) || times.length!==speeds.length || times.length!==directions.length)throw new Error('Viento incompleto.');
  const wind=new Map<string,{windSpeedKmh:number|null;windDirectionDeg:number|null}>();
  times.forEach((time:unknown,i:number)=>{
    if(typeof time!=='number' || !Number.isSafeInteger(time) || time<0 || time>4102444800 || (i>0 && time<=times[i-1]))throw new Error('Horas de viento no válidas.');
    const speed:unknown=speeds[i],direction:unknown=directions[i];
    if(speed!==null && (typeof speed!=='number' || !Number.isFinite(speed) || speed<0))throw new Error('Viento no válido.');
    if(direction!==null && (typeof direction!=='number' || !Number.isFinite(direction) || direction<0 || direction>360))throw new Error('Dirección no válida.');
    wind.set(new Date(time*1000).toISOString(),{windSpeedKmh:speed as number|null,windDirectionDeg:direction===null?null:(direction as number)%360});
  });
  const hours=forecast.hours.map(h=>({...h,...(wind.get(h.validAtUTC)??{windSpeedKmh:null,windDirectionDeg:null})}));
  return {...forecast,hours,windUnavailable:!hours.some(h=>h.windSpeedKmh!==null)};
}
export async function fetchForecast(latitude:number,longitude:number,signal:AbortSignal,request:typeof fetch=fetch):Promise<MarineForecast> {
  validatePoint(latitude,longitude);
  const query=new URLSearchParams({latitude:String(latitude),longitude:String(longitude),hourly:'wind_speed_10m,wind_direction_10m',forecast_days:'8',timeformat:'unixtime',timezone:'GMT',wind_speed_unit:'kmh'});
  const [marine,wind]=await Promise.allSettled([fetchMarine(latitude,longitude,signal,request),request(`https://api.open-meteo.com/v1/forecast?${query}`,{signal}).then(async r=>{if(!r.ok)throw new Error('Viento no disponible.');return r.json() as Promise<unknown>;})]);
  if(signal.aborted)throw new Error('Consulta cancelada.');
  if(marine.status==='rejected')throw marine.reason;
  if(wind.status==='fulfilled'){try{return mergeWind(marine.value,wind.value);}catch{/* Preserve marine forecast with unknown wind. */}}
  return {...marine.value,windUnavailable:true,hours:marine.value.hours.map(h=>({...h,windSpeedKmh:null,windDirectionDeg:null}))};
}