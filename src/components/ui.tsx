import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../design/ThemeProvider';
import { radius } from '../design/tokens';
export function AppText({children, title = false, muted = false}: PropsWithChildren<{title?: boolean; muted?: boolean}>) {
  const {colors} = useTheme();
  return <Text style={{fontFamily: title ? 'Sora_600SemiBold' : 'Manrope_400Regular', fontSize: title ? 24 : 16, lineHeight: title ? 32 : 24, color: muted ? colors.secondaryText : colors.text}}>{children}</Text>;
}
export function SpotTitle({children,detail=false}:PropsWithChildren<{detail?:boolean}>) {
  const {colors}=useTheme();
  return <Text accessibilityRole="header" style={{fontFamily:'Sora_700Bold',fontSize:detail?30:26,lineHeight:detail?40:36,color:colors.text}}>{children}</Text>;
}
export function Screen({children}: PropsWithChildren) {
  const {colors} = useTheme();
  return <SafeAreaView edges={['left','right','bottom']} style={{flex:1,backgroundColor:colors.background}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.screen}>{children}</ScrollView></SafeAreaView>;
}
export function AppCard({children}: PropsWithChildren) {
  const {colors} = useTheme();
  return <View style={[styles.card,{backgroundColor:colors.surface,borderColor:colors.border}]}>{children}</View>;
}
export function AppButton({label,onPress,secondary = false,destructive = false,disabled = false,loading = false}: {
  label:string;onPress:()=>void;secondary?:boolean;destructive?:boolean;disabled?:boolean;loading?:boolean;
}) {
  const {colors} = useTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{disabled:disabled || loading,busy:loading}} disabled={disabled || loading} onPress={onPress}
    style={({pressed})=>[styles.button,{backgroundColor:secondary || destructive ? colors.surface : colors.action,borderColor:destructive ? colors.danger : colors.action,opacity:disabled || loading ? 0.5 : pressed ? 0.7 : 1}]}>
    {loading && <ActivityIndicator color={colors.action}/>}<Text style={{fontFamily:'Manrope_600SemiBold',fontSize:16,color:destructive ? colors.danger : secondary ? colors.action : colors.actionText,textAlign:'center'}}>{label}</Text>
  </Pressable>;
}
export function AppInput({label,help,hideLabel=false,...props}: TextInputProps & {label:string;help?:string;hideLabel?:boolean}) {
  const {colors} = useTheme();
  return <View style={{gap:8}}>{!hideLabel && <AppText>{label}</AppText>}<TextInput {...props} accessibilityLabel={label} placeholderTextColor={colors.secondaryText}
    style={[styles.input,{color:colors.text,borderColor:colors.border,backgroundColor:colors.surface},props.style]}/>{help && <AppText muted>{help}</AppText>}</View>;
}
export function EmptyState({title,detail,action}: {title:string;detail:string;action?:{label:string;onPress:()=>void}}) {
  return <AppCard><AppText title>{title}</AppText><AppText muted>{detail}</AppText>{action && <AppButton {...action}/>}</AppCard>;
}
export function ErrorState({message,retry}: {message:string;retry?:()=>void}) {
  return <View accessibilityRole="alert" style={{gap:12}}><AppText>{message}</AppText>{retry && <AppButton label="Reintentar" onPress={retry}/>}</View>;
}
export function LoadingState() { return <View style={{padding:32,gap:12}}><ActivityIndicator/><AppText>Cargando tu diario…</AppText></View>; }
export const styles = StyleSheet.create({
  screen:{padding:20,gap:24,flexGrow:1},card:{padding:16,borderRadius:radius.card,borderWidth:1,gap:12},
  button:{minHeight:48,borderRadius:radius.button,padding:14,borderWidth:1,alignItems:'center',justifyContent:'center',gap:8},
  input:{minHeight:48,borderWidth:1,borderRadius:radius.input,padding:12,fontFamily:'Manrope_400Regular',fontSize:16},
});
