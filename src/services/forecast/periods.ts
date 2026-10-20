import type { MarineHour } from './contracts';
import { canaryFields } from '../../utils/dates';
export type ForecastPeriod='today'|'tomorrow'|'week';
export function periodHours(hours:MarineHour[],period:ForecastPeriod,now=new Date()):MarineHour[] {
  const today=canaryFields(now.toISOString()).date;
  const day=(offset:number)=>new Date(Date.parse(`${today}T12:00:00Z`)+offset*86400000).toISOString().slice(0,10);
  const start=period==='tomorrow'?day(1):today,end=day(period==='week'?7:period==='tomorrow'?2:1);
  return hours.filter(h=>{const date=canaryFields(h.validAtUTC).date;return date>=start && date<end && Date.parse(h.validAtUTC)>=Math.floor(now.getTime()/3600000)*3600000;});
}
