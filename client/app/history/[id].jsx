import { useLocalSearchParams } from 'expo-router';
import HistoryScreen from '../../src/HistoryScreen';

export default function HistoryWorkout() {
  return <HistoryScreen id={useLocalSearchParams().id} />;
}
