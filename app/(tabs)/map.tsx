import { TabBlurTarget } from '@/components/TabBlurContext';
import { MapScreen } from '@/screens';

export default function MapTabRoute() {
  return (
    <TabBlurTarget routeName="map">
      <MapScreen />
    </TabBlurTarget>
  );
}
