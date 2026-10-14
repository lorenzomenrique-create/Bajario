import { useLocalSearchParams } from 'expo-router';
import { SpotForm } from '../../features/spots/SpotForm';
export default function NewSpot() {
  const {latitude,longitude}=useLocalSearchParams<{latitude?:string;longitude?:string}>();
  return <SpotForm latitude={latitude} longitude={longitude}/>;
}
