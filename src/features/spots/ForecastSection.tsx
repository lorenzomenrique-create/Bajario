import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { AppButton, AppCard, AppText } from '../../components/ui';
import { localDate } from '../../utils/dates';
import { directionLabel } from '../observations/model';
import { fetchMarine, marineDistanceKm } from '../../services/forecast/openMeteo';
import type { MarineForecast } from '../../services/forecast/contracts';
export function ForecastSection({latitude,longitude}:{latitude:number;longitude:number}) {
  const [confirm,setConfirm]=useState(false);
  const [forecast,setForecast]=useState<MarineForecast|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[count,setCount]=useState(6);
  const active=useRef<AbortController|null>(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;active.current?.abort();};},[]);
  async function consult() {
    if(!confirm || active.current)return;
    const controller=new AbortController();active.current=controller;setBusy(true);setError('');setForecast(null);
    const timeout=setTimeout(()=>controller.abort(),15000);
    try {const result=await fetchMarine(latitude,longitude,controller.signal);if(mounted.current && !controller.signal.aborted){setForecast(result);setCount(6);}}
    catch(e) {if(mounted.current)setError(e instanceof Error && e.message==='Sin datos marinos disponibles cerca de esta ola.'?e.message:'No se pudo consultar el mar. Comprueba la conexión o vuelve a intentarlo más tarde.');}
    finally {clearTimeout(timeout);active.current=null;if(mounted.current){setBusy(false);setConfirm(false);}}
  }
  return <AppCard><AppText title>Previsión de oleaje</AppText>
    <AppText muted>Usamos la posición de esta ola para que Open-Meteo seleccione un punto próximo en el mar. La altura prevista es de mar abierto, no de la ola al romper.</AppText>
    {!confirm?<AppButton secondary label="Consultar previsión de esta ola" onPress={()=>setConfirm(true)}/>:<>
      <AppText>Se enviará la ubicación de esta ola a Open-Meteo para seleccionar la celda marina. El proveedor también recibirá tu dirección IP. No se enviarán nombres, fotos ni registros. Servicio gratuito para uso no comercial.</AppText>
      <AppButton label="Consultar usando la ubicación de la ola" loading={busy} onPress={()=>{void consult();}}/>
      <AppButton secondary label="Cancelar" disabled={busy} onPress={()=>setConfirm(false)}/>
    </>}
    {!!error && <View accessibilityRole="alert"><AppText>{error}</AppText></View>}
    {forecast && <><AppText>Punto marino a {marineDistanceKm(latitude,longitude,forecast.gridLatitude,forecast.gridLongitude).toLocaleString('es-ES',{maximumFractionDigits:1})} km de la ola</AppText>
      <AppText>Consultado: {localDate(forecast.retrievedAtUTC)}</AppText><AppText muted>Horas de Canarias · selección automática de modelos. Resultados de esta consulta, sin actualización automática ni conservación al salir.</AppText>
      {forecast.hours.slice(0,count).map(hour=><View key={hour.validAtUTC} style={{gap:4}}><AppText>{localDate(hour.validAtUTC)}</AppText><AppText>{hour.heightM===null?'Altura sin datos':`${hour.heightM} m`} · {hour.periodS===null?'Periodo sin datos':`${hour.periodS} s`} · {hour.directionDeg===null?'Dirección sin datos':directionLabel(hour.directionDeg)}</AppText></View>)}
      {count<forecast.hours.length && <AppButton secondary label="Ver más horas" onPress={()=>setCount(n=>n+6)}/>}</>}
    <AppButton secondary label="Fuente y licencia: Open-Meteo (CC BY 4.0)" onPress={()=>{void Linking.openURL('https://open-meteo.com/en/docs/marine-weather-api').catch(()=>setError('No se pudo abrir la documentación.'));}}/>
  </AppCard>;
}
