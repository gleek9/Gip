import { useLocalSearchParams } from 'expo-router';

import { PlaceDetailScreen } from '@/screens';

export default function PlaceDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = params.id;
  const placeId = Array.isArray(rawId) ? (rawId[0] ?? '') : (rawId ?? '');

  return <PlaceDetailScreen placeId={placeId} />;
}
