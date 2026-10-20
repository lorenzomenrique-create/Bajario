import { Component, Suspense, type ErrorInfo, type PropsWithChildren } from 'react';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useFonts } from 'expo-font';
import { Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora';
import { Manrope_400Regular, Manrope_600SemiBold } from '@expo-google-fonts/manrope';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Text, View } from 'react-native';
import { migrate } from '../data/schema';
import { ThemeProvider, useTheme } from '../design/ThemeProvider';
import { themes } from '../design/tokens';
class StartupBoundary extends Component<PropsWithChildren,{failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch(_error: Error, _info: ErrorInfo) { /* Never log personal data. */ }
  render() { return this.state.failed ? <StartupMessage error/> : this.props.children; }
}
function StartupMessage({error=false}:{error?:boolean}) {
  return <SafeAreaView style={{flex:1,backgroundColor:themes.light.background,justifyContent:'center',padding:24}}>
    {!error && <ActivityIndicator/>}<Text style={{fontSize:18,color:themes.light.text}}>{error ? 'No se puede abrir Bajario. Cierra y vuelve a abrir la aplicación. No desinstales: tus datos se conservan en el dispositivo.' : 'Preparando tu diario…'}</Text>
  </SafeAreaView>;
}
function Navigation() {
  const {colors,dark} = useTheme();
  return <View style={{flex:1,backgroundColor:colors.background}}><StatusBar style={dark?'light':'dark'}/>
    <Stack screenOptions={{headerStyle:{backgroundColor:colors.background},headerTintColor:colors.text,headerTitleStyle:{fontFamily:'Sora_600SemiBold'},contentStyle:{backgroundColor:colors.background},headerShadowVisible:false,headerBackButtonDisplayMode:'minimal'}}>
      <Stack.Screen name="(tabs)" options={{headerShown:false}}/>
      <Stack.Screen name="ajustes" options={{title:'Ajustes'}}/>
      <Stack.Screen name="olas/nueva" options={{title:'Nueva ola'}}/>
      <Stack.Screen name="olas/[id]/index" options={{title:'Ficha de ola'}}/>
      <Stack.Screen name="olas/[id]/editar" options={{title:'Editar ola'}}/>
      <Stack.Screen name="olas/[id]/historial" options={{title:'Historial'}}/>
      <Stack.Screen name="registros/nuevo" options={{title:'Registrar condiciones'}}/>
      <Stack.Screen name="registros/[id]/index" options={{title:'Registro de jornada'}}/>
      <Stack.Screen name="registros/[id]/editar" options={{title:'Editar registro'}}/>
    </Stack>
  </View>;
}
export default function RootLayout() {
  const [loaded,error] = useFonts({Sora_600SemiBold,Sora_700Bold,Manrope_400Regular,Manrope_600SemiBold});
  return <SafeAreaProvider><StartupBoundary>{error ? <StartupMessage error/> : !loaded ? <StartupMessage/> :
    <Suspense fallback={<StartupMessage/>}><SQLiteProvider databaseName="bajario.db" onInit={migrate} useSuspense>
      <ThemeProvider><Navigation/></ThemeProvider>
    </SQLiteProvider></Suspense>}</StartupBoundary></SafeAreaProvider>;
}
