import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  MapPin,
  Pencil,
  Plus,
  Store,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  EmptyState,
  PlaceEditSheet,
  ProductCard,
  ProductEditSheet,
} from '@/components';
import { useLocation } from '@/hooks/useLocation';
import { useTheme } from '@/hooks/useTheme';
import { useDataStore, useUiStore } from '@/store';
import type { Product } from '@/types';
import { calculateDistanceMeters, formatDistance } from '@/utils';

export interface PlaceDetailScreenProps {
  placeId: string;
}

const EMPTY_PRODUCTS: Product[] = [];

export function PlaceDetailScreen({ placeId }: PlaceDetailScreenProps) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const location = useLocation();

  const openQuickAdd = useUiStore((s) => s.openQuickAdd);
  const place = useDataStore((s) =>
    s.places.find((item) => item.id === placeId),
  );
  const products = useDataStore(
    (s) => s.productsByPlace[placeId] ?? EMPTY_PRODUCTS,
  );
  const loadProductsForPlace = useDataStore((s) => s.loadProductsForPlace);
  const refreshPlaces = useDataStore((s) => s.refreshPlaces);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isPlaceEditOpen, setIsPlaceEditOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const editingProduct = useMemo(
    () =>
      editingProductId
        ? products.find((item) => item.id === editingProductId) ?? null
        : null,
    [editingProductId, products],
  );

  useEffect(() => {
    let active = true;
    setIsInitialLoading(true);
    void loadProductsForPlace(placeId)
      .catch(() => {
        // Error already tracked in store
      })
      .finally(() => {
        if (active) {
          setIsInitialLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [loadProductsForPlace, placeId]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refreshPlaces(), loadProductsForPlace(placeId)]);
    } catch {
      // Error already tracked in store
    } finally {
      setIsRefreshing(false);
    }
  }, [loadProductsForPlace, placeId, refreshPlaces]);

  const handleOpenProduct = useCallback((product: Product) => {
    setEditingProductId(product.id);
  }, []);

  const handleCloseProductEdit = useCallback(() => {
    setEditingProductId(null);
  }, []);

  const handleGoBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  }, [router]);

  const handlePlaceDeleted = handleGoBack;

  const distanceLabel = useMemo(() => {
    if (
      !place ||
      place.latitude === null ||
      place.longitude === null ||
      !location.coords
    ) {
      return null;
    }
    const meters = calculateDistanceMeters(location.coords, {
      latitude: place.latitude,
      longitude: place.longitude,
    });
    return formatDistance(meters);
  }, [location.coords, place]);

  const renderProductItem: ListRenderItem<Product> = useCallback(
    ({ item, index }) => (
      <View style={styles.masonryItem}>
        <ProductCard
          product={item}
          index={index}
          onPress={handleOpenProduct}
        />
      </View>
    ),
    [handleOpenProduct],
  );

  const keyExtractor = useCallback((item: Product) => item.id, []);

  const priceSummary = useMemo(() => {
    let downCount = 0;
    let upCount = 0;

    for (const item of products) {
      if (
        item.previousPrice === null ||
        !Number.isFinite(item.previousPrice) ||
        !Number.isFinite(item.currentPrice) ||
        item.previousPrice === item.currentPrice
      ) {
        continue;
      }
      if (item.currentPrice < item.previousPrice) {
        downCount += 1;
      } else {
        upCount += 1;
      }
    }

    return { downCount, upCount };
  }, [products]);

  const renderPriceSummaryHeader = useCallback(() => {
    const { downCount, upCount } = priceSummary;
    if (downCount === 0 && upCount === 0) {
      return null;
    }

    return (
      <View
        style={[
          styles.summaryBar,
          {
            marginHorizontal: 6,
            marginBottom: 12,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary },
          ]}
        >
          Desde tu última actualización:
        </Text>

        <View style={styles.summaryPills}>
          {downCount > 0 ? (
            <View
              style={[
                styles.summaryPill,
                {
                  backgroundColor: theme.colors.priceDownBg,
                  borderColor: theme.isDark
                    ? 'rgba(74, 222, 128, 0.28)'
                    : 'rgba(21, 128, 61, 0.20)',
                  borderRadius: theme.radii.full,
                },
              ]}
            >
              <TrendingDown
                size={12}
                color={theme.colors.priceDown}
                strokeWidth={2.4}
              />
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.priceDown,
                    fontFamily: 'PlusJakartaSans_700Bold',
                  },
                ]}
              >
                {downCount === 1 ? '1 bajó' : `${downCount} bajaron`}
              </Text>
            </View>
          ) : null}

          {upCount > 0 ? (
            <View
              style={[
                styles.summaryPill,
                {
                  backgroundColor: theme.colors.priceUpBg,
                  borderColor: theme.isDark
                    ? 'rgba(252, 165, 165, 0.28)'
                    : 'rgba(185, 28, 28, 0.18)',
                  borderRadius: theme.radii.full,
                },
              ]}
            >
              <TrendingUp
                size={12}
                color={theme.colors.priceUp}
                strokeWidth={2.4}
              />
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.priceUp,
                    fontFamily: 'PlusJakartaSans_700Bold',
                  },
                ]}
              >
                {upCount === 1 ? '1 subió' : `${upCount} subieron`}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  }, [priceSummary, theme]);

  const title = place?.name ?? 'Detalle del lugar';
  const productCountLabel =
    products.length === 1
      ? '1 producto'
      : `${products.length} productos`;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }]}
    >
      {/* Header del lugar */}
      <View
        style={[
          styles.header,
          {
            borderBottomColor: theme.colors.border,
            paddingHorizontal: theme.spacing.sm,
            paddingVertical: theme.spacing.sm,
          },
        ]}
      >
        <Pressable
          onPress={handleGoBack}
          accessibilityRole="button"
          accessibilityLabel="Regresar"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: pressed
                ? theme.colors.surfaceMuted
                : 'transparent',
              borderRadius: theme.radii.full,
            },
          ]}
        >
          <ArrowLeft
            size={22}
            color={theme.colors.textPrimary}
            strokeWidth={2.2}
          />
        </Pressable>

        <View style={styles.headerText}>
          <Text
            style={[
              theme.typography.heading,
              { color: theme.colors.textPrimary },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>

          <View style={styles.metaRow}>
            {place?.addressReference ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, flexShrink: 1 },
                ]}
                numberOfLines={1}
              >
                {place.addressReference} · {productCountLabel}
              </Text>
            ) : (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
                numberOfLines={1}
              >
                {productCountLabel}
              </Text>
            )}

            {distanceLabel ? (
              <View
                style={[
                  styles.distancePill,
                  {
                    backgroundColor: theme.colors.surfaceMuted,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radii.full,
                  },
                ]}
              >
                <MapPin
                  size={11}
                  color={theme.colors.primary}
                  strokeWidth={2.2}
                />
                <Text
                  style={[
                    theme.typography.caption,
                    {
                      color: theme.colors.textPrimary,
                      fontWeight: '600',
                    },
                  ]}
                >
                  {distanceLabel}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {place ? (
          <Pressable
            onPress={() => setIsPlaceEditOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Editar lugar"
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: pressed
                  ? theme.colors.border
                  : theme.colors.surfaceMuted,
                borderRadius: theme.radii.full,
              },
            ]}
          >
            <Pencil
              size={19}
              color={theme.colors.textPrimary}
              strokeWidth={2}
            />
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => openQuickAdd(place ? placeId : null)}
          accessibilityRole="button"
          accessibilityLabel="Agregar producto a este lugar"
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: pressed
                ? theme.colors.primaryPressed
                : theme.colors.primary,
              borderRadius: theme.radii.full,
            },
          ]}
        >
          <Plus size={22} color={theme.colors.primaryText} strokeWidth={2.4} />
        </Pressable>
      </View>

      {/* Contenido Masonry */}
      <View style={styles.content}>
        {isInitialLoading && products.length === 0 ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.textSecondary },
              ]}
            >
              Cargando productos...
            </Text>
          </View>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Store}
            title={
              place ? 'Aún no hay productos aquí' : 'Lugar no encontrado'
            }
            description={
              place
                ? 'Registra el primer producto con su precio y unidad para empezar a llevar el historial.'
                : 'No encontramos información para este lugar. Puedes regresar o registrar un producto nuevo.'
            }
            actionLabel={place ? 'Agregar producto' : 'Regresar'}
            onAction={
              place
                ? () => openQuickAdd(placeId)
                : () => handlePlaceDeleted()
            }
          />
        ) : (
          <FlashList
            data={products}
            masonry
            numColumns={2}
            optimizeItemArrangement
            keyExtractor={keyExtractor}
            renderItem={renderProductItem}
            ListHeaderComponent={renderPriceSummaryHeader}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: theme.spacing.md - 6,
              paddingTop: theme.spacing.md,
              paddingBottom: Math.max(insets.bottom, theme.spacing.xl) + 24,
            }}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={() => {
                  void handleRefresh();
                }}
                tintColor={theme.colors.primary}
                colors={[theme.colors.primary]}
                progressBackgroundColor={theme.colors.surfaceElevated}
              />
            }
          />
        )}
      </View>

      <PlaceEditSheet
        place={place ?? null}
        visible={isPlaceEditOpen && Boolean(place)}
        onClose={() => setIsPlaceEditOpen(false)}
        onDeleted={handlePlaceDeleted}
      />

      <ProductEditSheet
        product={editingProduct}
        visible={Boolean(editingProduct)}
        onClose={handleCloseProductEdit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flex: 1,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  masonryItem: {
    flex: 1,
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  summaryBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
});
