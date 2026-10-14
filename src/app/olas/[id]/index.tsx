import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppCard, AppText, EmptyState, ErrorState, LoadingState, Screen } from '../../../components/ui';
import { useSpots } from '../../../features/spots/useSpots';
import { deleteSpot } from '../../../data/spots';
export default function SpotDetail() {
  const {id}=useLocalSearchParams<{id:string}>(); const db=useSQLiteContext();
  const {spots,loading,error,retry}=useSpots(); const spot=spots.find(s=>s.id===id);
  if(loading) return <Screen><LoadingState/></Screen>;
  if(error || !spot) return <Screen><ErrorState message={error || 'Esta ola ya no está disponible.'} retry={error?retry:undefined}/><AppButton label="Volver a mis olas" onPress={()=>router.replace('/olas')}/></Screen>;
  function remove() {
    Alert.alert('¿Eliminar esta ola?',`Se eliminarán la ola y sus ${spot!.observationCount} registros de este dispositivo. Esta acción no se puede deshacer.`,[
      {text:'Cancelar',style:'cancel'},{text:'Eliminar ola y registros',style:'destructive',onPress:()=>{
        deleteSpot(db,id).then(()=>router.replace('/olas')).catch(()=>Alert.alert('No se pudo eliminar','Vuelve a intentarlo.'));
      }},
    ]);
  }
  return <Screen><AppText title>{spot.name}</AppText><AppText muted>Privada{spot.isFavorite?' · Favorita':''}</AppText>
    <AppCard><AppText title>Posición de la rompiente</AppText><AppText>{spot.latitude.toFixed(6)}, {spot.longitude.toFixed(6)}</AppText><AppText muted>WGS84 · EPSG:4326</AppText>
      {!!spot.description && <AppText>{spot.description}</AppText>}
      {spot.sampleLatitude!==null && <AppText muted>Punto marino: {spot.sampleLatitude}, {spot.sampleLongitude}</AppText>}
    </AppCard><AppCard><AppText title>{spot.observationCount} registros</AppText><AppText muted>Una ola admite diferentes jornadas y combinaciones de condiciones.</AppText></AppCard>
    <EmptyState title="El historial es el siguiente paso" detail="El formulario de condiciones se incorporará en la siguiente fase. La ubicación de esta ola ya está guardada en SQLite."/>
    <AppButton label="Editar ola" onPress={()=>router.push(`/olas/${id}/editar`)}/><AppButton label="Eliminar ola" destructive onPress={remove}/>
    <AppText muted>Perfiles ideales y previsiones se mantendrán separados de tus observaciones.</AppText>
  </Screen>;
}
