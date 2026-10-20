import { Pressable } from 'react-native';
import { router } from 'expo-router';
import type { SpotSummary } from '../data/spots';
import { AppCard, AppText, SpotTitle } from './ui';
import { PhotoImage } from './PhotoImage';
import { localDate } from '../utils/dates';
export function SpotCard({spot}: {spot:SpotSummary}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${spot.name}`} onPress={()=>router.push(`/olas/${spot.id}`)}>
    <AppCard>
      {spot.photoUri && <PhotoImage uri={spot.photoUri} label={`Foto de portada de ${spot.name}`} style={{height:140,width:'100%',borderRadius:8}} resizeMode="cover"/>}
      <SpotTitle>{spot.name}{spot.isFavorite ? ' ☆' : ''}</SpotTitle><AppText muted>{spot.observationCount} registros · Privada</AppText>
      <AppText muted>{spot.lastObservedAt ? localDate(spot.lastObservedAt) : 'Todavía sin observaciones'}</AppText>
    </AppCard>
  </Pressable>;
}
