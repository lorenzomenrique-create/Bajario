import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Switch, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useSQLiteContext } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { AppButton, AppInput, AppText, ErrorState, Screen } from '../../components/ui';
import { coordinate } from '../../utils/validation';
import { saveSpot } from '../../data/spots';
import type { Spot } from '../../types/domain';
import { useTheme } from '../../design/ThemeProvider';
interface Props {spot?:Spot;latitude?:string;longitude?:string}
export function SpotForm({spot,latitude='',longitude=''}:Props) {
  const db=useSQLiteContext(); const navigation=useNavigation(); const {colors}=useTheme();
  const [name,setName]=useState(spot?.name??'');
  const [lat,setLat]=useState(spot?String(spot.latitude):latitude);
  const [lon,setLon]=useState(spot?String(spot.longitude):longitude);
  const [sampleLat,setSampleLat]=useState(spot?.sampleLatitude!=null?String(spot.sampleLatitude):'');
  const [sampleLon,setSampleLon]=useState(spot?.sampleLongitude!=null?String(spot.sampleLongitude):'');
  const [description,setDescription]=useState(spot?.description??'');
  const [favorite,setFavorite]=useState(spot?.isFavorite===1);
  const [error,setError]=useState(''); const [saving,setSaving]=useState(false);
  const snapshot=JSON.stringify([name,lat,lon,sampleLat,sampleLon,description,favorite]);
  const [original]=useState(snapshot);
  const [savedId,setSavedId]=useState<string|null>(null);
  const dirty=snapshot!==original;
  usePreventRemove(dirty && !savedId, ({data})=>{
    Alert.alert('¿Descartar los cambios?','La ola todavía no se ha guardado.',[
      {text:'Seguir editando',style:'cancel'},
      {text:'Descartar',style:'destructive',onPress:()=>navigation.dispatch(data.action)},
    ]);
  });
  useEffect(()=>{if(savedId)router.replace(`/olas/${savedId}`);},[savedId]);
  let marker: {latitude:number;longitude:number}|null=null;
  try { marker={latitude:coordinate(lat,'latitude'),longitude:coordinate(lon,'longitude')}; } catch { /* Invalid/incomplete coordinates stay editable. */ }
  const map=useRef<MapView>(null);
  async function save() {
    if(saving) return;
    setError('');
    try {
      if(!name.trim()) throw new Error('Nombre: escribe cómo se llama esta ola.');
      const point={latitude:coordinate(lat,'latitude'),longitude:coordinate(lon,'longitude')};
      const sample=sampleLat.trim() || sampleLon.trim() ? {sampleLatitude:coordinate(sampleLat,'latitude'),sampleLongitude:coordinate(sampleLon,'longitude')} : {sampleLatitude:null,sampleLongitude:null};
      const now=new Date().toISOString();
      const saved:Spot={id:spot?.id??randomUUID(),name:name.trim(),...point,...sample,description,photoUri:spot?.photoUri??null,isPrivate:1,isFavorite:favorite?1:0,createdAt:spot?.createdAt??now,updatedAt:now};
      setSaving(true); await saveSpot(db,saved); setSavedId(saved.id);
    } catch(e) { setError(e instanceof Error ? e.message : 'No se pudo guardar. Inténtalo de nuevo.'); }
    finally { setSaving(false); }
  }
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><Screen>
    <AppText muted>Privada · Coordenadas WGS84 (EPSG:4326)</AppText>
    <AppInput label="Nombre de la ola *" value={name} onChangeText={setName} maxLength={120}/>
    <AppText>Posición de la rompiente *</AppText><AppText muted>Toca el mapa o arrastra el marcador. También puedes escribir las coordenadas.</AppText>
    <MapView ref={map} style={{height:220,borderRadius:16}} initialRegion={{latitude:marker?.latitude??28.3,longitude:marker?.longitude??-16.4,latitudeDelta:marker?0.04:3,longitudeDelta:marker?0.04:4}}
      onPress={e=>{setLat(e.nativeEvent.coordinate.latitude.toFixed(6));setLon(e.nativeEvent.coordinate.longitude.toFixed(6));}}>
      {marker && <Marker coordinate={marker} draggable title="Posición de tu ola" onDragEnd={e=>{setLat(e.nativeEvent.coordinate.latitude.toFixed(6));setLon(e.nativeEvent.coordinate.longitude.toFixed(6));}}/>}
    </MapView>
    <AppInput label="Latitud *" value={lat} onChangeText={setLat} keyboardType="numbers-and-punctuation" placeholder="28,300000"/>
    <AppInput label="Longitud *" value={lon} onChangeText={setLon} keyboardType="numbers-and-punctuation" placeholder="−16,400000"/>
    <AppButton secondary label="Ver coordenadas en el mapa" disabled={!marker} onPress={()=>{if(marker)map.current?.animateToRegion({...marker,latitudeDelta:0.04,longitudeDelta:0.04});}}/>
    <AppInput label="Descripción" value={description} onChangeText={setDescription} multiline maxLength={4000}/>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><AppText>Favorita</AppText><Switch accessibilityLabel="Marcar ola como favorita" value={favorite} onValueChange={setFavorite} trackColor={{true:colors.action}}/></View>
    <AppText title>Punto marino opcional</AppText><AppText muted>Reservado para futuras consultas de previsión. No cambia la posición de la ola. Introduce las dos coordenadas o deja ambas vacías.</AppText>
    <AppInput label="Latitud marina" value={sampleLat} onChangeText={setSampleLat} keyboardType="numbers-and-punctuation"/>
    <AppInput label="Longitud marina" value={sampleLon} onChangeText={setSampleLon} keyboardType="numbers-and-punctuation"/>
    {error && <ErrorState message={error}/>}<AppButton label="Guardar ola" loading={saving} onPress={()=>{void save();}}/>
    <AppButton label="Cancelar" secondary disabled={saving} onPress={()=>router.back()}/>
  </Screen></KeyboardAvoidingView>;
}
