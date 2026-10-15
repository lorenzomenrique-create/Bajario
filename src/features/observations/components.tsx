import { useState, type PropsWithChildren } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppCard, AppInput, AppText } from '../../components/ui';
import { useTheme } from '../../design/ThemeProvider';
import { palette } from '../../design/tokens';
import type { Quality } from '../../types/domain';
import type { ObservationSummary } from '../../data/observations';
import { localDate } from '../../utils/dates';
import { qualities, waveFields, type SwellDraft } from './model';

export function Choice<T extends string>({label,value,options,onChange}:{label:string;value:T;options:readonly {value:T;label:string}[];onChange:(v:T)=>void}) {
  const {colors}=useTheme();
  return <View style={{gap:8}}><AppText>{label}</AppText><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{options.map(o=><Pressable key={o.value} accessibilityRole="radio" accessibilityLabel={o.label} accessibilityState={{checked:value===o.value}}
    onPress={()=>onChange(o.value)} style={{minHeight:48,padding:12,borderRadius:12,borderWidth:2,borderColor:value===o.value?colors.action:colors.border,backgroundColor:value===o.value?colors.soft:colors.surface}}><AppText>{value===o.value?'● ':''}{o.label}</AppText></Pressable>)}</View></View>;
}
export function Section({title,initiallyOpen=false,children}:PropsWithChildren<{title:string;initiallyOpen?:boolean}>) {
  const [open,setOpen]=useState(initiallyOpen);
  return <AppCard><AppButton secondary label={`${open?'−':'+'} ${title}`} onPress={()=>setOpen(!open)}/>{open && children}</AppCard>;
}
export function QualityBadge({quality}:{quality:Quality}) {
  return <View style={{flexDirection:'row',gap:8,alignItems:'center'}}><View style={{width:12,height:12,borderRadius:6,backgroundColor:palette.quality[quality]}}/><AppText>{qualities.find(q=>q.value===quality)?.label}</AppText></View>;
}
export const unit=(n:number|null,u:string)=>n===null?'Sin dato':`${n.toLocaleString('es-ES')} ${u}`;
export function ObservationCard({item,showSpot=false}:{item:ObservationSummary;showSpot?:boolean}) {
  return <AppCard>{showSpot && <AppText title>{item.spotName}</AppText>}<AppText>{localDate(item.observedAtUTC)}</AppText><QualityBadge quality={item.quality}/>
    <AppText muted>Oleaje: {unit(item.waveHeightM,'m')} · {unit(item.wavePeriodS,'s')} · {unit(item.waveDirectionDeg,'°')}</AppText>
    <AppText muted>Viento: {unit(item.windSpeedKmh,'km/h')} · Marea: {item.tidePhase==='desconocida'?'Sin dato':item.tidePhase}{item.photoUri?' · Foto adjunta':''}</AppText>
    {!!item.notes && <AppText muted>{item.notes.length>120?`${item.notes.slice(0,120)}…`:item.notes}</AppText>}
    <AppButton secondary label="Ver registro" onPress={()=>router.push(`/registros/${item.id}`)}/></AppCard>;
}
export function WaveFields({value,onChange}:{value:SwellDraft;onChange:(v:SwellDraft)=>void}) {
  return <View style={{gap:16}}>{waveFields.map(f=><AppInput key={f.key} label={f.label} value={value[f.key]} onChangeText={text=>onChange({...value,[f.key]:text})} keyboardType="numbers-and-punctuation"/>)}
    <AppInput label="Proveedor original de la energía" value={value.energyProvider} onChangeText={text=>onChange({...value,energyProvider:text})} maxLength={200} help="Obligatorio si anotas energía. Conserva las unidades y el proveedor original."/></View>;
}
