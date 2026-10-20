import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppCard, AppText, SpotTitle } from '../../components/ui';
import { AffinityPanel } from '../../components/AffinityPanel';
import { useTheme } from '../../design/ThemeProvider';
import { Choice } from '../observations/components';
import type { Observation, Spot } from '../../types/domain';
import { listProfiles } from '../../data/profiles';
import { references } from '../../services/forecast/compatibility';
import { fetchForecast } from '../../services/forecast/openMeteo';
import { rankForecasts, collectForecasts, type ForecastEntry } from '../../services/forecast/ranking';
import type { ForecastPeriod } from '../../services/forecast/periods';
import { localDate } from '../../utils/dates';
export function ForecastRanking({spots}:{spots:Spot[]}) {
  const db=useSQLiteContext(),{colors}=useTheme();
  const [entries,setEntries]=useState<ForecastEntry[]>([]),[period,setPeriod]=useState<ForecastPeriod>('today');
  const [busy,setBusy]=useState(false),[queriedAt,setQueriedAt]=useState<string|null>(null),[message,setMessage]=useState('');
  const active=useRef<AbortController|null>(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;active.current?.abort();};},[]);
  async function consult(){
    if(active.current)return;
    const controller=new AbortController();active.current=controller;setBusy(true);setEntries([]);setMessage('');setQueriedAt(new Date().toISOString());
    try {await collectForecasts(spots,async (spot):Promise<ForecastEntry>=>{
      const request=new AbortController(),abort=()=>request.abort();controller.signal.addEventListener('abort',abort);
      const timeout=setTimeout(abort,20000);
      try {
        const [observations,profiles]=await Promise.all([db.getAllAsync<Observation>('SELECT * FROM observations WHERE spotId = ?',spot.id),listProfiles(db,spot.id)]);
        const refs=references(observations,profiles);
        if(!refs.some(r=>r.quality>=0.6 && r.height && r.direction))return {spot,refs,forecast:null,error:'Faltan registros o perfiles con altura y dirección.'};
        if(controller.signal.aborted)throw new Error('Cancelado');
        return {spot,refs,forecast:await fetchForecast(spot.latitude,spot.longitude,request.signal)};
      } catch {return {spot,refs:[],forecast:null,error:'No se pudo consultar. Vuelve a actualizar.'};}
      finally {clearTimeout(timeout);controller.signal.removeEventListener('abort',abort);}
    },controller.signal,result=>{if(mounted.current)setEntries(items=>[...items,result]);});}
    finally {active.current=null;if(mounted.current){setBusy(false);if(controller.signal.aborted)setMessage('Consulta detenida. Se conservan los resultados recibidos.');}}
  }
  const ranked=rankForecasts(entries,period);
  return <AppCard><AppText title>¿Qué olas pueden caer?</AppText>
    <Choice label="Comparar para" value={period} options={[{value:'today',label:'Hoy'},{value:'tomorrow',label:'Mañana'},{value:'week',label:'Esta semana'}]} onChange={setPeriod}/>
    {period==='week' && <AppText muted>Próximos siete días desde hoy.</AppText>}
    <AppButton label={busy?`Consultando ${entries.length}/${spots.length} olas…`:'Comparar mis olas'} loading={busy} disabled={!spots.length} onPress={()=>{void consult();}}/>
    {busy && <AppButton secondary label="Detener consulta" onPress={()=>active.current?.abort()}/>}
    <AppText muted>Envía las ubicaciones consultadas a Open-Meteo. Afinidad orientativa, no probabilidad.</AppText>
    {queriedAt && <AppText muted>Consulta: {localDate(queriedAt)}</AppText>}
    {!!message && <AppText>{message}</AppText>}
    {ranked.map(item=><AffinityPanel key={item.spot.id} score={item.score}>
      <SpotTitle>{item.spot.name}</SpotTitle>
      <Text style={{fontFamily:'Sora_700Bold',fontSize:28,color:colors.text}}>{item.score===null?'Sin puntuación':`${item.score}/100`}</Text>
      {item.bestAt && <AppText>Mejor hora: {localDate(item.bestAt)}</AppText>}
      {item.error && <AppText>{item.error}</AppText>}
      {!item.error && item.score===null && <AppText>Sin horas o datos suficientes para este periodo.</AppText>}
      {item.forecast?.windUnavailable && <AppText muted>Sin viento disponible; afinidad limitada.</AppText>}
      <AppButton secondary label="Ver ola" onPress={()=>router.push(`/olas/${item.spot.id}`)}/>
    </AffinityPanel>)}
    {!!entries.length && <AppText muted>Ordenadas por su mejor afinidad en el periodo. Datos: Open-Meteo · CC BY 4.0</AppText>}
  </AppCard>;
}
