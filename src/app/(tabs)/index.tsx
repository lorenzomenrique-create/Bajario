import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppCard, AppText, EmptyState, ErrorState, LoadingState, Screen } from '../../components/ui';
import { useSpots } from '../../features/spots/useSpots';
import { useTheme } from '../../design/ThemeProvider';
import { SpotCard } from '../../components/SpotCard';
import { useRecentObservations } from '../../features/observations/useObservations';
import { ObservationCard } from '../../features/observations/components';
import { ForecastRanking } from '../../features/spots/ForecastRanking';
export default function Today() {
  const {spots,loading,error,retry}=useSpots();
  const {colors}=useTheme();
  const recent=useRecentObservations();
  return <Screen><View style={{backgroundColor:colors.soft,padding:24,borderRadius:16,gap:8}}>
    <Text accessibilityLabel="Bajario" style={{fontFamily:'Sora_700Bold',fontSize:34,color:colors.text}}>bajario ∿</Text>
    <AppText>El diario de tus olas.</AppText><AppText muted>Cada ola tiene su momento. Guarda lo que el mar te enseña.</AppText>
  </View>{loading ? <LoadingState/> : error ? <ErrorState message={error} retry={retry}/> : <>
    {spots.length>0 && <ForecastRanking key={spots.map(s=>`${s.id}:${s.updatedAt}`).join('|')} spots={spots}/>}<AppText title>Tus datos</AppText><View style={{flexDirection:'row',gap:12}}>
      <View style={{flex:1}}><AppCard><AppText title>{spots.length}</AppText><AppText muted>Olas</AppText></AppCard></View>
      <View style={{flex:1}}><AppCard><AppText title>{spots.reduce((n,s)=>n+s.observationCount,0)}</AppText><AppText muted>Registros</AppText></AppCard></View>
    </View>{spots.length === 0 ? <EmptyState title="Tu diario empieza aquí" detail="Guarda tu primera ola. Su ubicación será privada y quedará en este dispositivo." action={{label:'Crear mi primera ola',onPress:()=>router.push('/olas/nueva')}}/> : <>
      <AppText title>Tus olas</AppText>{spots.slice(0,3).map(spot=><SpotCard key={spot.id} spot={spot}/>)}<AppButton label="Ver mis olas" onPress={()=>router.push('/olas')}/>
    </>}
    <AppText title>Últimas jornadas</AppText>
    {recent.loading?<LoadingState/>:recent.error?<ErrorState message={recent.error} retry={recent.retry}/>:recent.items.length?recent.items.map(item=><ObservationCard key={item.id} item={item} showSpot/>):<EmptyState title="El mar aún no tiene entradas" detail="Abre una de tus olas y pulsa Registrar condiciones para empezar tu historial."/>}
    <AppText muted>Puedes consultar una previsión de oleaje desde la ficha de cada ola. Tus jornadas siguen siendo registros independientes.</AppText>
  </>}</Screen>;
}
