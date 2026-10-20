import { useState, type PropsWithChildren } from 'react';
import { Pressable, View, Text } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppCard, AppInput, AppText, SpotTitle } from '../../components/ui';
import { useTheme } from '../../design/ThemeProvider';
import { palette } from '../../design/tokens';
import type { Quality } from '../../types/domain';
import type { ObservationSummary } from '../../data/observations';
import { localDate } from '../../utils/dates';
import { qualities, waveFields, directionOptions, directionLabel, windLabel, type SwellDraft } from './model';

export function Choice<T extends string>({label,value,options,onChange}:{label:string;value:T;options:readonly {value:T;label:string;color?:string}[];onChange:(v:T)=>void}) {
  const {colors}=useTheme();
  return <View style={{gap:8}}><AppText>{label}</AppText><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{options.map(o=><Pressable key={o.value} accessibilityRole="radio" accessibilityLabel={o.label} accessibilityState={{checked:value===o.value}}
    onPress={()=>onChange(o.value)} style={{minHeight:48,padding:12,borderRadius:12,borderWidth:2,borderColor:value===o.value?colors.action:colors.border,backgroundColor:o.color??(value===o.value?colors.soft:colors.surface)}}><Text style={{color:o.color?palette.qualityControlText:colors.text,fontFamily:value===o.value?'Manrope_600SemiBold':'Manrope_400Regular',fontSize:16,lineHeight:24}}>{value===o.value?'✓ ':''}{o.label}</Text></Pressable>)}</View></View>;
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
  return <AppCard>{showSpot && <SpotTitle>{item.spotName}</SpotTitle>}<AppText>{localDate(item.observedAtUTC)}</AppText><QualityBadge quality={item.quality}/>
    <AppText muted>Oleaje: {rangeUnit(item.waveHeightM,item.waveHeightMaxM,'m')} · {rangeUnit(item.wavePeriodS,item.wavePeriodMaxS,'s')} · {directionLabel(item.waveDirectionDeg)}</AppText>
    <AppText muted>Viento: {windLabel(item.windSpeedKmh,item.windSpeedCategory)} · Marea: {item.tidePhase==='desconocida'?'Sin dato':item.tidePhase}{item.photoUri?' · Foto adjunta':''}</AppText>
    {!!item.notes && <AppText muted>{item.notes.length>120?`${item.notes.slice(0,120)}…`:item.notes}</AppText>}
    <AppButton secondary label="Ver registro" onPress={()=>router.push(`/registros/${item.id}`)}/></AppCard>;
}
export function DirectionChoice({value,onChange}:{value:string;onChange:(v:string)=>void}) {
  const options=directionOptions.some(o=>o.value===value)?directionOptions:[...directionOptions,{value,label:`${value}° (guardado)`}];
  return <Choice label="Dirección de procedencia" value={value} options={options} onChange={onChange}/>;
}
export const rangeUnit=(min:number|null,max:number|null|undefined,u:string)=>max==null?unit(min,u):`${min?.toLocaleString('es-ES')}–${max.toLocaleString('es-ES')} ${u}`;
export function WaveFields({value,onChange}:{value:SwellDraft;onChange:(v:SwellDraft)=>void}) {
  const maxima={heightM:'heightMaxM',periodS:'periodMaxS',energyKJ:'energyMaxKJ'} as const;
  return <View style={{gap:16}}><AppText muted>Introduce un valor o un rango. Para un valor exacto, deja el máximo vacío.</AppText>
    {waveFields.map(f=><View key={f.key} style={{gap:8}}>
      <AppText>{f.label}</AppText>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <View style={{flex:1,minWidth:0}}><AppInput hideLabel label={`${f.label}: valor o mínimo`} placeholder="Mínimo" value={value[f.key]} onChangeText={text=>onChange({...value,[f.key]:text})} keyboardType="numbers-and-punctuation"/></View>
        <AppText muted>entre</AppText>
        <View style={{flex:1,minWidth:0}}><AppInput hideLabel label={`${f.label}: máximo opcional`} placeholder="Máximo" value={value[maxima[f.key]]??''} onChangeText={text=>onChange({...value,[maxima[f.key]]:text})} keyboardType="numbers-and-punctuation"/></View>
      </View>
    </View>)}
    <DirectionChoice value={value.directionDeg} onChange={text=>onChange({...value,directionDeg:text})}/>
  </View>;
}
