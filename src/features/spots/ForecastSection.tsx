import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppCard, AppText } from '../../components/ui';
import { useTheme } from '../../design/ThemeProvider';
import { localDate } from '../../utils/dates';
import { directionLabel } from '../observations/model';
import { Choice } from '../observations/components';
import { fetchForecast, marineDistanceKm } from '../../services/forecast/openMeteo';
import { compatibility, references, type Reference } from '../../services/forecast/compatibility';
import { periodHours, type ForecastPeriod } from '../../services/forecast/periods';
import { listProfiles } from '../../data/profiles';
import type { Observation } from '../../types/domain';
import type { MarineForecast, MarineHour } from '../../services/forecast/contracts';
function ForecastHour({hour,refs}:{hour:MarineHour;refs:Reference[]}) {
  const [details,setDetails]=useState(false);const fit=compatibility(hour,refs);const {colors}=useTheme();
  const value=(v:number|null|undefined,unit:string)=>v==null?'—':`${v.toLocaleString('es-ES')} ${unit}`;
  return <View style={{gap:10,paddingVertical:16,borderTopWidth:1,borderColor:colors.border}}>
    <AppText>{localDate(hour.validAtUTC)}</AppText>
    <Text style={{fontFamily:'Sora_700Bold',fontSize:23,color:colors.action}}>{fit.score===null?'Sin referencias suficientes':`${fit.score}/100 · ${fit.score>=75?'Afinidad alta':fit.score>=45?'Afinidad media':'Afinidad baja'}`}</Text>
    <AppText>{value(hour.heightM,'m')} · {value(hour.periodS,'s')} · {directionLabel(hour.directionDeg)}</AppText>
    <AppText muted>Viento {value(hour.windSpeedKmh,'km/h')} · {directionLabel(hour.windDirectionDeg??null)}</AppText>
    {fit.score!==null && <><AppButton secondary label={details?'Ocultar motivos':'¿Por qué esta puntuación?'} onPress={()=>setDetails(v=>!v)}/>
      {details && <><AppText>{fit.reference} · cobertura {fit.coverage}/100</AppText>{fit.details.map(line=><AppText key={line} muted>{line}</AppText>)}</>}</>}
  </View>;
}
export function ForecastSection({spotId,latitude,longitude}:{spotId:string;latitude:number;longitude:number}) {
  const db=useSQLiteContext(),{colors}=useTheme();
  const [forecast,setForecast]=useState<MarineForecast|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[count,setCount]=useState(6);
  const [refs,setRefs]=useState<Reference[]>([]),[period,setPeriod]=useState<ForecastPeriod>('today');
  const active=useRef<AbortController|null>(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;active.current?.abort();};},[]);
  async function consult() {
    if(active.current)return;
    const controller=new AbortController();active.current=controller;setBusy(true);setError('');setForecast(null);
    const timeout=setTimeout(()=>controller.abort(),20000);
    try {
      const [result,observations,profiles]=await Promise.all([fetchForecast(latitude,longitude,controller.signal),db.getAllAsync<Observation>('SELECT * FROM observations WHERE spotId = ? ORDER BY observedAtUTC DESC',spotId),listProfiles(db,spotId)]);
      if(mounted.current && !controller.signal.aborted){setForecast(result);setRefs(references(observations,profiles));setCount(6);}
    } catch(e) {if(mounted.current)setError(e instanceof Error && e.message==='Sin datos marinos disponibles cerca de esta ola.'?e.message:'No se pudo completar la consulta. Comprueba la conexión y vuelve a intentarlo.');}
    finally {clearTimeout(timeout);active.current=null;if(mounted.current)setBusy(false);}
  }
  const hours=forecast?periodHours(forecast.hours,period):[];
  const best=hours.map(hour=>({hour,fit:compatibility(hour,refs)})).filter(item=>item.fit.score!==null).sort((a,b)=>(b.fit.score??0)-(a.fit.score??0))[0];
  return <AppCard><View style={{backgroundColor:colors.soft,borderRadius:14,padding:18,gap:8}}>
    <AppText title>¿Cuándo cae esta ola?</AppText><AppText muted>Oleaje, viento y afinidad con tu diario.</AppText>
    {best && <><Text style={{fontFamily:'Sora_700Bold',fontSize:36,lineHeight:46,color:colors.action}}>{best.fit.score}/100</Text><AppText>Mejor encaje · {localDate(best.hour.validAtUTC)}</AppText></>}
  </View>
    <Choice label="Previsión para" value={period} options={[{value:'today',label:'Hoy'},{value:'tomorrow',label:'Mañana'},{value:'week',label:'Esta semana'}]} onChange={v=>{setPeriod(v);setCount(6);}}/>
    {period==='week' && <AppText muted>Próximos 7 días, desde hoy.</AppText>}
    <AppButton label={forecast?'Actualizar previsión':'Consultar previsión de esta ola'} loading={busy} onPress={()=>{void consult();}}/>
    <AppText muted>Al consultar se envía la ubicación a Open-Meteo.</AppText>
    {!!error && <View accessibilityRole="alert"><AppText>{error}</AppText></View>}
    {forecast && <><AppText muted>Consultado {localDate(forecast.retrievedAtUTC)} · mar a {marineDistanceKm(latitude,longitude,forecast.gridLatitude,forecast.gridLongitude).toLocaleString('es-ES',{maximumFractionDigits:1})} km</AppText>
      <AppText muted>Afinidad orientativa, no probabilidad. Marea y fondo no evaluados.</AppText>
      {forecast.windUnavailable && <AppText>Viento no disponible; puntuación limitada.</AppText>}
      {!best && <AppText>Añade una jornada favorable o un perfil con altura y dirección para estimar cuándo puede funcionar.</AppText>}
      {!hours.length && <AppText>No hay horas disponibles en este periodo.</AppText>}
      {hours.slice(0,count).map(hour=><ForecastHour key={`${forecast.retrievedAtUTC}:${hour.validAtUTC}`} hour={hour} refs={refs}/>)}
      {count<hours.length && <AppButton secondary label="Ver más horas" onPress={()=>setCount(n=>n+12)}/>}</>}
    <AppText muted>Datos: Open-Meteo · CC BY 4.0</AppText>
  </AppCard>;
}
