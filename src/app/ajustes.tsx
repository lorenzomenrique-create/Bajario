import { Alert } from 'react-native';
import { AppButton, AppCard, AppText, Screen } from '../components/ui';
import { useTheme } from '../design/ThemeProvider';
import type { ThemePreference } from '../design/tokens';
export default function Settings() {
  const {preference,setPreference}=useTheme();
  return <Screen><AppText title>Datos y preferencias</AppText><AppCard><AppText title>Apariencia</AppText>
    {([['light','Claro'],['dark','Oscuro'],['system','Sistema']] as [ThemePreference,string][]).map(([value,label])=><AppButton key={value} label={`${label}${preference===value?' · seleccionado':''}`} secondary={preference!==value} onPress={()=>{setPreference(value).catch(()=>Alert.alert('No se pudo guardar','Vuelve a intentarlo.'));}}/>)}
    </AppCard><AppCard><AppText title>Unidades y región</AppText><AppText>Metros · km/h · segundos · grados · kJ</AppText><AppText muted>Español · Atlantic/Canary. Las fechas se guardan en UTC y se muestran con el horario estacional de Canarias.</AppText></AppCard>
    <AppCard><AppText title>Privacidad local</AppText><AppText>Tus olas se guardan en SQLite en este dispositivo. No hay cuentas, sincronización ni publicación de puntos.</AppText><AppText muted>El fondo del mapa se solicita al proveedor cartográfico. Su carga necesita conexión; tus coordenadas guardadas siguen disponibles sin ella. La ubicación del teléfono solo se solicita al pulsar «Mi ubicación».</AppText></AppCard>
    <AppCard><AppText title>En desarrollo</AppText><AppText muted>Registro de condiciones, fotografías y exportación/restauración: siguientes fases. No desinstales la aplicación si quieres conservar los datos locales.</AppText></AppCard>
    <AppText muted>Bajario 0.1.0 · Marca provisional ∿ · Sora y Manrope (OFL) · Cartografía © OpenStreetMap contributors · Leaflet (BSD-2-Clause) · Open-Meteo reservado para V2.</AppText>
  </Screen>;
}
