import { useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { AppButton, AppCard, AppText, ErrorState, LoadingState } from '../../components/ui';
import { useSpots } from '../../features/spots/useSpots';
import { useTheme } from '../../design/ThemeProvider';
export default function MapScreen() {
  const map=useRef<MapView>(null);
  const {spots,error,loading,retry}=useSpots();
  const {colors,dark}=useTheme();
  const [selected,setSelected]=useState<string|null>(null);
  const [locating,setLocating]=useState(false);
  const spot=spots.find(s=>s.id===selected);
  async function locate() {
    setLocating(true);
    try {
      const permission=await Location.requestForegroundPermissionsAsync();
      if(!permission.granted) { Alert.alert('Puedes seguir usando el mapa','La ubicación es opcional. Puedes mover el mapa o escribir las coordenadas al crear una ola.'); return; }
      const location=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      map.current?.animateToRegion({...location.coords,latitudeDelta:0.05,longitudeDelta:0.05});
    } catch { Alert.alert('Ubicación no disponible','Comprueba el GPS o selecciona el punto manualmente.'); }
    finally { setLocating(false); }
  }
  return <View style={{flex:1,backgroundColor:colors.background,padding:16,gap:12}}>
    <AppText muted>{spots.length} olas privadas · Mantén pulsado para añadir</AppText>
    <MapView ref={map} style={{flex:1,minHeight:240,borderRadius:16}} userInterfaceStyle={dark?'dark':'light'}
      initialRegion={{latitude:28.3,longitude:-16.4,latitudeDelta:3,longitudeDelta:4}}
      onLongPress={e=>router.push({pathname:'/olas/nueva',params:{latitude:String(e.nativeEvent.coordinate.latitude),longitude:String(e.nativeEvent.coordinate.longitude)}})}>
      {spots.map(s=><Marker key={s.id} coordinate={s} title={s.name} description="Ola privada" pinColor={colors.action} onPress={()=>setSelected(s.id)}/>)}
    </MapView>
    {loading && <LoadingState/>}{error && <ErrorState message={error} retry={retry}/>}
    {spot && <AppCard><AppText title>{spot.name}</AppText><AppText muted>{spot.observationCount} registros · Privada</AppText><AppButton label="Abrir ficha" onPress={()=>router.push(`/olas/${spot.id}`)}/></AppCard>}
    <View style={{flexDirection:'row',gap:8}}><View style={{flex:1}}><AppButton secondary label="Mi ubicación" loading={locating} onPress={()=>{void locate();}}/></View><View style={{flex:1}}><AppButton label="+ Añadir ola" onPress={()=>router.push('/olas/nueva')}/></View></View>
    <AppText muted>El fondo requiere conexión. Puedes consultar tus puntos en «Mis olas» sin Internet.</AppText>
  </View>;
}
