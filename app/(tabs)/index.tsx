import { TabBlurTarget } from '@/components/TabBlurContext';
import { HomeScreen } from '@/screens';

export default function HomeTabRoute() {
  return (
    <TabBlurTarget routeName="index">
      <HomeScreen />
    </TabBlurTarget>
  );
}
