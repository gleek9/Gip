import { Tabs } from 'expo-router';

import { BottomBar } from '@/components';
import { TabBlurProvider } from '@/components/TabBlurContext';

export default function TabsLayout() {
  return (
    <TabBlurProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { position: 'absolute' },
        }}
        tabBar={(props) => <BottomBar {...props} />}
      >
        <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
        <Tabs.Screen name="map" options={{ title: 'Mapa' }} />
        <Tabs.Screen name="more" options={{ title: 'Más' }} />
      </Tabs>
    </TabBlurProvider>
  );
}
