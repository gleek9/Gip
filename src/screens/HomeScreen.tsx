import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  Clock,
  MapPinOff,
  Navigation,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard, EmptyState } from '@/components';
import { searchPlaceIdsByQuery } from '@/db/products';
import { useLocation } from '@/hooks/useLocation';
import { useTheme } from '@/hooks/useTheme';
import { useDataStore, useUiStore } from '@/store';
import type { PlaceWithMeta } from '@/types';
import { sortPlacesByNearest } from '@/utils';

const SEARCH_DEBOUNCE_MS = 180;
const GIP_LOGO = require('../../assets/gip-logo-sm.png');

interface PlaceListItem {
  place: PlaceWithMeta;
  distanceMeters: number | null;
}

type BentoRow =
  | { id: string; kind: 'featured'; item: PlaceListItem }
  | {
      id: string;
      kind: 'pair';
      left: PlaceListItem;
      right: PlaceListItem | null;
    };

function getRowKey(item: BentoRow): string {
  return item.id;
}

function getRowType(item: BentoRow): BentoRow['kind'] {
  return item.kind;
}

/**
 * Only the first (most recent / nearest) place spans full width; every place
 * below it is split evenly into 2-column rows.
 */
function buildBentoRows(items: readonly PlaceListItem[]): BentoRow[] {
  const rows: BentoRow[] = [];
  const firstItem = items[0];
  if (!firstItem) {
    return rows;
  }

  rows.push({
    id: `featured-${firstItem.place.id}`,
    kind: 'featured',
    item: firstItem,
  });

  for (let index = 1; index < items.length; index += 2) {
    const leftItem = items[index];
    if (!leftItem) {
      break;
    }
    const rightItem = items[index + 1] ?? null;

    rows.push({
      id: rightItem
        ? `pair-${leftItem.place.id}-${rightItem.place.id}`
        : `pair-${leftItem.place.id}-solo`,
      kind: 'pair',
      left: leftItem,
      right: rightItem,
    });
  }

  return rows;
}

function formatPlacesSubtitle(count: number): string {
  if (count === 0) {
    return 'Tus proveedores y precios, siempre sin conexión';
  }
  return count === 1 ? '1 lugar guardado' : `${count} lugares guardados`;
}

export function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const {
    coords,
    status,
    isLoading: isLocationLoading,
    isDenied,
    error: locationError,
    refreshLocation,
    requestPermissionAndLocate,
    openAppSettings,
  } = useLocation();

  const isInitialized = useDataStore((s) => s.isInitialized);
  const isLoading = useDataStore((s) => s.isLoading);
  const initError = useDataStore((s) => s.initError);
  const operationError = useDataStore((s) => s.operationError);
  const clearOperationError = useDataStore((s) => s.clearOperationError);
  const places = useDataStore((s) => s.places);
  const sortMode = useDataStore((s) => s.sortMode);
  const setSortMode = useDataStore((s) => s.setSortMode);
  const init = useDataStore((s) => s.init);
  const refreshPlaces = useDataStore((s) => s.refreshPlaces);
  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const userName = useUiStore((s) => s.userName);
  const privacyNoteDismissed = useUiStore((s) => s.privacyNoteDismissed);
  const dismissPrivacyNote = useUiStore((s) => s.dismissPrivacyNote);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchedIds, setMatchedIds] = useState<string[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const trimmedQuery = searchQuery.trim();
  const trimmedUserName = userName.trim();
  const greetingText =
    trimmedUserName.length > 0 ? `¡Hola, ${trimmedUserName}!` : '¡Hola!';

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (
        nextState === 'active' &&
        sortMode === 'nearest' &&
        status !== Location.PermissionStatus.GRANTED
      ) {
        void refreshLocation();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [sortMode, status, refreshLocation]);

  useEffect(() => {
    if (trimmedQuery.length === 0) {
      setMatchedIds(null);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    const timer = setTimeout(() => {
      searchPlaceIdsByQuery(trimmedQuery)
        .then((ids) => {
          if (!cancelled) {
            setMatchedIds(ids);
            setIsSearching(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            const lowerQuery = trimmedQuery.toLowerCase();
            const fallbackIds = places
              .filter(
                (place) =>
                  place.name.toLowerCase().includes(lowerQuery) ||
                  (place.addressReference?.toLowerCase().includes(lowerQuery) ??
                    false)
              )
              .map((place) => place.id);
            setMatchedIds(fallbackIds);
            setIsSearching(false);
          }
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [trimmedQuery, places]);

  const filteredPlaces = useMemo<PlaceWithMeta[]>(() => {
    if (trimmedQuery.length === 0 || matchedIds === null) {
      return places;
    }
    const idSet = new Set(matchedIds);
    return places.filter((place) => idSet.has(place.id));
  }, [places, trimmedQuery, matchedIds]);

  const orderedItems = useMemo<PlaceListItem[]>(() => {
    if (sortMode === 'nearest' && coords) {
      return sortPlacesByNearest(filteredPlaces, coords).map(
        ({ distanceMeters, ...place }) => ({
          place,
          distanceMeters,
        })
      );
    }

    return filteredPlaces.map((place) => ({
      place,
      distanceMeters: null,
    }));
  }, [filteredPlaces, sortMode, coords]);

  const rows = useMemo<BentoRow[]>(
    () => buildBentoRows(orderedItems),
    [orderedItems]
  );

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    setMatchedIds(null);
    setIsSearching(false);
  }, []);

  const handleSelectRecent = useCallback(() => {
    setSortMode('recent');
  }, [setSortMode]);

  const handleSelectNearest = useCallback(() => {
    setSortMode('nearest');
    if (status === Location.PermissionStatus.GRANTED) {
      void refreshLocation();
    } else {
      void requestPermissionAndLocate();
    }
  }, [setSortMode, status, refreshLocation, requestPermissionAndLocate]);

  const handleRetryLocation = useCallback(() => {
    if (status === Location.PermissionStatus.GRANTED) {
      void refreshLocation();
    } else {
      void requestPermissionAndLocate();
    }
  }, [status, refreshLocation, requestPermissionAndLocate]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const tasks: Promise<unknown>[] = [refreshPlaces()];
      if (sortMode === 'nearest') {
        tasks.push(refreshLocation());
      }
      await Promise.all(tasks);
    } catch {
      // El store ya expone errores no bloqueantes si falla el refresco
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshPlaces, sortMode, refreshLocation]);

  const handlePressPlace = useCallback(
    (placeId: string) => {
      router.push(`/place/${placeId}`);
    },
    [router]
  );

  const renderRow: ListRenderItem<BentoRow> = useCallback(
    ({ item }) => {
      if (item.kind === 'featured') {
        return (
          <View style={{ marginBottom: theme.spacing.md }}>
            <BentoCard
              place={item.item.place}
              distanceMeters={item.item.distanceMeters}
              variant="featured"
              onPress={handlePressPlace}
            />
          </View>
        );
      }

      return (
        <View
          style={[
            styles.pairRow,
            {
              gap: theme.spacing.md,
              marginBottom: theme.spacing.md,
            },
          ]}
        >
          <View style={styles.pairCell}>
            <BentoCard
              place={item.left.place}
              distanceMeters={item.left.distanceMeters}
              variant="compact"
              onPress={handlePressPlace}
            />
          </View>
          <View style={styles.pairCell}>
            {item.right ? (
              <BentoCard
                place={item.right.place}
                distanceMeters={item.right.distanceMeters}
                variant="compact"
                onPress={handlePressPlace}
              />
            ) : null}
          </View>
        </View>
      );
    },
    [handlePressPlace, theme.spacing.md]
  );

  const renderOperationErrorBanner = () => {
    if (!operationError) {
      return null;
    }

    return (
      <View
        accessibilityRole="alert"
        style={[
          styles.operationBanner,
          {
            backgroundColor: theme.colors.dangerBg,
            borderColor: theme.colors.danger,
            borderRadius: theme.radii.card,
            marginHorizontal: theme.spacing.lg,
            marginBottom: theme.spacing.md,
            paddingLeft: theme.spacing.md,
            paddingRight: theme.spacing.xs,
            paddingVertical: theme.spacing.xs,
          },
        ]}
      >
        <AlertCircle
          size={16}
          color={theme.colors.danger}
          strokeWidth={2}
        />
        <Text
          style={[
            theme.typography.caption,
            styles.bannerText,
            { color: theme.colors.danger },
          ]}
        >
          {operationError}
        </Text>
        <Pressable
          onPress={clearOperationError}
          accessibilityRole="button"
          accessibilityLabel="Cerrar aviso"
          style={({ pressed }) => [
            styles.dismissButton,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <X size={16} color={theme.colors.danger} strokeWidth={2.2} />
        </Pressable>
      </View>
    );
  };

  const renderLocationBanner = () => {
    if (sortMode !== 'nearest') {
      return null;
    }

    if (isLocationLoading && !coords) {
      return (
        <View
          accessibilityLiveRegion="polite"
          style={[
            styles.banner,
            {
              backgroundColor: theme.colors.surfaceMuted,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
              marginHorizontal: theme.spacing.lg,
              marginBottom: theme.spacing.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            },
          ]}
        >
          <View style={styles.bannerRow}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text
              style={[
                theme.typography.caption,
                styles.bannerText,
                { color: theme.colors.textSecondary },
              ]}
            >
              Buscando tu ubicación...
            </Text>
          </View>
        </View>
      );
    }

    if (isDenied) {
      return (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
              marginHorizontal: theme.spacing.lg,
              marginBottom: theme.spacing.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            },
          ]}
        >
          <View style={styles.bannerRow}>
            <MapPinOff
              size={16}
              color={theme.colors.danger}
              strokeWidth={2}
            />
            <Text
              style={[
                theme.typography.caption,
                styles.bannerText,
                { color: theme.colors.textSecondary },
              ]}
            >
              Permiso de ubicación denegado. Los lugares se muestran sin orden por cercanía.
            </Text>
          </View>
          <View style={[styles.bannerActions, { gap: theme.spacing.sm }]}>
            <Pressable
              onPress={() => {
                void openAppSettings();
              }}
              accessibilityRole="button"
              accessibilityLabel="Abrir ajustes de ubicación"
              style={({ pressed }) => [
                styles.bannerButton,
                {
                  backgroundColor: pressed
                    ? theme.colors.primaryPressed
                    : theme.colors.primary,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.primaryText, fontWeight: '600' },
                ]}
              >
                Abrir ajustes
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSelectRecent}
              accessibilityRole="button"
              accessibilityLabel="Volver a ordenar por más recientes"
              style={({ pressed }) => [
                styles.bannerButton,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textPrimary, fontWeight: '600' },
                ]}
              >
                Volver a recientes
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }

    if (locationError) {
      return (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
              marginHorizontal: theme.spacing.lg,
              marginBottom: theme.spacing.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
            },
          ]}
        >
          <View style={styles.bannerRow}>
            <AlertCircle
              size={16}
              color={theme.colors.danger}
              strokeWidth={2}
            />
            <Text
              style={[
                theme.typography.caption,
                styles.bannerText,
                { color: theme.colors.textSecondary },
              ]}
            >
              {locationError}
            </Text>
          </View>
          <View style={styles.bannerActions}>
            <Pressable
              onPress={handleRetryLocation}
              accessibilityRole="button"
              accessibilityLabel="Reintentar obtener ubicación"
              style={({ pressed }) => [
                styles.bannerButton,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <RefreshCw
                size={14}
                color={theme.colors.primary}
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.textPrimary,
                    fontWeight: '600',
                    marginLeft: theme.spacing.xs,
                  },
                ]}
              >
                Reintentar
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return null;
  };

  const renderContent = () => {
    if (initError) {
      return (
        <View style={styles.centerContent}>
          <EmptyState
            icon={
              <AlertCircle
                size={32}
                color={theme.colors.danger}
                strokeWidth={1.8}
              />
            }
            title="No pudimos cargar tus datos"
            description={initError}
            actionLabel="Reintentar"
            onAction={() => {
              void init();
            }}
          />
        </View>
      );
    }

    if (!isInitialized || isLoading) {
      return (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text
            style={[
              theme.typography.body,
              {
                color: theme.colors.textSecondary,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            Preparando tu base de datos local...
          </Text>
        </View>
      );
    }

    if (places.length === 0) {
      return (
        <View style={styles.centerContent}>
          <EmptyState
            icon={Store}
            title="Aún no tienes lugares guardados"
            description="Toca el botón flotante + para registrar tu primer proveedor, producto y precio sin necesidad de internet."
            actionLabel="Registrar primer producto"
            onAction={() => openQuickAdd(null)}
          />
        </View>
      );
    }

    if (
      trimmedQuery.length > 0 &&
      !isSearching &&
      matchedIds !== null &&
      filteredPlaces.length === 0
    ) {
      return (
        <View style={styles.centerContent}>
          <EmptyState
            icon={Search}
            title="No encontramos resultados"
            description={`No hay locales ni productos que coincidan con "${trimmedQuery}".`}
            actionLabel="Limpiar búsqueda"
            onAction={handleClearSearch}
          />
        </View>
      );
    }

    const renderPrivacyNote = () => {
      if (privacyNoteDismissed || trimmedQuery.length > 0) {
        return null;
      }

      return (
        <View
          accessibilityRole="summary"
          style={[
            styles.privacyCard,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.isDark
                ? 'rgba(232, 93, 63, 0.30)'
                : 'rgba(232, 93, 63, 0.18)',
              borderRadius: theme.radii.card,
              marginBottom: theme.spacing.md,
              padding: theme.spacing.md,
            },
          ]}
        >
          <View style={styles.privacyTopRow}>
            <View
              style={[
                styles.privacyIconCircle,
                { backgroundColor: theme.colors.surface },
              ]}
            >
              <ShieldCheck
                size={18}
                color={theme.colors.primary}
                strokeWidth={2.2}
              />
            </View>
            <View style={styles.privacyTextCol}>
              <Text
                style={[
                  theme.typography.label,
                  {
                    color: theme.colors.textPrimary,
                    fontFamily: 'PlusJakartaSans_700Bold',
                  },
                ]}
              >
                Tus datos viven solo en tu teléfono
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.textSecondary,
                    marginTop: 2,
                    lineHeight: 17,
                  },
                ]}
              >
                GIP funciona en local: ningún registro se comparte ni se envía a
                servidores. Si quieres, puedes guardar copias manuales en Google
                Drive desde Más.
              </Text>
            </View>
            <Pressable
              onPress={dismissPrivacyNote}
              accessibilityRole="button"
              accessibilityLabel="Cerrar aviso de privacidad"
              hitSlop={6}
              style={({ pressed }) => [
                styles.privacyCloseButton,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <X
                size={16}
                color={theme.colors.textSecondary}
                strokeWidth={2.2}
              />
            </Pressable>
          </View>

          <View style={styles.privacyActionRow}>
            <Pressable
              onPress={dismissPrivacyNote}
              accessibilityRole="button"
              accessibilityLabel="Entendido, cerrar aviso de privacidad"
              style={({ pressed }) => [
                styles.privacyButton,
                {
                  backgroundColor: pressed
                    ? theme.colors.primaryPressed
                    : theme.colors.primary,
                  borderRadius: theme.radii.full,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.primaryText,
                    fontFamily: 'PlusJakartaSans_700Bold',
                  },
                ]}
              >
                Entendido
              </Text>
            </Pressable>
          </View>
        </View>
      );
    };

    return (
      <FlashList
        data={rows}
        renderItem={renderRow}
        keyExtractor={getRowKey}
        getItemType={getRowType}
        ListHeaderComponent={renderPrivacyNote}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshing={isRefreshing}
        onRefresh={() => {
          void handleRefresh();
        }}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.xs,
          paddingBottom: theme.spacing.xxxl + 148,
        }}
      />
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.sm,
            paddingBottom: theme.spacing.md,
          },
        ]}
      >
        <View style={styles.brandRow}>
          <Image
            source={GIP_LOGO}
            style={styles.brandLogo}
            resizeMode="contain"
            accessibilityLabel="GIP"
          />
        </View>

        <Text
          numberOfLines={1}
          style={[
            theme.typography.title,
            {
              color: theme.colors.textPrimary,
              marginTop: theme.spacing.sm,
            },
          ]}
        >
          {greetingText}
        </Text>
        <Text
          style={[
            theme.typography.caption,
            {
              color: theme.colors.textSecondary,
              marginTop: 2,
            },
          ]}
        >
          {formatPlacesSubtitle(places.length)}
        </Text>

        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.full,
              paddingLeft: theme.spacing.md + 2,
              paddingRight: searchQuery.length > 0 ? 4 : theme.spacing.md + 2,
              marginTop: theme.spacing.md,
            },
          ]}
        >
          <Search
            size={18}
            color={theme.colors.textTertiary}
            strokeWidth={2}
          />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Buscar local o producto..."
            placeholderTextColor={theme.colors.textTertiary}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Buscar local o producto"
            style={[
              theme.typography.body,
              styles.searchInput,
              {
                color: theme.colors.textPrimary,
                marginLeft: theme.spacing.sm,
              },
            ]}
          />
          {isSearching ? (
            <View style={styles.searchAction}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
            </View>
          ) : searchQuery.length > 0 ? (
            <Pressable
              onPress={handleClearSearch}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
              style={({ pressed }) => [
                styles.searchAction,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <X
                size={18}
                color={theme.colors.textSecondary}
                strokeWidth={2.2}
              />
            </Pressable>
          ) : null}
        </View>

        <View
          accessibilityRole="tablist"
          accessibilityLabel="Ordenar lugares"
          style={[
            styles.segmentedControl,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.full,
              padding: 4,
              marginTop: theme.spacing.md,
            },
          ]}
        >
          <Pressable
            onPress={handleSelectRecent}
            accessibilityRole="tab"
            accessibilityState={{ selected: sortMode === 'recent' }}
            accessibilityLabel="Ordenar por más recientes"
            style={({ pressed }) => [
              styles.segmentButton,
              {
                backgroundColor:
                  sortMode === 'recent' ? theme.colors.primary : 'transparent',
                borderRadius: theme.radii.full,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Clock
              size={16}
              color={
                sortMode === 'recent'
                  ? theme.colors.primaryText
                  : theme.colors.textSecondary
              }
              strokeWidth={2}
            />
            <Text
              numberOfLines={1}
              style={[
                theme.typography.label,
                styles.segmentLabel,
                {
                  color:
                    sortMode === 'recent'
                      ? theme.colors.primaryText
                      : theme.colors.textSecondary,
                  fontWeight: sortMode === 'recent' ? '600' : '500',
                  marginLeft: theme.spacing.xs,
                },
              ]}
            >
              Más recientes
            </Text>
          </Pressable>

          <Pressable
            onPress={handleSelectNearest}
            accessibilityRole="tab"
            accessibilityState={{ selected: sortMode === 'nearest' }}
            accessibilityLabel="Ordenar por más cercanos"
            style={({ pressed }) => [
              styles.segmentButton,
              {
                backgroundColor:
                  sortMode === 'nearest' ? theme.colors.primary : 'transparent',
                borderRadius: theme.radii.full,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Navigation
              size={16}
              color={
                sortMode === 'nearest'
                  ? theme.colors.primaryText
                  : theme.colors.textSecondary
              }
              strokeWidth={2}
            />
            <Text
              numberOfLines={1}
              style={[
                theme.typography.label,
                styles.segmentLabel,
                {
                  color:
                    sortMode === 'nearest'
                      ? theme.colors.primaryText
                      : theme.colors.textSecondary,
                  fontWeight: sortMode === 'nearest' ? '600' : '500',
                  marginLeft: theme.spacing.xs,
                },
              ]}
            >
              Más cercanos
            </Text>
          </Pressable>
        </View>
      </View>

      {renderOperationErrorBanner()}
      {renderLocationBanner()}

      <View style={styles.body}>{renderContent()}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexShrink: 0,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandLogo: {
    width: 82,
    height: 30,
  },
  searchContainer: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 8,
  },
  searchAction: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  segmentButton: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  segmentLabel: {
    flexShrink: 1,
  },
  operationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
  },
  dismissButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    borderWidth: 1,
    gap: 8,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerText: {
    flex: 1,
  },
  bannerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  bannerButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  pairCell: {
    flex: 1,
  },
  privacyCard: {
    borderWidth: 1,
  },
  privacyTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  privacyIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  privacyTextCol: {
    flex: 1,
    minWidth: 0,
  },
  privacyCloseButton: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
    marginRight: -4,
  },
  privacyActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  privacyButton: {
    minHeight: 34,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
