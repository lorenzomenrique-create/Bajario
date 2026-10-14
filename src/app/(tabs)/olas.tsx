import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppInput, EmptyState, ErrorState, LoadingState, Screen } from '../../components/ui';
import { SpotCard } from '../../components/SpotCard';
import { useSpots } from '../../features/spots/useSpots';
export default function Library() {
  const {spots,loading,error,retry}=useSpots();
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('Todas');
  const [recent,setRecent]=useState(false);
  const filtered=spots.filter(s=>s.name.toLocaleLowerCase('es').includes(search.toLocaleLowerCase('es')) &&
    (filter==='Todas' || filter==='Favoritas' && s.isFavorite===1 || filter==='Sin registros' && s.observationCount===0 || filter==='Con registros' && s.observationCount>0))
    .sort((a,b)=>recent ? (b.lastObservedAt ?? b.createdAt).localeCompare(a.lastObservedAt ?? a.createdAt) : a.name.localeCompare(b.name,'es'));
  return <Screen><AppInput label="Buscar una ola" placeholder="Nombre de la rompiente" value={search} onChangeText={setSearch}/>
    <View style={{gap:8,flexDirection:'row',flexWrap:'wrap'}}>{['Todas','Con registros','Sin registros','Favoritas'].map(f=><AppButton key={f} label={f} secondary={filter!==f} onPress={()=>setFilter(f)}/>)}</View>
    <AppButton secondary label={recent?'Orden: actividad reciente':'Orden: alfabético'} onPress={()=>setRecent(!recent)}/>
    {loading ? <LoadingState/> : error ? <ErrorState message={error} retry={retry}/> : filtered.length ? filtered.map(spot=><SpotCard key={spot.id} spot={spot}/>) :
      <EmptyState title={spots.length?'No hay coincidencias':'Todavía no has guardado ninguna ola'} detail={spots.length?'Prueba otro nombre o cambia los filtros.':'Añade un punto en el mapa o introduce sus coordenadas.'}/>}
    <AppButton label="+ Añadir ola" onPress={()=>router.push('/olas/nueva')}/>
  </Screen>;
}
