import { useEffect, useRef, useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Switch, View } from 'react-native';
import { OsmMap, type OsmMapHandle } from '../../components/map/OsmMap';
import { router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useSQLiteContext } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { AppButton, AppInput, AppText, ErrorState, Screen } from '../../components/ui';
import { coordinate } from '../../utils/validation';
import { saveSpot } from '../../data/spots';
import { persistPhoto, photoUri, removePhoto } from '../../services/photos';
import type { Spot } from '../../types/domain';
import { useTheme } from '../../design/ThemeProvider';
import { parseSpot } from './model';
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
  const [photo,setPhoto]=useState<string|null>(spot?.photoUri??null);
  const [newPhoto,setNewPhoto]=useState(false);
  const [error,setError]=useState(''); const [saving,setSaving]=useState(false); const [picking,setPicking]=useState(false);
  const snapshot=JSON.stringify([name,lat,lon,sampleLat,sampleLon,description,favorite,photo]);
  const [original]=useState(snapshot);
  const [savedId,setSavedId]=useState<string|null>(null);
  const savingRef=useRef(false);
  const dirty=snapshot!==original;
  usePreventRemove((dirty || saving || picking) && !savedId, ({data})=>{
    if(savingRef.current)return;
    Alert.alert('¿Descartar los cambios?','La ola todavía no se ha guardado.',[
      {text:'Seguir editando',style:'cancel'},
      {text:'Descartar',style:'destructive',onPress:()=>navigation.dispatch(data.action)},
    ]);
  });
  useEffect(()=>{if(savedId)router.replace(`/olas/${savedId}`);},[savedId]);
  let marker: {latitude:number;longitude:number}|null=null;
  try { marker={latitude:coordinate(lat,'latitude'),longitude:coordinate(lon,'longitude')}; } catch { /* Invalid/incomplete coordinates stay editable. */ }
  const map=useRef<OsmMapHandle>(null);
  async function pickPhoto() {
    if(savingRef.current)return;
    savingRef.current=true;setPicking(true);setError('');
    try {
      const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,quality:0.85,exif:false});
      if(!result.canceled && result.assets[0]){setPhoto(result.assets[0].uri);setNewPhoto(true);}
    } catch { setError('No se pudo seleccionar la foto. Puedes continuar sin ella o volver a intentarlo.'); }
    finally { savingRef.current=false;setPicking(false); }
  }
  async function save() {
    if(savingRef.current) return;
    savingRef.current=true;setSaving(true);
    setError('');
    let copied:string|null=null;
    try {
      const values=parseSpot({name,lat,lon,sampleLat,sampleLon,description,favorite});
      const now=new Date().toISOString();
      if(newPhoto && photo)copied=await persistPhoto(photo);
      const storedPhoto=copied??photo;
      const saved:Spot={id:spot?.id??randomUUID(),...values,photoUri:storedPhoto,createdAt:spot?.createdAt??now,updatedAt:now};
      await saveSpot(db,saved,!!spot);
      if(spot?.photoUri && spot.photoUri!==storedPhoto)removePhoto(spot.photoUri);
      setSavedId(saved.id);
    } catch(e) {
      if(copied)removePhoto(copied);
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Inténtalo de nuevo.');
    }
    finally { savingRef.current=false;setSaving(false); }
  }
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><Screen>
    <AppText muted>Privada · Coordenadas WGS84 (EPSG:4326)</AppText>
    <View pointerEvents={saving || picking?'none':'auto'} style={{gap:24}}>
    <AppInput editable={!saving} label="Nombre de la ola *" value={name} onChangeText={setName} maxLength={120}/>
    <AppText>Posición de la rompiente *</AppText><AppText muted>Toca el mapa o arrastra el marcador. También puedes escribir las coordenadas.</AppText>
    <OsmMap ref={map} style={{height:260}} initialCenter={marker??undefined} initialZoom={marker?14:7} editable
      markers={marker?[{...marker,id:'draft',name:'Posición de tu ola'}]:[]}
      onTap={point=>{setLat(point.latitude.toFixed(6));setLon(point.longitude.toFixed(6));}}/>
    <AppInput editable={!saving} label="Latitud *" value={lat} onChangeText={setLat} keyboardType="numbers-and-punctuation" placeholder="28,300000"/>
    <AppInput editable={!saving} label="Longitud *" value={lon} onChangeText={setLon} keyboardType="numbers-and-punctuation" placeholder="−16,400000"/>
    <AppButton secondary label="Ver coordenadas en el mapa" disabled={!marker} onPress={()=>{if(marker)map.current?.center(marker);}}/>
    <AppInput editable={!saving} label="Descripción" value={description} onChangeText={setDescription} multiline maxLength={4000}/>
    <View style={{gap:12}}>
      <AppText title>Fotografía de portada</AppText>
      <AppText muted>Opcional. Se copia al almacenamiento privado de Bajario al guardar.</AppText>
      {photo && <Image accessibilityLabel="Foto de portada de la ola" source={{uri:newPhoto?photo:photoUri(photo)}} style={{height:200,width:'100%',borderRadius:12}} resizeMode="cover"/>}
      <AppButton secondary label={photo?'Cambiar foto de portada':'Añadir foto de portada'} onPress={()=>{void pickPhoto();}}/>
      {photo && <AppButton secondary label="Quitar foto de portada" onPress={()=>Alert.alert('¿Quitar la foto de portada?','La imagen original de tu galería se conserva.',[{text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:()=>{setPhoto(null);setNewPhoto(false);}}])}/>}
    </View>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><AppText>Favorita</AppText><Switch disabled={saving} accessibilityLabel="Marcar ola como favorita" value={favorite} onValueChange={setFavorite} trackColor={{true:colors.action}}/></View>
    <AppText title>Punto marino opcional</AppText><AppText muted>Reservado para futuras consultas de previsión. No cambia la posición de la ola. Introduce las dos coordenadas o deja ambas vacías.</AppText>
    <AppInput editable={!saving} label="Latitud marina" value={sampleLat} onChangeText={setSampleLat} keyboardType="numbers-and-punctuation"/>
    <AppInput editable={!saving} label="Longitud marina" value={sampleLon} onChangeText={setSampleLon} keyboardType="numbers-and-punctuation"/>
    </View>
    {error && <ErrorState message={error}/>}<AppButton label="Guardar ola" loading={saving} disabled={picking} onPress={()=>{void save();}}/>
    <AppButton label="Cancelar" secondary disabled={saving || picking} onPress={()=>router.back()}/>
  </Screen></KeyboardAvoidingView>;
}
