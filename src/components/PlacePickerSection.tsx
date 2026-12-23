import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  Plus,
  Store,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';

import { useTheme } from '@/hooks/useTheme';
import type { PlaceWithMeta } from '@/types';
import { type Coordinates, formatDistance } from '@/utils';

export interface PlacePickerLocationState {
  coords: Coordinates | null;
  isLoading: boolean;
  error: string | null;
  isDenied: boolean;
  canAskAgain: boolean;
  onRequestLocation: () => Promise<Coordinates | null>;
  onOpenSettings: () => Promise<void>;
}

export interface PlacePickerSectionProps {
  places: PlaceWithMeta[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  isCreatingPlace: boolean;
  onToggleCreatePlace: (creating: boolean) => void;
  newPlaceName: string;
  onChangeNewPlaceName: (value: string) => void;
  newPlaceAddress: string;
  onChangeNewPlaceAddress: (value: string) => void;
  includeGps: boolean;
  onToggleIncludeGps: (include: boolean) => void;
  location: PlacePickerLocationState;
  suggestedPlace: { place: PlaceWithMeta; distanceMeters: number } | null;
  error?: string | null;
  disabled?: boolean;
}

export function PlacePickerSection({
  places,
  selectedPlaceId,
  onSelectPlace,
  isCreatingPlace,
  onToggleCreatePlace,
  newPlaceName,
  onChangeNewPlaceName,
  newPlaceAddress,
  onChangeNewPlaceAddress,
  includeGps,
  onToggleIncludeGps,
  location,
  suggestedPlace,
  error = null,
  disabled = false,
}: PlacePickerSectionProps) {
  const theme = useTheme();

  const isSuggestedSelected =
    suggestedPlace !== null &&
    !isCreatingPlace &&
    selectedPlaceId === suggestedPlace.place.id;

  const handleToggleGps = () => {
    if (includeGps) {
      onToggleIncludeGps(false);
      return;
    }

    onToggleIncludeGps(true);
    if (!location.coords && !location.isLoading) {
      void location.onRequestLocation();
    }
  };

  return (
    <View style={styles.container}>
      {suggestedPlace && !isCreatingPlace ? (
        <Pressable
          onPress={() => onSelectPlace(suggestedPlace.place.id)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Seleccionar lugar cercano ${suggestedPlace.place.name}`}
          style={({ pressed }) => [
            styles.suggestionPill,
            {
              backgroundColor: isSuggestedSelected
                ? theme.colors.priceDownBg
                : pressed
                  ? theme.colors.border
                  : theme.colors.surfaceMuted,
              borderColor: isSuggestedSelected
                ? theme.colors.priceDown
                : theme.colors.border,
              borderRadius: theme.radii.md,
              paddingHorizontal: theme.spacing.md,
              marginBottom: theme.spacing.sm,
            },
          ]}
        >
          <Navigation
            size={15}
            color={
              isSuggestedSelected ? theme.colors.priceDown : theme.colors.primary
            }
            strokeWidth={2.2}
          />
          <Text
            style={[
              theme.typography.caption,
              {
                color: isSuggestedSelected
                  ? theme.colors.priceDown
                  : theme.colors.textPrimary,
                flex: 1,
                fontWeight: '600',
              },
            ]}
            numberOfLines={1}
          >
            Cerca de ti: {suggestedPlace.place.name} ·{' '}
            {formatDistance(suggestedPlace.distanceMeters)}
          </Text>
          {isSuggestedSelected ? (
            <CheckCircle2
              size={15}
              color={theme.colors.priceDown}
              strokeWidth={2.2}
            />
          ) : (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.primary, fontWeight: '600' },
              ]}
            >
              Usar
            </Text>
          )}
        </Pressable>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.chipsScroll,
          { gap: theme.spacing.sm },
        ]}
      >
        {places.map((place) => {
          const selected = !isCreatingPlace && selectedPlaceId === place.id;

          return (
            <Pressable
              key={place.id}
              onPress={() => onSelectPlace(place.id)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={`Lugar ${place.name}`}
              style={({ pressed }) => [
                styles.placeChip,
                {
                  backgroundColor: selected
                    ? theme.colors.primary
                    : pressed
                      ? theme.colors.border
                      : theme.colors.surfaceMuted,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.md,
                  opacity: disabled ? 0.6 : 1,
                },
              ]}
            >
              <Store
                size={15}
                color={
                  selected
                    ? theme.colors.primaryText
                    : theme.colors.textSecondary
                }
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.label,
                  {
                    color: selected
                      ? theme.colors.primaryText
                      : theme.colors.textPrimary,
                    fontWeight: selected ? '600' : '500',
                  },
                ]}
                numberOfLines={1}
              >
                {place.name}
              </Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={() => onToggleCreatePlace(!isCreatingPlace)}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ selected: isCreatingPlace, disabled }}
          accessibilityLabel="Crear nuevo lugar"
          style={({ pressed }) => [
            styles.newPlaceChip,
            {
              backgroundColor: isCreatingPlace
                ? theme.colors.primary
                : pressed
                  ? theme.colors.border
                  : theme.colors.surfaceMuted,
              borderColor: theme.colors.primary,
              borderRadius: theme.radii.full,
              paddingHorizontal: theme.spacing.md,
              opacity: disabled ? 0.6 : 1,
            },
          ]}
        >
          <Plus
            size={16}
            color={
              isCreatingPlace ? theme.colors.primaryText : theme.colors.primary
            }
            strokeWidth={2.4}
          />
          <Text
            style={[
              theme.typography.label,
              {
                color: isCreatingPlace
                  ? theme.colors.primaryText
                  : theme.colors.primary,
                fontWeight: '600',
              },
            ]}
          >
            Nuevo lugar
          </Text>
        </Pressable>
      </ScrollView>

      {!isCreatingPlace &&
      places.length > 0 &&
      !suggestedPlace &&
      !location.coords &&
      !location.isLoading ? (
        <Pressable
          onPress={() => {
            void location.onRequestLocation();
          }}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Detectar lugar cercano con GPS"
          style={({ pressed }) => [
            styles.detectRow,
            {
              opacity: pressed ? 0.7 : 1,
              marginTop: theme.spacing.xs,
            },
          ]}
        >
          <Navigation size={14} color={theme.colors.primary} strokeWidth={2} />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.primary, fontWeight: '600' },
            ]}
          >
            Detectar lugar cercano por GPS
          </Text>
        </Pressable>
      ) : null}

      {isCreatingPlace ? (
        <View
          style={[
            styles.createCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: error ? theme.colors.danger : theme.colors.border,
              borderRadius: theme.radii.md,
              padding: theme.spacing.md,
              marginTop: theme.spacing.sm,
              gap: theme.spacing.sm,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, fontWeight: '600' },
            ]}
          >
            {places.length === 0
              ? 'Crea tu primer lugar o proveedor'
              : 'Datos del nuevo lugar'}
          </Text>

          <BottomSheetTextInput
            value={newPlaceName}
            onChangeText={onChangeNewPlaceName}
            placeholder="Nombre del lugar (ej. Bodega Central)"
            placeholderTextColor={theme.colors.textTertiary}
            editable={!disabled}
            accessibilityLabel="Nombre del nuevo lugar"
            maxLength={120}
            returnKeyType="next"
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surfaceMuted,
                borderColor: error ? theme.colors.danger : theme.colors.border,
                borderRadius: theme.radii.sm,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          />

          <BottomSheetTextInput
            value={newPlaceAddress}
            onChangeText={onChangeNewPlaceAddress}
            placeholder="Referencia opcional (ej. Pasillo 4, Local 12)"
            placeholderTextColor={theme.colors.textTertiary}
            editable={!disabled}
            accessibilityLabel="Referencia o dirección opcional del lugar"
            maxLength={180}
            returnKeyType="done"
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surfaceMuted,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.sm,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          />

          <View style={styles.gpsRow}>
            <Pressable
              onPress={handleToggleGps}
              disabled={disabled}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: includeGps, disabled }}
              accessibilityLabel="Guardar coordenadas GPS actuales"
              style={({ pressed }) => [
                styles.gpsButton,
                {
                  backgroundColor:
                    includeGps && location.coords
                      ? theme.colors.priceDownBg
                      : pressed
                        ? theme.colors.border
                        : theme.colors.surfaceMuted,
                  borderColor:
                    includeGps && location.coords
                      ? theme.colors.priceDown
                      : includeGps
                        ? theme.colors.primary
                        : theme.colors.border,
                  borderRadius: theme.radii.sm,
                  paddingHorizontal: theme.spacing.md,
                },
              ]}
            >
              {location.isLoading && includeGps ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <MapPin
                  size={16}
                  color={
                    includeGps && location.coords
                      ? theme.colors.priceDown
                      : includeGps
                        ? theme.colors.primary
                        : theme.colors.textSecondary
                  }
                  strokeWidth={2.2}
                />
              )}

              <Text
                style={[
                  theme.typography.caption,
                  {
                    color:
                      includeGps && location.coords
                        ? theme.colors.priceDown
                        : theme.colors.textPrimary,
                    flex: 1,
                    fontWeight: '600',
                  },
                ]}
              >
                {includeGps
                  ? location.isLoading
                    ? 'Obteniendo ubicación GPS...'
                    : location.coords
                      ? 'Ubicación GPS lista para guardar'
                      : location.isDenied
                        ? 'Permiso GPS denegado (toca para desactivar)'
                        : 'Sin señal GPS (toca para desactivar)'
                  : 'Guardar GPS actual (opcional)'}
              </Text>

              {includeGps && location.coords ? (
                <CheckCircle2
                  size={16}
                  color={theme.colors.priceDown}
                  strokeWidth={2.2}
                />
              ) : null}
            </Pressable>
          </View>

          {includeGps && location.error ? (
            <View style={styles.locationFeedback}>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, flex: 1 },
                ]}
              >
                {location.error}
              </Text>
              {location.isDenied && !location.canAskAgain ? (
                <Pressable
                  onPress={() => {
                    void location.onOpenSettings();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Abrir ajustes de ubicación"
                  style={styles.feedbackAction}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.primary, fontWeight: '600' },
                    ]}
                  >
                    Abrir ajustes
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => {
                    void location.onRequestLocation();
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Reintentar ubicación GPS"
                  style={styles.feedbackAction}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.primary, fontWeight: '600' },
                    ]}
                  >
                    Reintentar
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </View>
      ) : null}

      {error ? (
        <Text
          accessibilityRole="alert"
          style={[
            theme.typography.caption,
            { color: theme.colors.danger, marginTop: theme.spacing.xs },
          ]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  suggestionPill: {
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipsScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  placeChip: {
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 200,
  },
  newPlaceChip: {
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detectRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  createCard: {
    borderWidth: 1,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    paddingVertical: 10,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gpsButton: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationFeedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 2,
  },
  feedbackAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
