export const localDate = (utc: string) => new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Atlantic/Canary', dateStyle: 'medium', timeStyle: 'short',
}).format(new Date(utc));

export function canaryFields(utc:string) {
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Atlantic/Canary',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(utc));
  const part=(type:string)=>parts.find(p=>p.type===type)!.value;
  return {date:`${part('year')}-${part('month')}-${part('day')}`,time:`${part('hour')}:${part('minute')}`};
}
// Canary offsets in the supported 2000–2100 interval are UTC and UTC+1.
// Round-trip both candidates: spring gaps are invalid; autumn repetitions need a choice.
export function canaryCandidates(date:string,time:string):string[] {
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Fecha: usa AAAA-MM-DD (2000–2099) y hora HH:MM.');
  const base=Date.parse(`${date}T${time}:00.000Z`);
  if(!Number.isFinite(base))throw new Error('La fecha no es válida.');
  const candidates=[base-3600000,base].map(n=>new Date(n).toISOString()).filter(utc=>{
    const local=canaryFields(utc);return local.date===date && local.time===time;
  });
  if(!candidates.length)throw new Error('Fecha u hora inexistente. Revisa el calendario o el cambio de horario de Canarias.');
  return candidates;
}
