import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppInput, AppText, EmptyState, ErrorState, LoadingState, Screen } from '../../../components/ui';
import { Choice, ObservationCard, Section } from '../../../features/observations/components';
import { qualities, tides } from '../../../features/observations/model';
import { queryHistory, type HistoryFilter, type ObservationSummary } from '../../../data/observations';
import { canaryCandidates } from '../../../utils/dates';
import { magnitude } from '../../../utils/validation';
export default function History() {
  const {id}=useLocalSearchParams<{id:string}>();const db=useSQLiteContext();
  const [quality,setQuality]=useState('');const [tide,setTide]=useState('');const [from,setFrom]=useState('');const [until,setUntil]=useState('');
  const [height,setHeight]=useState('');const [period,setPeriod]=useState('');
  const [filter,setFilter]=useState<HistoryFilter>({});const [limit,setLimit]=useState(30);const [revision,setRevision]=useState(0);
  const [rows,setRows]=useState<ObservationSummary[]>([]);const [more,setMore]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [filterError,setFilterError]=useState('');
  useFocusEffect(useCallback(()=>{let active=true;setLoading(true);setError('');
    void revision;
    queryHistory(db,id,filter,limit+1).then(items=>{if(active){setRows(items.slice(0,limit));setMore(items.length>limit);}}).catch(()=>{if(active)setError('No se pudo cargar el historial.');}).finally(()=>{if(active)setLoading(false);});return ()=>{active=false;};
  },[db,id,filter,limit,revision]));
  function apply() {
    try {
      const fromUTC=from?canaryCandidates(from,'00:00')[0]:undefined;
      let untilUTC:string|undefined;
      if(until) {
        const lastMinute=canaryCandidates(until,'23:59').at(-1)!;
        untilUTC=new Date(Date.parse(lastMinute)+60000).toISOString();
      }
      if(from && until && from>until)throw new Error('La fecha inicial no puede ser posterior a la final.');
      setFilter({quality:quality || undefined,tidePhase:tide || undefined,fromUTC,untilUTC,minHeight:magnitude(height,'Altura mínima')??undefined,minPeriod:magnitude(period,'Periodo mínimo',true)??undefined});setLimit(30);setFilterError('');
    } catch(e){setFilterError(e instanceof Error?e.message:'Revisa los filtros.');}
  }
  return <Screen><AppText title>Historial de jornadas</AppText><AppText muted>Más recientes primero · Hora de Canarias</AppText>
    <AppButton label="Registrar condiciones" onPress={()=>router.push({pathname:'/registros/nuevo',params:{spotId:id}})}/>
    <Section title="Filtrar registros"><Choice label="Calidad" value={quality} options={[{value:'',label:'Todas'},...qualities]} onChange={setQuality}/>
      <Choice label="Marea" value={tide} options={[{value:'',label:'Todas'},...tides]} onChange={setTide}/>
      <AppInput label="Desde (AAAA-MM-DD)" value={from} onChangeText={setFrom}/><AppInput label="Hasta inclusive (AAAA-MM-DD)" value={until} onChangeText={setUntil}/>
      <AppInput label="Altura mínima de oleaje (m)" value={height} onChangeText={setHeight} keyboardType="numbers-and-punctuation"/>
      <AppInput label="Periodo mínimo (s)" value={period} onChangeText={setPeriod} keyboardType="numbers-and-punctuation"/>
      {filterError && <ErrorState message={filterError}/>}<AppButton label="Aplicar filtros" onPress={apply}/>
      <AppButton secondary label="Limpiar filtros" onPress={()=>{setQuality('');setTide('');setFrom('');setUntil('');setHeight('');setPeriod('');setFilter({});setLimit(30);setFilterError('');}}/>
    </Section>
    {loading?<LoadingState/>:error?<ErrorState message={error} retry={()=>setRevision(n=>n+1)}/>:<>
      {rows.length===0?<EmptyState title="Sin registros" detail="Todavía no hay jornadas o ninguna coincide con los filtros."/>:rows.map(item=><ObservationCard key={item.id} item={item}/>)}
      {more && <AppButton secondary label="Cargar más registros" onPress={()=>setLimit(n=>n+30)}/>}
    </>}
  </Screen>;
}
