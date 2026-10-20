import { useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { OsmMap, type OsmMapHandle } from '../../components/map/OsmMap';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { AppButton, AppCard, AppText, SpotTitle, ErrorState, LoadingState } from '../../components/ui';
import { useSpots } from '../../features/spots/useSpots';
import { useTheme } from '../../design/ThemeProvider';
export default function MapScreen() {
  const map=useRef<OsmMapHandle>(null);
  const {spots,error,loading,retry}=useSpots();
  const {colors}=useTheme();
  const [selected,setSelected]=useState<string|null>(null);
  const [locating,setLocating]=useState(false);
  const spot=spots.find(s=>s.id===selected);
  async function locate() {
    setLocating(true);
    try {
      const permission=await Location.requestForegroundPermissionsAsync();
      if(!permission.granted) { Alert.alert('Puedes seguir usando el mapa','La ubicación es opcional. Puedes mover el mapa o escribir las coordenadas al crear una ola.'); return; }
      const location=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      map.current?.center(location.coords);
    } catch { Alert.alert('Ubicación no disponible','Comprueba el GPS o selecciona el punto manualmente.'); }
    finally { setLocating(false); }
  }
  return <View style={{flex:1,backgroundColor:colors.background,padding:16,gap:12}}>
    <AppText muted>{spots.length} olas privadas · Mantén pulsado para añadir</AppText>
    <OsmMap ref={map} style={{flex:1,minHeight:240}} markers={spots.map(s=>({id:s.id,name:s.name,latitude:s.latitude,longitude:s.longitude}))}
      onSelect={setSelected}
      onLongPress={point=>router.push({pathname:'/olas/nueva',params:{latitude:String(point.latitude),longitude:String(point.longitude)}})}/>
    {loading && <LoadingState/>}{error && <ErrorState message={error} retry={retry}/>}
    {spot && <AppCard><SpotTitle>{spot.name}</SpotTitle><AppText muted>{spot.observationCount} registros · Privada</AppText><AppButton label="Abrir ficha" onPress={()=>router.push(`/olas/${spot.id}`)}/></AppCard>}
    <View style={{flexDirection:'row',gap:8}}><View style={{flex:1}}><AppButton secondary label="Mi ubicación" loading={locating} onPress={()=>{void locate();}}/></View><View style={{flex:1}}><AppButton label="+ Añadir ola" onPress={()=>router.push('/olas/nueva')}/></View></View>
    <AppText muted>El fondo requiere conexión. Puedes consultar tus puntos en «Mis olas» sin Internet.</AppText>
  </View>;
}
