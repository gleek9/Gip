import { TabBlurTarget } from '@/components/TabBlurContext';
import { MoreScreen } from '@/screens';

export default function MoreTabRoute() {
  return (
    <TabBlurTarget routeName="more">
      <MoreScreen />
    </TabBlurTarget>
  );
}
