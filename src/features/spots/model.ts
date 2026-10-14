import type { SpotSummary } from '../../data/spots';
import { coordinate } from '../../utils/validation';

export interface SpotDraft {name:string;lat:string;lon:string;sampleLat:string;sampleLon:string;description:string;favorite:boolean}
export function parseSpot(draft:SpotDraft) {
  const name=draft.name.trim();
  if(!name)throw new Error('Nombre: escribe cómo se llama esta ola.');
  if(name.length>120)throw new Error('Nombre: utiliza como máximo 120 caracteres.');
  const point={latitude:coordinate(draft.lat,'latitude'),longitude:coordinate(draft.lon,'longitude')};
  const sample=draft.sampleLat.trim() || draft.sampleLon.trim()
    ? {sampleLatitude:coordinate(draft.sampleLat,'latitude'),sampleLongitude:coordinate(draft.sampleLon,'longitude')}
    : {sampleLatitude:null,sampleLongitude:null};
  return {name,...point,...sample,description:draft.description,isPrivate:1 as const,isFavorite:draft.favorite?1 as const:0 as const};
}
export const spotFilters=['Todas','Con registros','Sin registros','Favoritas'] as const;
export type SpotFilter=typeof spotFilters[number];
const searchText=(text:string)=>text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
export function filterSpots(spots:SpotSummary[],search:string,filter:SpotFilter,recent:boolean) {
  const query=searchText(search);
  return spots.filter(s=>searchText(s.name).includes(query) &&
    (filter==='Todas' || filter==='Favoritas' && s.isFavorite===1 || filter==='Sin registros' && s.observationCount===0 || filter==='Con registros' && s.observationCount>0))
    .sort((a,b)=>(recent?(b.lastObservedAt??b.createdAt).localeCompare(a.lastObservedAt??a.createdAt):a.name.localeCompare(b.name,'es')) || a.id.localeCompare(b.id));
}
