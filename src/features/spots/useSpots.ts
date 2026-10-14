import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { listSpots, type SpotSummary } from '../../data/spots';
export function useSpots() {
  const db = useSQLiteContext();
  const [spots,setSpots] = useState<SpotSummary[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [revision,setRevision] = useState(0);
  useFocusEffect(useCallback(()=>{let active = true; setLoading(true);
    // A retry increments this token to reload even while the screen remains focused.
    void revision;
    listSpots(db).then(rows=>{if(active){setSpots(rows);setError('');}})
      .catch(()=>{if(active)setError('No se han podido leer tus olas. Tus datos no se han borrado.');})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[db,revision]));
  return {spots,loading,error,retry:()=>setRevision(n=>n+1)};
}
