import { useLocalSearchParams } from 'expo-router';
import { ObservationForm } from '../../../features/observations/ObservationForm';
import { useObservation } from '../../../features/observations/useObservations';
import { ErrorState, LoadingState, Screen } from '../../../components/ui';
export default function EditObservation() {
  const {id}=useLocalSearchParams<{id:string}>();const {record,loading,error,retry}=useObservation(id);
  if(loading)return <Screen><LoadingState/></Screen>;
  if(error || !record)return <Screen><ErrorState message={error || 'Este registro ya no está disponible.'} retry={retry}/></Screen>;
  return <ObservationForm key={record.observation.updatedAt} spotId={record.observation.spotId} spotName="Editar jornada" record={record}/>;
}
