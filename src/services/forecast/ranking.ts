import type { Spot } from '../../types/domain';
import type { MarineForecast } from './contracts';
import { compatibility, type Reference } from './compatibility';
import { periodHours, type ForecastPeriod } from './periods';
export interface ForecastEntry {spot:Spot;forecast:MarineForecast|null;refs:Reference[];error?:string}
export function rankForecasts(entries:ForecastEntry[],period:ForecastPeriod,now=new Date()) {
  return entries.map(entry=>{
    const best=entry.forecast?periodHours(entry.forecast.hours,period,now).map(hour=>({hour,fit:compatibility(hour,entry.refs)})).filter(item=>item.fit.score!==null).sort((a,b)=>b.fit.score!-a.fit.score!)[0]:undefined;
    return {...entry,score:best?.fit.score??null,bestAt:best?.hour.validAtUTC??null};
  }).sort((a,b)=>(b.score??-1)-(a.score??-1)||a.spot.name.localeCompare(b.spot.name)||a.spot.id.localeCompare(b.spot.id));
}
export async function collectForecasts<T,R>(items:T[],load:(item:T)=>Promise<R>,signal:AbortSignal,onResult:(result:R)=>void):Promise<void> {
  let index=0;
  async function worker(){while(!signal.aborted){const current=index++;if(current>=items.length)return;const result=await load(items[current]);if(!signal.aborted)onResult(result);}}
  await Promise.all([worker(),worker()]);
}
