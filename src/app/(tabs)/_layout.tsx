import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Compass, Plus, Waves, Settings } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { useTheme } from '../../design/ThemeProvider';
export default function TabLayout() {
  const {colors} = useTheme();
  return <Tabs screenOptions={{headerStyle:{backgroundColor:colors.background},headerTintColor:colors.text,headerShadowVisible:false,
    headerTitleStyle:{fontFamily:'Sora_700Bold',fontSize:28},tabBarActiveTintColor:colors.action,tabBarInactiveTintColor:colors.secondaryText,
    tabBarStyle:{backgroundColor:colors.surface,borderTopColor:colors.border},tabBarLabelStyle:{fontFamily:'Manrope_600SemiBold'},
    headerRight:()=> <Pressable accessibilityRole="button" accessibilityLabel="Abrir ajustes" onPress={()=>router.push('/ajustes')} style={{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center',marginRight:8}}><Settings color={colors.text} size={22}/></Pressable>}}>
    <Tabs.Screen name="index" options={{title:'Hoy',tabBarIcon:({color,size})=><Compass color={color} size={size}/>}}/>
    <Tabs.Screen name="mapa" options={{title:'Añadir',tabBarIcon:({color,size})=><Plus color={color} size={size}/>}}/>
    <Tabs.Screen name="olas" options={{title:'Mis olas',tabBarIcon:({color,size})=><Waves color={color} size={size}/>}}/>
  </Tabs>;
}
