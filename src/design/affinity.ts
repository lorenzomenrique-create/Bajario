import { palette } from './tokens';
export function affinityBand(score:number|null|undefined):'red'|'orange'|'yellow'|'lime'|'green'|null {
  if(score==null)return null;
  return score<15?'red':score<35?'orange':score<60?'yellow':score<80?'lime':'green';
}
export const affinityColors={
  light:{red:palette.qualityPastel.no_funciona,orange:palette.qualityPastel.mala,yellow:palette.qualityPastel.moderada,lime:palette.qualityPastel.buena,green:palette.qualityPastel.perfecta},
  dark:{red:'#512D35',orange:'#513B2B',yellow:'#484326',lime:'#2B4738',green:'#21493F'},
};
