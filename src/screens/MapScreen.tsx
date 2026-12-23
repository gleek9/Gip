import {
  Camera,
  Map,
  Marker,
  UserLocation,
  type CameraRef,
  type LngLat,
} from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import {
  AlertCircle,
  ExternalLink,
  LocateFixed,
  MapPin,
  Navigation,
  WifiOff,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollageThumbnail } from '@/components/CollageThumbnail';
import { useLocation } from '@/hooks/useLocation';
import { useTheme } from '@/hooks/useTheme';
import { useDataStore, useUiStore } from '@/store';
import type { PlaceWithMeta } from '@/types';
import {
  calculateDistanceMeters,
  formatDistance,
  type Coordinates,
} from '@/utils';

type MappablePlace = PlaceWithMeta & {
  latitude: number;
  longitude: number;
};

const MAP_STYLE_LIGHT = 'https://tiles.openfreemap.org/styles/positron';
const MAP_STYLE_DARK = 'https://tiles.openfreemap.org/styles/dark';

/** Coordenadas por defecto en formato GeoJSON [longitude, latitude] (CDMX). */
const DEFAULT_CENTER: LngLat = [-99.1332, 19.4326];
const DEFAULT_ZOOM = 13;
const FOCUSED_ZOOM = 15;

/** Despeje inferior sobre la barra pill flotante (60) y el FAB circular `+` (14 + 58 + 14). */
const BOTTOM_FLOATING_CLEARANCE = 146;

function hasValidCoordinates(place: PlaceWithMeta): place is MappablePlace {
  return (
    place.latitude !== null &&
    place.longitude !== null &&
    Number.isFinite(place.latitude) &&
    Number.isFinite(place.longitude) &&
    place.latitude >= -90 &&
    place.latitude <= 90 &&
    place.longitude >= -180 &&
    place.longitude <= 180
  );
}

function toLngLat(coords: Coordinates): LngLat {
  return [coords.longitude, coords.latitude];
}

function formatProductCount(count: number): string {
  if (count === 0) return 'Sin productos';
  return count === 1 ? '1 producto' : `${count} productos`;
}

function formatMissingCoordsLabel(count: number): string {
  return count === 1
    ? '1 lugar sin ubicación GPS'
    : `${count} lugares sin ubicación GPS`;
}

async function openPlaceInExternalMap(place: MappablePlace): Promise<void> {
  const lat = place.latitude;
  const lng = place.longitude;
  const encodedName = encodeURIComponent(place.name);
  const geoUrl = `geo:${lat},${lng}?q=${lat},${lng}(${encodedName})`;
  const webUrl = `https://maps.google.com/?q=${lat},${lng}`;

  try {
    const canOpenGeo = await Linking.canOpenURL(geoUrl);
    if (canOpenGeo) {
      await Linking.openURL(geoUrl);
      return;
    }
    await Linking.openURL(webUrl);
  } catch {
    Alert.alert(
      'No se pudo abrir el mapa',
      'Verifica que tengas una aplicación de mapas instalada o conexión a internet.'
    );
  }
}

export function MapScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const places = useDataStore((s) => s.places);
  const fabSide = useUiStore((s) => s.fabSide);
  const bottomBarOffset = Math.max(insets.bottom, 12);
  const isFabLeft = fabSide === 'left';
  const {
    coords,
    status,
    isLoading,
    isDenied,
    canAskAgain,
    requestPermissionAndLocate,
    refreshLocation,
    openAppSettings,
  } = useLocation();

  const cameraRef = useRef<CameraRef | null>(null);
  const hasAutoCenteredRef = useRef(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [hasMapLoadError, setHasMapLoadError] = useState(false);

  const mapStyle = theme.isDark ? MAP_STYLE_DARK : MAP_STYLE_LIGHT;

  const { mappablePlaces, missingCoordsCount } = useMemo(() => {
    const valid: MappablePlace[] = [];
    let missing = 0;

    for (const place of places) {
      if (hasValidCoordinates(place)) {
        valid.push(place);
      } else {
        missing += 1;
      }
    }

    return { mappablePlaces: valid, missingCoordsCount: missing };
  }, [places]);

  const initialCenter = useMemo<LngLat>(() => {
    if (coords) {
      return toLngLat(coords);
    }

    const firstPlace = mappablePlaces[0];
    if (firstPlace) {
      return [firstPlace.longitude, firstPlace.latitude];
    }

    return DEFAULT_CENTER;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const easeToCenter = useCallback((center: LngLat, zoom?: number) => {
    try {
      cameraRef.current?.easeTo({
        center,
        ...(zoom !== undefined ? { zoom } : {}),
        duration: 500,
      });
    } catch {
      // Ignorar si la cámara nativa aún no está lista.
    }
  }, []);

  // Verifica permiso y ubicación silenciosamente al montar la pantalla.
  useEffect(() => {
    void refreshLocation();
  }, [refreshLocation]);

  // Centra suavemente en el usuario la primera vez que llegan coordenadas si no hay lugar seleccionado.
  useEffect(() => {
    if (coords && !hasAutoCenteredRef.current && selectedPlaceId === null) {
      hasAutoCenteredRef.current = true;
      easeToCenter(toLngLat(coords), DEFAULT_ZOOM);
    }
  }, [coords, selectedPlaceId, easeToCenter]);

  // Limpia la selección si el lugar fue eliminado o perdió sus coordenadas.
  useEffect(() => {
    if (selectedPlaceId === null) return;
    const stillExists = mappablePlaces.some((p) => p.id === selectedPlaceId);
    if (!stillExists) {
      setSelectedPlaceId(null);
    }
  }, [mappablePlaces, selectedPlaceId]);

  const selectedPlace = useMemo<MappablePlace | null>(() => {
    if (selectedPlaceId === null) return null;
    return mappablePlaces.find((p) => p.id === selectedPlaceId) ?? null;
  }, [mappablePlaces, selectedPlaceId]);

  const selectedDistanceText = useMemo<string | null>(() => {
    if (!selectedPlace || !coords) return null;
    const meters = calculateDistanceMeters(coords, {
      latitude: selectedPlace.latitude,
      longitude: selectedPlace.longitude,
    });
    return formatDistance(meters);
  }, [selectedPlace, coords]);

  const handleMarkerPress = useCallback(
    (place: MappablePlace) => {
      setSelectedPlaceId(place.id);
      easeToCenter([place.longitude, place.latitude], FOCUSED_ZOOM);
    },
    [easeToCenter]
  );

  const handleMapPress = useCallback(() => {
    setSelectedPlaceId(null);
  }, []);

  const handleMapLoadError = useCallback(() => {
    setHasMapLoadError(true);
  }, []);

  const handleMapLoadSuccess = useCallback(() => {
    setHasMapLoadError(false);
  }, []);

  const handleEnableLocation = useCallback(() => {
    if (canAskAgain) {
      void requestPermissionAndLocate().then((located) => {
        if (located) {
          hasAutoCenteredRef.current = true;
          easeToCenter(toLngLat(located), DEFAULT_ZOOM);
        }
      });
    } else {
      void openAppSettings();
    }
  }, [canAskAgain, requestPermissionAndLocate, openAppSettings, easeToCenter]);

  const handleMyLocationPress = useCallback(() => {
    if (status !== Location.PermissionStatus.GRANTED) {
      void requestPermissionAndLocate().then((located) => {
        if (located) {
          hasAutoCenteredRef.current = true;
          easeToCenter(toLngLat(located), DEFAULT_ZOOM);
        }
      });
      return;
    }

    if (coords) {
      easeToCenter(toLngLat(coords), DEFAULT_ZOOM);
      return;
    }

    void refreshLocation().then((located) => {
      if (located) {
        hasAutoCenteredRef.current = true;
        easeToCenter(toLngLat(located), DEFAULT_ZOOM);
      }
    });
  }, [status, coords, requestPermissionAndLocate, refreshLocation, easeToCenter]);

  const handleOpenPlace = useCallback((placeId: string) => {
    router.push(`/place/${placeId}`);
  }, []);

  const handleCloseCard = useCallback(() => {
    setSelectedPlaceId(null);
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Map
        style={styles.map}
        mapStyle={mapStyle}
        compass={false}
        scaleBar={false}
        logo={false}
        attribution
        attributionPosition={
          isFabLeft
            ? { bottom: bottomBarOffset + 68, right: 16 }
            : { bottom: bottomBarOffset + 68, left: 16 }
        }
        onPress={handleMapPress}
        onDidFailLoadingMap={handleMapLoadError}
        onDidFinishLoadingMap={handleMapLoadSuccess}
        onDidFinishLoadingStyle={handleMapLoadSuccess}
      >
        <Camera
          ref={cameraRef}
          initialViewState={{
            center: initialCenter,
            zoom: DEFAULT_ZOOM,
          }}
        />

        {status === Location.PermissionStatus.GRANTED ? (
          <UserLocation animated />
        ) : null}

        {mappablePlaces.map((place) => {
          const isSelected = place.id === selectedPlaceId;
          return (
            <Marker
              key={place.id}
              id={place.id}
              lngLat={[place.longitude, place.latitude]}
              anchor="center"
              onPress={(event) => {
                event.stopPropagation?.();
                handleMarkerPress(place);
              }}
            >
              <View
                accessibilityRole="button"
                accessibilityLabel={place.name}
                style={[
                  styles.pin,
                  theme.shadows.md,
                  isSelected ? styles.pinSelected : undefined,
                  {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.surface,
                  },
                ]}
              >
                <MapPin
                  size={isSelected ? 18 : 14}
                  color={theme.colors.primaryText}
                  strokeWidth={2.4}
                />
              </View>
            </Marker>
          );
        })}
      </Map>

      {/* Avisos discretos superiores (no bloqueantes) */}
      <SafeAreaView
        edges={['top']}
        pointerEvents="box-none"
        style={styles.topOverlay}
      >
        <View
          pointerEvents="box-none"
          style={[
            styles.topStack,
            {
              paddingHorizontal: theme.spacing.lg,
              paddingTop: theme.spacing.sm,
              gap: theme.spacing.sm,
            },
          ]}
        >
          {isDenied ? (
            <View
              style={[
                styles.banner,
                theme.shadows.md,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.card,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            >
              <AlertCircle
                size={18}
                color={theme.colors.danger}
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.label,
                  styles.bannerText,
                  { color: theme.colors.textPrimary },
                ]}
              >
                Ubicación desactivada
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Activar permiso de ubicación"
                onPress={handleEnableLocation}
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
                  Activar
                </Text>
              </Pressable>
            </View>
          ) : null}

          {hasMapLoadError ? (
            <View
              style={[
                styles.chip,
                theme.shadows.sm,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            >
              <WifiOff
                size={14}
                color={theme.colors.textSecondary}
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.caption,
                  styles.chipText,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Sin conexión — tus pines siguen activos
              </Text>
            </View>
          ) : null}

          {missingCoordsCount > 0 ? (
            <View
              style={[
                styles.chip,
                theme.shadows.sm,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            >
              <MapPin
                size={14}
                color={theme.colors.textSecondary}
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {formatMissingCoordsLabel(missingCoordsCount)}
              </Text>
            </View>
          ) : null}

          {mappablePlaces.length === 0 ? (
            <View
              style={[
                styles.chip,
                theme.shadows.sm,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.card,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            >
              <Navigation
                size={15}
                color={theme.colors.primary}
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.caption,
                  styles.chipText,
                  { color: theme.colors.textPrimary },
                ]}
              >
                Guarda lugares con GPS desde el botón +
              </Text>
            </View>
          ) : null}
        </View>
      </SafeAreaView>

      {/* Controles inferiores despejados del FAB `+` de la BottomBar */}
      <View
        pointerEvents="box-none"
        style={[
          styles.bottomOverlay,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingBottom: bottomBarOffset + BOTTOM_FLOATING_CLEARANCE,
            gap: theme.spacing.md,
          },
        ]}
      >
        <View
          pointerEvents="box-none"
          style={[
            styles.fabRow,
            { alignItems: isFabLeft ? 'flex-start' : 'flex-end' },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Centrar en mi ubicación"
            onPress={handleMyLocationPress}
            style={({ pressed }) => [
              styles.locationFab,
              theme.shadows.md,
              {
                backgroundColor: pressed
                  ? theme.colors.surfaceMuted
                  : theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.full,
              },
            ]}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <LocateFixed
                size={22}
                color={
                  status === Location.PermissionStatus.GRANTED
                    ? theme.colors.primary
                    : theme.colors.textSecondary
                }
                strokeWidth={2}
              />
            )}
          </Pressable>
        </View>

        {selectedPlace ? (
          <View
            style={[
              styles.placeCard,
              theme.shadows.md,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.card,
                padding: theme.spacing.md,
                gap: theme.spacing.md,
              },
            ]}
          >
            <View style={styles.cardTopRow}>
              <View
                style={[
                  styles.thumbnailWrapper,
                  {
                    borderRadius: theme.radii.md,
                    backgroundColor: theme.colors.surfaceMuted,
                  },
                ]}
              >
                <CollageThumbnail
                  coverPhotoUri={selectedPlace.coverPhotoUri}
                  previewPhotoUris={selectedPlace.previewPhotoUris}
                  iconSize={26}
                />
              </View>

              <View style={styles.cardInfo}>
                <View style={styles.cardTitleRow}>
                  <Text
                    numberOfLines={1}
                    style={[
                      theme.typography.subheading,
                      styles.cardTitle,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    {selectedPlace.name}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Cerrar vista previa del lugar"
                    onPress={handleCloseCard}
                    hitSlop={4}
                    style={({ pressed }) => [
                      styles.closeButton,
                      {
                        backgroundColor: pressed
                          ? theme.colors.surfaceMuted
                          : 'transparent',
                        borderRadius: theme.radii.full,
                      },
                    ]}
                  >
                    <X
                      size={18}
                      color={theme.colors.textSecondary}
                      strokeWidth={2}
                    />
                  </Pressable>
                </View>

                {selectedPlace.addressReference ? (
                  <Text
                    numberOfLines={1}
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {selectedPlace.addressReference}
                  </Text>
                ) : null}

                <View style={styles.metaRow}>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {formatProductCount(selectedPlace.productCount)}
                  </Text>
                  {selectedDistanceText ? (
                    <>
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.textTertiary },
                        ]}
                      >
                        ·
                      </Text>
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.primary, fontWeight: '600' },
                        ]}
                      >
                        {selectedDistanceText}
                      </Text>
                    </>
                  ) : null}
                </View>
              </View>
            </View>

            <View style={styles.cardActionsRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ver productos de ${selectedPlace.name}`}
                onPress={() => handleOpenPlace(selectedPlace.id)}
                style={({ pressed }) => [
                  styles.primaryButton,
                  styles.primaryActionFlex,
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
                    theme.typography.button,
                    { color: theme.colors.primaryText },
                  ]}
                >
                  Ver productos
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Abrir ruta hacia ${selectedPlace.name}`}
                onPress={() => void openPlaceInExternalMap(selectedPlace)}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  {
                    backgroundColor: pressed
                      ? theme.colors.surfaceMuted
                      : theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radii.full,
                  },
                ]}
              >
                <ExternalLink
                  size={16}
                  color={theme.colors.textPrimary}
                  strokeWidth={2}
                />
                <Text
                  style={[
                    theme.typography.button,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  Ruta
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  pin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinSelected: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topStack: {
    alignItems: 'flex-start',
  },
  banner: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
    minHeight: 52,
  },
  bannerText: {
    flex: 1,
  },
  bannerButton: {
    minHeight: 44,
    minWidth: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 8,
    maxWidth: '100%',
  },
  chipText: {
    flexShrink: 1,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  fabRow: {
    alignItems: 'flex-end',
  },
  locationFab: {
    width: 48,
    height: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeCard: {
    borderWidth: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbnailWrapper: {
    width: 72,
    height: 72,
    overflow: 'hidden',
    flexShrink: 0,
  },
  cardInfo: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  cardTitle: {
    flex: 1,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
    marginVertical: -10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryActionFlex: {
    flex: 1,
  },
  primaryButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryButton: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
  },
});
