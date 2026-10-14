import { useLocalSearchParams } from 'expo-router';
import { SpotForm } from '../../../features/spots/SpotForm';
import { useSpots } from '../../../features/spots/useSpots';
import { ErrorState, LoadingState, Screen } from '../../../components/ui';
export default function EditSpot() {
  const {id}=useLocalSearchParams<{id:string}>();
  const {spots,loading,error,retry}=useSpots(); const spot=spots.find(s=>s.id===id);
  if(loading) return <Screen><LoadingState/></Screen>;
  if(error || !spot) return <Screen><ErrorState message={error || 'No se encuentra esta ola.'} retry={retry}/></Screen>;
  return <SpotForm key={spot.id} spot={spot}/>;
}
