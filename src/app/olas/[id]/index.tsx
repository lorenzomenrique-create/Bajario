import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppCard, AppText, SpotTitle, EmptyState, ErrorState, LoadingState, Screen } from '../../../components/ui';
import { useSpots } from '../../../features/spots/useSpots';
import { deleteSpot } from '../../../data/spots';
import { useRecentObservations } from '../../../features/observations/useObservations';
import { ObservationCard } from '../../../features/observations/components';
import { ProfileSection } from '../../../features/spots/ProfileSection';
import { PhotoImage } from '../../../components/PhotoImage';
import { OsmMap } from '../../../components/map/OsmMap';
import { removePhoto } from '../../../services/photos';
import { ForecastSection } from '../../../features/spots/ForecastSection';
export default function SpotDetail() {
  const {id}=useLocalSearchParams<{id:string}>(); const db=useSQLiteContext();
  const {spots,loading,error,retry}=useSpots(); const spot=spots.find(s=>s.id===id);
  const history=useRecentObservations(id);
  if(loading) return <Screen><LoadingState/></Screen>;
  if(error || !spot) return <Screen><ErrorState message={error || 'Esta ola ya no está disponible.'} retry={error?retry:undefined}/><AppButton label="Volver a mis olas" onPress={()=>router.replace('/olas')}/></Screen>;
  function remove() {
    Alert.alert('¿Eliminar esta ola?',`Se eliminarán la ola y sus ${spot!.observationCount} registros de este dispositivo. Esta acción no se puede deshacer.`,[
      {text:'Cancelar',style:'cancel'},{text:'Eliminar ola y registros',style:'destructive',onPress:()=>{
        deleteSpot(db,id).then(photos=>{photos.forEach(removePhoto);router.replace('/olas');}).catch(()=>Alert.alert('No se pudo eliminar','Vuelve a intentarlo.'));
      }},
    ]);
  }
  return <Screen><SpotTitle detail>{spot.name}</SpotTitle><AppText muted>Privada{spot.isFavorite?' · Favorita':''}</AppText>
    {spot.photoUri && <PhotoImage uri={spot.photoUri} label={`Foto de portada de ${spot.name}`} style={{height:200,width:'100%',borderRadius:12}} resizeMode="cover"/>}
    <AppCard><AppText title>Posición de la rompiente</AppText><OsmMap key={`${spot.id}:${spot.latitude}:${spot.longitude}`} style={{height:180}} initialCenter={{latitude:spot.latitude,longitude:spot.longitude}} initialZoom={14} markers={[{id:spot.id,name:spot.name,latitude:spot.latitude,longitude:spot.longitude}]}/><AppText muted>El fondo del mapa necesita conexión.</AppText>
      {!!spot.description && <AppText>{spot.description}</AppText>}
    </AppCard><AppCard><AppText title>{spot.observationCount} registros</AppText><AppText muted>Una ola admite diferentes jornadas y combinaciones de condiciones.</AppText></AppCard>
    <AppButton label="Registrar condiciones" onPress={()=>router.push({pathname:'/registros/nuevo',params:{spotId:id}})}/>
    <AppText title>Historial reciente</AppText>
    {history.loading?<LoadingState/>:history.error?<ErrorState message={history.error} retry={history.retry}/>:history.items.length?history.items.map(item=><ObservationCard key={item.id} item={item}/>):<EmptyState title="Aún no hay jornadas" detail="Registra cómo funcionó esta ola. También cuentan los días en que no funcionó."/>}
    <AppButton secondary label="Ver historial completo y filtros" onPress={()=>router.push(`/olas/${id}/historial`)}/>
    <ProfileSection spotId={id}/><ForecastSection key={`${id}:${spot.latitude}:${spot.longitude}`} spotId={id} latitude={spot.latitude} longitude={spot.longitude}/>
    <AppButton label="Editar ola" onPress={()=>router.push(`/olas/${id}/editar`)}/><AppButton label="Eliminar ola" destructive onPress={remove}/>
  </Screen>;
}
