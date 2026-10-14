import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { getObservation, listObservations, type ObservationRecord, type ObservationSummary } from '../../data/observations';

export function useRecentObservations(spotId?:string) {
  const db=useSQLiteContext(); const [items,setItems]=useState<ObservationSummary[]>([]);
  const [loading,setLoading]=useState(true); const [error,setError]=useState(''); const [revision,setRevision]=useState(0);
  useFocusEffect(useCallback(()=>{let active=true;setLoading(true);
    void revision;
    listObservations(db,spotId,5).then(rows=>{if(active){setItems(rows);setError('');}}).catch(()=>{if(active)setError('No se pudo leer el historial.');}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[db,spotId,revision]));
  return {items,loading,error,retry:()=>setRevision(n=>n+1)};
}
export function useObservation(id:string) {
  const db=useSQLiteContext(); const [record,setRecord]=useState<ObservationRecord|null>(null);
  const [loading,setLoading]=useState(true);const [error,setError]=useState(''); const [revision,setRevision]=useState(0);
  useFocusEffect(useCallback(()=>{let active=true;setLoading(true);
    void revision;
    getObservation(db,id).then(value=>{if(active){setRecord(value);setError('');}}).catch(()=>{if(active)setError('No se pudo leer el registro.');}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[db,id,revision]));
  return {record,loading,error,retry:()=>setRevision(n=>n+1)};
}
