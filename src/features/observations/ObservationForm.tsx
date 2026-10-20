import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, View } from 'react-native';
import { router, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import { useSQLiteContext } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { AppButton, AppInput, AppText, SpotTitle, ErrorState, Screen } from '../../components/ui';
import { saveObservation, type ObservationRecord } from '../../data/observations';
import { ensureCurrentSchema } from '../../data/schema';
import { canaryCandidates, canaryFields } from '../../utils/dates';
import { persistPhoto, removePhoto } from '../../services/photos';
import { PhotoImage } from '../../components/PhotoImage';
import { Choice, DirectionChoice, Section, WaveFields } from './components';
import { emptySwell, observationDraft, parseObservation, parseSwell, qualities, sources, swellDraft, tides, windCategories, type ObservationDraft } from './model';
import { palette } from '../../design/tokens';
import type { SwellComponent } from '../../types/domain';

export function ObservationForm({spotId,spotName,record}:{spotId:string;spotName:string;record?:ObservationRecord}) {
  const db=useSQLiteContext();const navigation=useNavigation();const old=record?.observation;
  const [initialDate]=useState(()=>canaryFields(old?.observedAtUTC??new Date().toISOString()));
  const [date,setDate]=useState(initialDate.date);const [time,setTime]=useState(initialDate.time);
  const [occurrence,setOccurrence]=useState('');
  const [draft,setDraft]=useState(()=>observationDraft(old));
  const [swells,setSwells]=useState(()=>record?.swells.map(swellDraft)??[]);
  const [photo,setPhoto]=useState<string|null>(old?.photoUri??null); const [newPhoto,setNewPhoto]=useState(false);
  const [error,setError]=useState('');const [saving,setSaving]=useState(false);const [picking,setPicking]=useState(false);
  const [savedId,setSavedId]=useState<string|null>(null);const busy=useRef(false);
  const snapshot=JSON.stringify([date,time,occurrence,draft,swells,photo]);const [original]=useState(snapshot);
  usePreventRemove((snapshot!==original || saving || picking) && !savedId,({data})=>{
    if(busy.current)return;
    Alert.alert('¿Descartar los cambios?','El registro todavía no se ha guardado.',[{text:'Seguir editando',style:'cancel'},{text:'Descartar',style:'destructive',onPress:()=>navigation.dispatch(data.action)}]);
  });
  useEffect(()=>{if(savedId)router.replace(`/registros/${savedId}`);},[savedId]);
  const field=<K extends keyof ObservationDraft>(key:K,value:ObservationDraft[K])=>setDraft(d=>({...d,[key]:value}));
  let ambiguous=false;
  try {ambiguous=canaryCandidates(date,time).length===2;}catch { /* Validation shown when saving. */ }
  async function pickPhoto() {
    if(busy.current)return;busy.current=true;setPicking(true);setError('');
    try {
      const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,quality:0.85,exif:false});
      if(!result.canceled && result.assets[0]){setPhoto(result.assets[0].uri);setNewPhoto(true);}
    } catch {setError('No se pudo seleccionar la foto. Puedes continuar sin ella o volver a intentarlo.');}
    finally {busy.current=false;setPicking(false);}
  }
  async function save() {
    if(busy.current)return;busy.current=true;setSaving(true);setError('');let copied:string|null=null;
    Keyboard.dismiss();
    try {
      const candidates=canaryCandidates(date,time);
      const unchanged=date===initialDate.date && time===initialDate.time && !occurrence;
      if(candidates.length===2 && !occurrence && !(old && unchanged))throw new Error('Esta hora ocurre dos veces: selecciona la primera o la segunda.');
      const observedAtUTC=old && unchanged?old.observedAtUTC:candidates[occurrence==='second'?1:0];
      const values=parseObservation(draft);const id=old?.id??randomUUID();const now=new Date().toISOString();
      const components:SwellComponent[]=swells.map((s,i)=>({id:s.id,observationId:id,componentOrder:(i+1) as 1|2|3,...parseSwell(s)}));
      await ensureCurrentSchema(db);
      if(newPhoto && photo)copied=await persistPhoto(photo);
      const storedPhoto=copied??photo;
      await saveObservation(db,{...values,id,spotId,observedAtUTC,photoUri:storedPhoto,createdAt:old?.createdAt??now,updatedAt:now},components,!!old);
      if(old?.photoUri && old.photoUri!==storedPhoto)removePhoto(old.photoUri);
      setSavedId(id);
    } catch(e) {
      if(copied)removePhoto(copied);
      const message=e instanceof Error?e.message:'No se pudo guardar el registro. Inténtalo de nuevo.';
      setError(message);
      Alert.alert('No se han guardado las condiciones',message);
    }
    finally {busy.current=false;setSaving(false);}
  }
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><Screen>
    <SpotTitle>{spotName}</SpotTitle><AppText muted>Registro privado · Fecha y calidad obligatorias. Deja vacíos los datos que no conozcas.</AppText>
    <View pointerEvents={saving || picking?'none':'auto'} style={{gap:24}}>
    <AppInput label="Fecha * (AAAA-MM-DD)" value={date} onChangeText={v=>{setDate(v);setOccurrence('');}} maxLength={10} placeholder="AAAA-MM-DD"/>
    <AppInput label="Hora * (HH:MM)" value={time} onChangeText={v=>{setTime(v);setOccurrence('');}} maxLength={5} help="Hora de Canarias · Atlantic/Canary"/>
    {ambiguous && <Choice label="Cambio de horario: esta hora se repite" value={occurrence} options={[{value:'first',label:'Primera (horario de verano)'},{value:'second',label:'Segunda (horario de invierno)'}]} onChange={setOccurrence}/>}
    <Choice label="Calidad observada *" value={draft.quality} options={qualities.map(q=>({...q,color:palette.qualityPastel[q.value]}))} onChange={v=>field('quality',v)}/>
    <AppText title>Oleaje principal</AppText><AppText muted>No confundas el oleaje en mar abierto con la altura de la ola al romper. Aclara en las notas qué has observado.</AppText>
    <WaveFields value={draft.wave} onChange={v=>field('wave',v)}/>
    <Section title="Viento" initiallyOpen={!!(draft.windSpeedKmh || draft.windSpeedCategory || draft.windDirectionDeg)}>
      <Choice label="Velocidad del viento" value={draft.windSpeedCategory || (draft.windSpeedKmh?'exacta':'')} options={[{value:'',label:'Sin dato'},...windCategories,...(draft.windSpeedKmh?[{value:'exacta',label:`${draft.windSpeedKmh} km/h (guardado)`}]:[])]} onChange={v=>{if(v!=='exacta')setDraft(d=>({...d,windSpeedCategory:v as ObservationDraft['windSpeedCategory'],windSpeedKmh:''}));}}/>
      <AppText muted>Calma = 0. Los intervalos incluyen su límite superior: más de 0 hasta 15, más de 15 hasta 25, etc.</AppText>
      <DirectionChoice value={draft.windDirectionDeg} onChange={v=>field('windDirectionDeg',v)}/>
    </Section>
    <Section title="Marea" initiallyOpen={draft.tidePhase!=='desconocida' || !!draft.tideHeightM}>
      <Choice label="Fase de marea" value={draft.tidePhase} options={tides} onChange={v=>field('tidePhase',v)}/>
      <AppInput label="Altura de marea (m)" value={draft.tideHeightM} onChangeText={v=>field('tideHeightM',v)} keyboardType="numbers-and-punctuation" help="Opcional. Puedes introducir un valor negativo."/>
    </Section>
    <Section title="Procedencia de los datos" initiallyOpen={draft.sourceType!=='manual'}><Choice label="Origen" value={draft.sourceType} options={sources} onChange={v=>field('sourceType',v)}/>
      <AppInput label="Proveedor o instrumento" value={draft.sourceProvider} onChangeText={v=>field('sourceProvider',v)} maxLength={200}/>
      <AppText muted>La aplicación no descarga previsiones. Anota la procedencia de los valores que introduces.</AppText>
    </Section>
    <Section title="Notas y fotografía" initiallyOpen={!!draft.notes || !!photo}>
      <AppInput label="Notas de la jornada" value={draft.notes} onChangeText={v=>field('notes',v)} multiline maxLength={8000}/>
      {photo && <PhotoImage uri={photo} label="Foto de la jornada" style={{height:220,width:'100%',borderRadius:12}} resizeMode="contain"/>}
      <AppButton secondary label={photo?'Cambiar foto':'Adjuntar foto'} onPress={()=>{void pickPhoto();}}/>
      {photo && <AppButton secondary label="Quitar foto" onPress={()=>Alert.alert('¿Quitar la foto del registro?','La imagen original de tu galería se conserva.',[{text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:()=>{setPhoto(null);setNewPhoto(false);}}])}/>}
      <AppText muted>Una foto opcional. Se copia al almacenamiento privado al guardar.</AppText>
    </Section>
    <Section title="Componentes de swell adicionales" initiallyOpen={false}>
      <AppText muted>Hasta tres componentes adicionales, independientes del oleaje principal.</AppText>
      {swells.map((s,i)=><View key={s.id} style={{gap:16}}><AppText title>Swell {i+1}</AppText><WaveFields value={s} onChange={v=>setSwells(items=>items.map(item=>item.id===s.id?v:item))}/><AppButton secondary label={`Quitar swell ${i+1}`} onPress={()=>Alert.alert('¿Quitar este swell?','Se quitará de este formulario.',[{text:'Cancelar',style:'cancel'},{text:'Quitar',style:'destructive',onPress:()=>setSwells(items=>items.filter(item=>item.id!==s.id))}])}/></View>)}
      <AppButton secondary label="Añadir componente de swell" disabled={swells.length>=3} onPress={()=>setSwells(items=>[...items,emptySwell(randomUUID())])}/>
    </Section>
    </View>
    {error && <ErrorState message={error}/>}<AppButton label="Guardar registro" loading={saving} disabled={picking} onPress={()=>{void save();}}/>
    <AppButton secondary label="Cancelar" disabled={saving || picking} onPress={()=>router.back()}/>
  </Screen></KeyboardAvoidingView>;
}
