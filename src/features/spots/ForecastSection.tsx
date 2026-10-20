import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { AppButton, AppCard, AppInput, AppText } from '../../components/ui';
import { coordinate } from '../../utils/validation';
import { localDate } from '../../utils/dates';
import { directionLabel } from '../observations/model';
import { fetchMarine } from '../../services/forecast/openMeteo';
import type { MarineForecast } from '../../services/forecast/contracts';
export function ForecastSection() {
  const [open,setOpen]=useState(false),[latitude,setLatitude]=useState(''),[longitude,setLongitude]=useState('');
  const [point,setPoint]=useState<{latitude:number;longitude:number}|null>(null);
  const [forecast,setForecast]=useState<MarineForecast|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[count,setCount]=useState(6);
  const active=useRef<AbortController|null>(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;active.current?.abort();};},[]);
  function prepare() {
    try {setError('');setPoint({latitude:coordinate(latitude,'latitude'),longitude:coordinate(longitude,'longitude')});}
    catch(e){setError(e instanceof Error?e.message:'Revisa el punto marino.');}
  }
  async function consult() {
    if(!point || active.current)return;
    const controller=new AbortController();active.current=controller;setBusy(true);setError('');setForecast(null);
    const timeout=setTimeout(()=>controller.abort(),15000);
    try {const result=await fetchMarine(point.latitude,point.longitude,controller.signal);if(mounted.current && !controller.signal.aborted){setForecast(result);setCount(6);}}
    catch {if(mounted.current)setError('No se pudo consultar el mar. Comprueba la conexión o vuelve a intentarlo más tarde.');}
    finally {clearTimeout(timeout);active.current=null;if(mounted.current){setBusy(false);setPoint(null);}}
  }
  return <AppCard><AppText title>Previsión de oleaje</AppText>
    <AppText muted>Consulta opcional de mar abierto. La altura prevista no es la altura al romper ni una calidad observada.</AppText>
    {!open?<AppButton secondary label="Preparar consulta marina" onPress={()=>setOpen(true)}/>:<>
      <AppText>Elige un punto en mar abierto para compartir con Open-Meteo. La ubicación guardada de tu ola no se rellena ni se envía automáticamente.</AppText>
      <AppInput label="Latitud del punto marino" value={latitude} editable={!busy} onChangeText={v=>{setLatitude(v);setPoint(null);}}/>
      <AppInput label="Longitud del punto marino" value={longitude} editable={!busy} onChangeText={v=>{setLongitude(v);setPoint(null);}}/>
      <AppButton secondary label="Revisar consulta" disabled={busy} onPress={prepare}/>
      {point && <><AppText>Se enviará únicamente el punto {point.latitude}, {point.longitude} a Open-Meteo, que también recibirá tu dirección IP. No se enviarán nombres, fotos ni registros. Servicio gratuito para uso no comercial.</AppText>
        <AppButton label="Enviar este punto y consultar" loading={busy} onPress={()=>{void consult();}}/>
        <AppButton secondary label="Cancelar" disabled={busy} onPress={()=>setPoint(null)}/></>}
    </>}
    {!!error && <View accessibilityRole="alert"><AppText>{error}</AppText></View>}
    {forecast && <><AppText>Consultado: {localDate(forecast.retrievedAtUTC)}</AppText><AppText muted>Horas de Canarias · selección automática de modelos. Resultados de esta consulta, sin actualización automática ni conservación al salir.</AppText>
      {forecast.hours.slice(0,count).map(hour=><View key={hour.validAtUTC} style={{gap:4}}><AppText>{localDate(hour.validAtUTC)}</AppText><AppText>{hour.heightM===null?'Altura sin datos':`${hour.heightM} m`} · {hour.periodS===null?'Periodo sin datos':`${hour.periodS} s`} · {hour.directionDeg===null?'Dirección sin datos':directionLabel(hour.directionDeg)}</AppText></View>)}
      {count<forecast.hours.length && <AppButton secondary label="Ver más horas" onPress={()=>setCount(n=>n+6)}/>}</>}
    <AppButton secondary label="Fuente y licencia: Open-Meteo (CC BY 4.0)" onPress={()=>{void Linking.openURL('https://open-meteo.com/en/docs/marine-weather-api').catch(()=>setError('No se pudo abrir la documentación.'));}}/>
  </AppCard>;
}
