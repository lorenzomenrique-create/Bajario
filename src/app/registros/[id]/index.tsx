import { useState } from 'react';
import { Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { AppButton, AppCard, AppText, ErrorState, LoadingState, Screen } from '../../../components/ui';
import { useObservation } from '../../../features/observations/useObservations';
import { QualityBadge, unit } from '../../../features/observations/components';
import { sources } from '../../../features/observations/model';
import { deleteObservation } from '../../../data/observations';
import { localDate } from '../../../utils/dates';
import { PhotoImage } from '../../../components/PhotoImage';
import { removePhoto } from '../../../services/photos';
export default function ObservationDetail() {
  const {id}=useLocalSearchParams<{id:string}>();const {record,loading,error,retry}=useObservation(id);const db=useSQLiteContext();
  const [deleting,setDeleting]=useState(false);const [failedPhoto,setFailedPhoto]=useState<string|null>(null);
  if(loading)return <Screen><LoadingState/></Screen>;
  if(error || !record)return <Screen><ErrorState message={error || 'Este registro ya no está disponible.'} retry={error?retry:undefined}/><AppButton label="Mis olas" onPress={()=>router.replace('/olas')}/></Screen>;
  const o=record.observation;
  function remove() {
    Alert.alert('¿Eliminar este registro?','Solo se eliminará esta jornada y su foto local. La ola y las demás jornadas se conservan.',[{text:'Cancelar',style:'cancel'},{text:'Eliminar',style:'destructive',onPress:()=>{
      setDeleting(true);deleteObservation(db,id).then(()=>{removePhoto(o.photoUri);router.replace(`/olas/${o.spotId}`);}).catch(()=>{setDeleting(false);Alert.alert('No se pudo eliminar','Vuelve a intentarlo.');});
    }}]);
  }
  return <Screen><AppText title>{localDate(o.observedAtUTC)}</AppText><AppText muted>Hora de Canarias · Registro privado</AppText><QualityBadge quality={o.quality}/>
    <AppCard><AppText title>Oleaje principal</AppText><AppText>Altura: {unit(o.waveHeightM,'m')}</AppText><AppText>Periodo: {unit(o.wavePeriodS,'s')}</AppText><AppText>Procedencia: {unit(o.waveDirectionDeg,'°')}</AppText><AppText>Energía: {unit(o.waveEnergyKJ,'kJ')}</AppText><AppText muted>Proveedor de energía: {o.energyProvider??'Sin dato'}</AppText></AppCard>
    {record.swells.map(s=><AppCard key={s.id}><AppText title>Swell adicional {s.componentOrder}</AppText><AppText>Altura: {unit(s.heightM,'m')} · Periodo: {unit(s.periodS,'s')}</AppText><AppText>Procedencia: {unit(s.directionDeg,'°')} · Energía: {unit(s.energyKJ,'kJ')}</AppText><AppText muted>Proveedor: {s.energyProvider??'Sin dato'}</AppText></AppCard>)}
    <AppCard><AppText title>Viento</AppText><AppText>Velocidad: {unit(o.windSpeedKmh,'km/h')}</AppText><AppText>Procedencia: {unit(o.windDirectionDeg,'°')} · Rachas: {unit(o.windGustKmh,'km/h')}</AppText></AppCard>
    <AppCard><AppText title>Marea</AppText><AppText>{o.tidePhase==='desconocida'?'Sin dato':o.tidePhase}</AppText><AppText>Altura: {unit(o.tideHeightM,'m')} · Datum: {o.tideDatum??'Sin dato'}</AppText></AppCard>
    <AppCard><AppText title>Notas y procedencia</AppText><AppText>{o.notes || 'Sin notas'}</AppText><AppText muted>{sources.find(s=>s.value===o.sourceType)?.label} · {o.sourceProvider??'Sin proveedor indicado'}</AppText></AppCard>
    {o.photoUri && (failedPhoto===o.photoUri?<ErrorState message="No se puede abrir la foto local. El resto del registro está disponible."/>:<PhotoImage uri={o.photoUri} label="Foto de la jornada" onError={()=>setFailedPhoto(o.photoUri)} style={{width:'100%',height:280,borderRadius:16}} resizeMode="contain"/>)}
    <AppButton label="Editar registro" disabled={deleting} onPress={()=>router.push(`/registros/${id}/editar`)}/>
    <AppButton destructive label="Eliminar registro" loading={deleting} onPress={remove}/><AppButton secondary label="Ver ola e historial" disabled={deleting} onPress={()=>router.replace(`/olas/${o.spotId}`)}/>
  </Screen>;
}
