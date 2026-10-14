import { useLocalSearchParams } from 'expo-router';
import { ObservationForm } from '../../features/observations/ObservationForm';
import { useSpots } from '../../features/spots/useSpots';
import { ErrorState, LoadingState, Screen } from '../../components/ui';
export default function NewObservation() {
  const {spotId}=useLocalSearchParams<{spotId:string}>();const {spots,loading,error,retry}=useSpots();
  const spot=spots.find(s=>s.id===spotId);
  if(loading)return <Screen><LoadingState/></Screen>;
  if(error || !spot)return <Screen><ErrorState message={error || 'No se encuentra esta ola.'} retry={retry}/></Screen>;
  return <ObservationForm spotId={spot.id} spotName={spot.name}/>;
}
