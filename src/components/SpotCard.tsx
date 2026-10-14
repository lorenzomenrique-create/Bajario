import { Pressable } from 'react-native';
import { router } from 'expo-router';
import type { SpotSummary } from '../data/spots';
import { AppCard, AppText } from './ui';
import { localDate } from '../utils/dates';
export function SpotCard({spot}: {spot:SpotSummary}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${spot.name}`} onPress={()=>router.push(`/olas/${spot.id}`)}>
    <AppCard><AppText title>{spot.name}{spot.isFavorite ? ' ☆' : ''}</AppText><AppText muted>{spot.observationCount} registros · Privada</AppText>
    <AppText muted>{spot.lastObservedAt ? localDate(spot.lastObservedAt) : 'Todavía sin observaciones'}</AppText></AppCard>
  </Pressable>;
}
