import { BlurView } from 'expo-blur';
import { Home, LayoutGrid, MapPin, Plus } from 'lucide-react-native';
import { useCallback, useEffect, useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  Vibration,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useTheme } from '@/hooks/useTheme';
import { useUiStore } from '@/store';
import type { FabSide } from '@/types';

import { useTabBlurTarget } from './TabBlurContext';

export interface BottomBarRoute {
  key: string;
  name: string;
}

export interface BottomBarProps {
  state: {
    index: number;
    routes: ReadonlyArray<BottomBarRoute>;
  };
  emitter: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented?: boolean };
  };
  navigateToTab: (routeKey: string) => void;
  insets: {
    bottom: number;
  };
}

interface TabItemConfig {
  routeName: string;
  label: string;
  icon: typeof Home;
}

const TABS: readonly TabItemConfig[] = [
  { routeName: 'index', label: 'Inicio', icon: Home },
  { routeName: 'map', label: 'Mapa', icon: MapPin },
  { routeName: 'more', label: 'Más', icon: LayoutGrid },
];

export const FLOATING_BAR_HEIGHT = 60;
const FLOATING_BAR_RADIUS = FLOATING_BAR_HEIGHT / 2;
const FLOATING_BAR_HORIZONTAL_MARGIN = 16;
const FAB_SIZE = 58;
const FAB_SIDE_MARGIN = 20;
const FAB_GAP_ABOVE_BAR = 14;
const FAB_HOLD_TO_MOVE_MS = 2000;

function triggerLightHaptic(): void {
  try {
    Vibration.vibrate(25);
  } catch {
    // Dispositivo sin vibración o permiso no disponible.
  }
}

export function BottomBar({
  state,
  emitter,
  navigateToTab,
  insets,
}: BottomBarProps) {
  const theme = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const fabSide = useUiStore((s) => s.fabSide);
  const setFabSide = useUiStore((s) => s.setFabSide);

  const activeRoute = state.routes[state.index];
  const { ref: blurTarget } = useTabBlurTarget(activeRoute?.name);
  const hasBlurTargetNode = Boolean(blurTarget?.current);

  const leftX = FAB_SIDE_MARGIN;
  const rightX = Math.max(FAB_SIDE_MARGIN, windowWidth - FAB_SIDE_MARGIN - FAB_SIZE);

  const translateX = useSharedValue(fabSide === 'left' ? leftX : rightX);
  const dragStartX = useSharedValue(fabSide === 'left' ? leftX : rightX);
  const isDragging = useSharedValue(false);
  const darkOverlayOpacity = useSharedValue(0);
  const fabScale = useSharedValue(1);
  const guidesOpacity = useSharedValue(0);

  useEffect(() => {
    if (!isDragging.value) {
      const target = fabSide === 'left' ? leftX : rightX;
      translateX.value = withSpring(target, { damping: 20, stiffness: 220 });
    }
  }, [fabSide, leftX, rightX, isDragging, translateX]);

  const handleOpenQuickAdd = useCallback(() => {
    openQuickAdd(null);
  }, [openQuickAdd]);

  const handleCommitSide = useCallback(
    (side: FabSide) => {
      if (side !== fabSide) {
        setFabSide(side);
      }
    },
    [fabSide, setFabSide]
  );

  const fabGesture = useMemo(() => {
    const pan = Gesture.Pan()
      .activateAfterLongPress(FAB_HOLD_TO_MOVE_MS)
      .onStart(() => {
        isDragging.value = true;
        dragStartX.value = translateX.value;
        darkOverlayOpacity.value = withTiming(0.26, { duration: 160 });
        fabScale.value = withSpring(1.09, { damping: 14, stiffness: 220 });
        guidesOpacity.value = withTiming(1, { duration: 160 });
        scheduleOnRN(triggerLightHaptic);
      })
      .onUpdate((event) => {
        const nextX = dragStartX.value + event.translationX;
        translateX.value = Math.min(Math.max(nextX, leftX), rightX);
      })
      .onEnd(() => {
        const center = translateX.value + FAB_SIZE / 2;
        const nextSide: FabSide = center < windowWidth / 2 ? 'left' : 'right';
        const targetX = nextSide === 'left' ? leftX : rightX;
        translateX.value = withSpring(targetX, { damping: 18, stiffness: 220 });
        scheduleOnRN(handleCommitSide, nextSide);
      })
      .onFinalize(() => {
        isDragging.value = false;
        darkOverlayOpacity.value = withTiming(0, { duration: 160 });
        fabScale.value = withSpring(1, { damping: 18, stiffness: 220 });
        guidesOpacity.value = withTiming(0, { duration: 160 });
      });

    const tap = Gesture.Tap()
      .maxDuration(FAB_HOLD_TO_MOVE_MS - 120)
      .onStart(() => {
        fabScale.value = withTiming(0.95, { duration: 80 });
      })
      .onEnd((_event, success) => {
        if (success) {
          scheduleOnRN(handleOpenQuickAdd);
        }
      })
      .onFinalize(() => {
        if (!isDragging.value) {
          fabScale.value = withSpring(1, { damping: 18, stiffness: 220 });
        }
      });

    return Gesture.Race(pan, tap);
  }, [
    darkOverlayOpacity,
    dragStartX,
    fabScale,
    guidesOpacity,
    handleCommitSide,
    handleOpenQuickAdd,
    isDragging,
    leftX,
    rightX,
    translateX,
    windowWidth,
  ]);

  const fabAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { scale: fabScale.value },
    ],
  }));

  const darkenAnimatedStyle = useAnimatedStyle(() => ({
    opacity: darkOverlayOpacity.value,
  }));

  const guidesAnimatedStyle = useAnimatedStyle(() => ({
    opacity: guidesOpacity.value,
  }));

  const handleTabPress = (routeName: string) => {
    const targetRoute = state.routes.find((route) => route.name === routeName);
    if (!targetRoute) {
      return;
    }

    const isFocused = activeRoute?.key === targetRoute.key;
    const event = emitter.emit({
      type: 'tabPress',
      target: targetRoute.key,
      canPreventDefault: true,
    });

    if (!isFocused && !event.defaultPrevented) {
      navigateToTab(targetRoute.key);
    }
  };

  const inactiveColor = theme.isDark ? '#E7E2DC' : '#3C3731';

  const renderTabButton = (item: TabItemConfig) => {
    const isFocused = activeRoute?.name === item.routeName;
    const Icon = item.icon;
    const color = isFocused ? theme.colors.primaryText : inactiveColor;

    return (
      <Pressable
        key={item.routeName}
        onPress={() => handleTabPress(item.routeName)}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={item.label}
        style={({ pressed }) => [
          styles.tabItem,
          {
            backgroundColor: isFocused
              ? pressed
                ? theme.colors.primaryPressed
                : theme.colors.primary
              : pressed
                ? theme.isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(31, 29, 26, 0.06)'
                : 'transparent',
            borderRadius: theme.radii.full,
          },
        ]}
      >
        <Icon size={17} color={color} strokeWidth={isFocused ? 2.25 : 2} />
        <Text
          style={[
            styles.tabLabel,
            {
              color,
              fontFamily: isFocused
                ? 'PlusJakartaSans_700Bold'
                : 'PlusJakartaSans_600SemiBold',
            },
          ]}
          numberOfLines={1}
        >
          {item.label}
        </Text>
      </Pressable>
    );
  };

  const bottomOffset = Math.max(insets.bottom, 12);
  const fabBottom = bottomOffset + FLOATING_BAR_HEIGHT + FAB_GAP_ABOVE_BAR;

  const glassScrimColor = theme.isDark
    ? 'rgba(24, 21, 18, 0.62)'
    : 'rgba(255, 255, 255, 0.64)';

  const glassBorderColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.14)'
    : 'rgba(255, 255, 255, 0.78)';

  return (
    <View pointerEvents="box-none" style={styles.outer}>
      {/* Guías visuales izquierda / derecha visibles solo al mover el FAB */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dropGuide,
          guidesAnimatedStyle,
          {
            bottom: fabBottom,
            left: leftX,
            borderColor: theme.colors.primary,
            backgroundColor: theme.colors.primarySoft,
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dropGuide,
          guidesAnimatedStyle,
          {
            bottom: fabBottom,
            right: FAB_SIDE_MARGIN,
            borderColor: theme.colors.primary,
            backgroundColor: theme.colors.primarySoft,
          },
        ]}
      />

      {/* Botón circular + deslizable tras 2 segundos */}
      <GestureDetector gesture={fabGesture}>
        <Animated.View
          accessible
          accessibilityRole="button"
          accessibilityLabel="Agregar producto"
          accessibilityHint="Toca para registrar un producto, o mantén presionado 2 segundos para mover el botón a la izquierda o derecha"
          style={[
            styles.fab,
            theme.shadows.fab,
            fabAnimatedStyle,
            {
              bottom: fabBottom,
              backgroundColor: theme.colors.primary,
              borderRadius: FAB_SIZE / 2,
            },
          ]}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fabDarkOverlay,
              darkenAnimatedStyle,
              { borderRadius: FAB_SIZE / 2 },
            ]}
          />
          <Plus size={27} color={theme.colors.primaryText} strokeWidth={2.6} />
        </Animated.View>
      </GestureDetector>

      {/* Menú inferior pill translúcido con blur alto */}
      <View
        style={[
          styles.pillShadow,
          theme.shadows.md,
          {
            bottom: bottomOffset,
            left: FLOATING_BAR_HORIZONTAL_MARGIN,
            right: FLOATING_BAR_HORIZONTAL_MARGIN,
            borderRadius: FLOATING_BAR_RADIUS,
          },
        ]}
      >
        <View
          style={[
            styles.pillClip,
            {
              borderRadius: FLOATING_BAR_RADIUS,
              borderColor: glassBorderColor,
            },
          ]}
        >
          <BlurView
            key={`${activeRoute?.name ?? 'tab'}-${hasBlurTargetNode ? 'ready' : 'init'}`}
            blurTarget={blurTarget}
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={92}
            blurReductionFactor={2}
            tint={theme.isDark ? 'dark' : 'light'}
            style={[
              styles.blurView,
              {
                borderRadius: FLOATING_BAR_RADIUS,
              },
            ]}
          >
            <View
              accessibilityRole="tablist"
              accessibilityLabel="Navegación principal"
              style={[
                styles.row,
                {
                  backgroundColor: glassScrimColor,
                },
              ]}
            >
              {TABS.map(renderTabButton)}
            </View>
          </BlurView>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    pointerEvents: 'box-none',
  },
  pillShadow: {
    position: 'absolute',
    height: FLOATING_BAR_HEIGHT,
  },
  pillClip: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 1,
  },
  blurView: {
    flex: 1,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  tabLabel: {
    fontSize: 13.5,
    lineHeight: 18,
    letterSpacing: -0.1,
    flexShrink: 1,
  },
  dropGuide: {
    position: 'absolute',
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    zIndex: 8,
  },
  fab: {
    position: 'absolute',
    left: 0,
    width: FAB_SIZE,
    height: FAB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 10,
  },
  fabDarkOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#000000',
  },
});
