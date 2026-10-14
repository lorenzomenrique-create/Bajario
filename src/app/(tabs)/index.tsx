import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { AppButton, AppCard, AppText, EmptyState, ErrorState, LoadingState, Screen } from '../../components/ui';
import { useSpots } from '../../features/spots/useSpots';
import { useTheme } from '../../design/ThemeProvider';
import { SpotCard } from '../../components/SpotCard';
export default function Today() {
  const {spots,loading,error,retry}=useSpots();
  const {colors}=useTheme();
  return <Screen><View style={{backgroundColor:colors.soft,padding:24,borderRadius:16,gap:8}}>
    <Text accessibilityLabel="Bajario" style={{fontFamily:'Sora_700Bold',fontSize:34,color:colors.text}}>bajario ∿</Text>
    <AppText>El diario de tus olas.</AppText><AppText muted>Cada ola tiene su momento. Guarda lo que el mar te enseña.</AppText>
  </View>{loading ? <LoadingState/> : error ? <ErrorState message={error} retry={retry}/> : <>
    <AppText title>Tus datos</AppText><View style={{flexDirection:'row',gap:12}}>
      <View style={{flex:1}}><AppCard><AppText title>{spots.length}</AppText><AppText muted>Olas</AppText></AppCard></View>
      <View style={{flex:1}}><AppCard><AppText title>{spots.reduce((n,s)=>n+s.observationCount,0)}</AppText><AppText muted>Registros</AppText></AppCard></View>
    </View>{spots.length === 0 ? <EmptyState title="Tu diario empieza aquí" detail="Guarda tu primera ola. Su ubicación será privada y quedará en este dispositivo." action={{label:'Crear mi primera ola',onPress:()=>router.push('/olas/nueva')}}/> : <>
      <AppText title>Tus olas</AppText>{spots.slice(0,3).map(spot=><SpotCard key={spot.id} spot={spot}/>)}<AppButton label="Ver mis olas" onPress={()=>router.push('/olas')}/>
    </>}
    <AppText muted>Las previsiones automáticas llegarán en una fase posterior. Este diario no muestra condiciones en tiempo real.</AppText>
  </>}</Screen>;
}
