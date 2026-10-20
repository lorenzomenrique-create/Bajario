import type { BreakProfile, Observation, WindCategory } from '../../types/domain';
import type { MarineHour } from './contracts';
import { angularDistance, inDirectionRange } from '../../utils/validation';
export interface Reference {
  label:string; quality:number; direction:[number,number]|null; height:[number|null,number|null]|null;
  period:[number|null,number|null]|null; wind:[number|null,number|null]|null; windDirection:number|null;
}
const quality={perfecta:1,buena:0.9,moderada:0.6,mala:0.25,no_funciona:0};
const windRanges:Record<WindCategory,[number|null,number|null]>={calma:[0,0],'0-15':[0,15],'15-25':[15,25],'25-35':[25,35],'35-50':[35,50],'50+':[50,null]};
export function references(observations:Observation[],profiles:BreakProfile[]):Reference[] {
  return [...observations.map(o=>({label:`Registro ${o.observedAtUTC.slice(0,10)}`,quality:quality[o.quality],direction:o.waveDirectionDeg===null?null:[o.waveDirectionDeg,o.waveDirectionDeg] as [number,number],height:o.waveHeightM===null?null:[o.waveHeightM,o.waveHeightMaxM??o.waveHeightM] as [number,number],period:o.wavePeriodS===null?null:[o.wavePeriodS,o.wavePeriodMaxS??o.wavePeriodS] as [number,number],wind:o.windSpeedCategory?windRanges[o.windSpeedCategory]:o.windSpeedKmh===null?null:[o.windSpeedKmh,o.windSpeedKmh] as [number,number],windDirection:o.windDirectionDeg})),
    ...profiles.map(p=>({label:`Perfil: ${p.title}`,quality:quality[p.expectedQuality],direction:p.directionFrom===null || p.directionTo===null?null:[p.directionFrom,p.directionTo] as [number,number],height:p.minHeightM===null && p.maxHeightM===null?null:[p.minHeightM,p.maxHeightM] as [number|null,number|null],period:null,wind:p.maxWindKmh===null?null:[0,p.maxWindKmh] as [number,number],windDirection:null}))];
}
export function directionFit(value:number,from:number,to:number):number {
  const distance=inDirectionRange(value,from,to)?0:Math.min(angularDistance(value,from),angularDistance(value,to));
  return Math.max(0,Math.cos(distance*Math.PI/180))**2;
}
export function rangeFit(value:number,range:[number|null,number|null],scale:number):number {
  const [min,max]=range;
  const distance=Math.max(min===null?0:min-value,max===null?0:value-max,0);
  return Math.exp(-Math.LN2*(distance/scale)**2);
}
export interface Fit {score:number|null;coverage:number;reference:string;details:string[];count:number}
export function compatibility(hour:MarineHour,refs:Reference[]):Fit {
  const candidates=refs.map(ref=>{
    const factors=[
      {label:'Dirección',weight:0.4,value:hour.directionDeg===null || !ref.direction?null:directionFit(hour.directionDeg,...ref.direction)},
      {label:'Altura',weight:0.25,value:hour.heightM===null || !ref.height?null:rangeFit(hour.heightM,ref.height,Math.max(0.5,((ref.height[0]??ref.height[1]??1))*0.5))},
      {label:'Periodo',weight:0.15,value:hour.periodS===null || !ref.period?null:rangeFit(hour.periodS,ref.period,2)},
      {label:'Velocidad del viento',weight:0.15,value:hour.windSpeedKmh==null || !ref.wind?null:windFit(hour.windSpeedKmh,ref.wind)},
      {label:'Dirección del viento',weight:0.05,value:hour.windDirectionDeg==null || ref.windDirection===null || hour.windSpeedKmh==null || hour.windSpeedKmh<1?null:directionFit(hour.windDirectionDeg,ref.windDirection,ref.windDirection)},
    ];
    const coverage=factors.reduce((n,f)=>n+(f.value===null?0:f.weight),0);
    // Require swell direction and height; unknowns cannot create a high match.
    const usable=factors[0].value!==null && factors[1].value!==null;
    const sum=factors.reduce((n,f)=>n+(f.value??0)*f.weight,0);
    const similarity=usable?sum*(0.15+0.85*(factors[0].value??0)):0;
    return {ref,coverage,usable,similarity,details:factors.map(f=>`${f.label}: ${f.value===null?'sin referencia/dato':`${Math.round(f.value*100)}/100`}`)};
  });
  const positive=candidates.filter(c=>c.usable && c.ref.quality>=0.6).sort((a,b)=>b.similarity*b.ref.quality-a.similarity*a.ref.quality)[0];
  if(!positive)return {score:null,coverage:0,reference:'',details:[],count:refs.length};
  const negative=candidates.filter(c=>c.usable && c.ref.quality<0.6).reduce((n,c)=>Math.max(n,c.similarity*(1-c.ref.quality)),0);
  const score=Math.round(100*positive.similarity*positive.ref.quality*(1-0.7*negative));
  return {score,coverage:Math.round(positive.coverage*100),reference:positive.ref.label,details:[...positive.details,...(negative>0.2?['Hay condiciones parecidas en registros o perfiles desfavorables.']:[])],count:refs.length};
}

// Tolerance relative to the recorded range, including a calm (0) reference.
export function windFit(value:number,range:[number|null,number|null]):number {
  const distance=Math.max(range[0]===null?0:range[0]-value,range[1]===null?0:value-range[1],0);
  const knots=[[0,1],[10,1],[15,0.8],[20,0.55],[25,0.25],[35,0.05],[50,0]];
  for(let i=1;i<knots.length;i++) {
    const [x,y]=knots[i], [previousX,previousY]=knots[i-1];
    if(distance<=x)return previousY+(y-previousY)*(distance-previousX)/(x-previousX);
  }
  return 0;
}