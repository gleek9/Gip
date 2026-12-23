import BottomSheet, {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { MapPin, Settings, Trash2, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocation } from '@/hooks/useLocation';
import { useTheme } from '@/hooks/useTheme';
import { deleteImageSafely, saveCompressedImage } from '@/services';
import { useDataStore } from '@/store';
import type { PlaceWithMeta } from '@/types';
import { validateCoordinatesPair, validatePlaceName } from '@/utils';

import { CameraCaptureBox } from './CameraCaptureBox';

export interface PlaceEditSheetProps {
  place: PlaceWithMeta | null;
  visible: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

export function PlaceEditSheet({
  place,
  visible,
  onClose,
  onDeleted,
}: PlaceEditSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheet>(null);
  const isBusyRef = useRef(false);
  const wasVisibleRef = useRef(false);

  const editPlace = useDataStore((s) => s.editPlace);
  const removePlace = useDataStore((s) => s.removePlace);
  const location = useLocation();

  const [coverPhotoUri, setCoverPhotoUri] = useState<string | null>(null);
  const [isPhotoSkipped, setIsPhotoSkipped] = useState(false);
  const [name, setName] = useState('');
  const [addressReference, setAddressReference] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isBusy = isSaving || isDeleting;
  isBusyRef.current = isBusy;

  const snapPoints = useMemo(() => ['80%'], []);

  useEffect(() => {
    if (visible && place) {
      if (!wasVisibleRef.current) {
        wasVisibleRef.current = true;
        setCoverPhotoUri(place.coverPhotoUri);
        setIsPhotoSkipped(place.coverPhotoUri === null);
        setName(place.name);
        setAddressReference(place.addressReference ?? '');
        setLatitude(place.latitude);
        setLongitude(place.longitude);
        setNameError(null);
        setSubmitError(null);
        sheetRef.current?.snapToIndex(0);
      }
    } else if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      Keyboard.dismiss();
      sheetRef.current?.close();
    }
  }, [visible, place]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isBusyRef.current) {
        onClose();
      }
      return true;
    });

    return () => subscription.remove();
  }, [visible, onClose]);

  const handleSheetChanges = useCallback(
    (index: number) => {
      if (index === -1 && wasVisibleRef.current && visible) {
        wasVisibleRef.current = false;
        onClose();
      }
    },
    [onClose, visible],
  );

  const handleRequestClose = useCallback(() => {
    if (isBusyRef.current) {
      return;
    }
    Keyboard.dismiss();
    onClose();
  }, [onClose]);

  const handleUseCurrentGps = useCallback(async () => {
    if (isBusyRef.current || isLocating) {
      return;
    }

    setSubmitError(null);
    setIsLocating(true);
    try {
      const coords =
        location.status === 'granted'
          ? await location.refreshLocation()
          : await location.requestPermissionAndLocate();

      if (coords) {
        setLatitude(coords.latitude);
        setLongitude(coords.longitude);
      }
    } finally {
      setIsLocating(false);
    }
  }, [isLocating, location]);

  const handleClearCoords = useCallback(() => {
    setLatitude(null);
    setLongitude(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (!place || isBusyRef.current) {
      return;
    }

    setNameError(null);
    setSubmitError(null);

    const nameCheck = validatePlaceName(name);
    if (!nameCheck.valid) {
      setNameError(nameCheck.error);
      return;
    }

    let finalLatitude: number | null = null;
    let finalLongitude: number | null = null;
    if (latitude !== null || longitude !== null) {
      const coordsCheck = validateCoordinatesPair(latitude, longitude);
      if (!coordsCheck.valid) {
        setSubmitError(coordsCheck.error);
        return;
      }
      finalLatitude = coordsCheck.value?.latitude ?? null;
      finalLongitude = coordsCheck.value?.longitude ?? null;
    }

    setIsSaving(true);
    Keyboard.dismiss();

    let newlySavedPhotoUri: string | null = null;

    try {
      let finalCoverPhotoUri: string | null = null;
      if (coverPhotoUri && !isPhotoSkipped) {
        if (coverPhotoUri === place.coverPhotoUri) {
          finalCoverPhotoUri = coverPhotoUri;
        } else {
          newlySavedPhotoUri = await saveCompressedImage(coverPhotoUri);
          finalCoverPhotoUri = newlySavedPhotoUri;
        }
      }

      const trimmedAddress = addressReference.trim();

      await editPlace(place.id, {
        name: nameCheck.value,
        addressReference: trimmedAddress.length > 0 ? trimmedAddress : null,
        latitude: finalLatitude,
        longitude: finalLongitude,
        coverPhotoUri: finalCoverPhotoUri,
      });

      onClose();
    } catch (err: unknown) {
      if (newlySavedPhotoUri) {
        await deleteImageSafely(newlySavedPhotoUri);
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el lugar. Inténtalo de nuevo.',
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    addressReference,
    coverPhotoUri,
    editPlace,
    isPhotoSkipped,
    latitude,
    longitude,
    name,
    onClose,
    place,
  ]);

  const handleConfirmDelete = useCallback(() => {
    if (!place || isBusyRef.current) {
      return;
    }

    Alert.alert(
      'Eliminar lugar',
      `¿Seguro que deseas eliminar "${place.name}"? También se eliminarán sus productos, su historial de precios y las fotos locales asociadas.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setIsDeleting(true);
              setSubmitError(null);
              try {
                await removePlace(place.id);
                onClose();
                onDeleted();
              } catch (err: unknown) {
                setSubmitError(
                  err instanceof Error
                    ? err.message
                    : 'No se pudo eliminar el lugar.',
                );
              } finally {
                setIsDeleting(false);
              }
            })();
          },
        },
      ],
    );
  }, [onClose, onDeleted, place, removePlace]);

  const backdropOpacity = theme.isDark ? 0.65 : 0.45;

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={isBusy ? 'none' : 'close'}
        opacity={backdropOpacity}
      />
    ),
    [backdropOpacity, isBusy],
  );

  const hasCoords = latitude !== null && longitude !== null;

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      topInset={insets.top}
      enableDynamicSizing={false}
      enablePanDownToClose={!isBusy}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      onChange={handleSheetChanges}
      backdropComponent={renderBackdrop}
      backgroundStyle={{
        backgroundColor: theme.colors.surfaceElevated,
        borderTopLeftRadius: theme.radii.sheet,
        borderTopRightRadius: theme.radii.sheet,
      }}
      handleIndicatorStyle={{
        backgroundColor: theme.colors.border,
        width: 40,
      }}
      style={styles.sheetContainer}
    >
      <View
        style={[
          styles.header,
          {
            borderBottomColor: theme.colors.border,
            paddingHorizontal: theme.spacing.lg,
            paddingBottom: theme.spacing.md,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.heading,
            { color: theme.colors.textPrimary, flex: 1 },
          ]}
        >
          Editar lugar
        </Text>

        <Pressable
          onPress={handleRequestClose}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Cerrar edición de lugar"
          style={({ pressed }) => [
            styles.closeButton,
            {
              backgroundColor: pressed
                ? theme.colors.border
                : theme.colors.surfaceMuted,
              borderRadius: theme.radii.full,
              opacity: isBusy ? 0.5 : 1,
            },
          ]}
        >
          <X size={20} color={theme.colors.textPrimary} strokeWidth={2.2} />
        </Pressable>
      </View>

      <BottomSheetScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.lg,
            paddingBottom:
              Math.max(insets.bottom, theme.spacing.xl) + theme.spacing.xxl,
            gap: theme.spacing.lg,
          },
        ]}
      >
        {/* Portada opcional */}
        <View style={styles.section}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.textPrimary,
                fontWeight: '600',
                marginBottom: theme.spacing.xs,
              },
            ]}
          >
            Foto de portada (opcional)
          </Text>
          <CameraCaptureBox
            active={visible && Boolean(place)}
            photoUri={coverPhotoUri}
            skipped={isPhotoSkipped}
            disabled={isBusy}
            onChangePhoto={(uri) => {
              setCoverPhotoUri(uri);
              if (uri) {
                setIsPhotoSkipped(false);
              }
            }}
            onToggleSkip={setIsPhotoSkipped}
          />
        </View>

        {/* Nombre */}
        <View style={styles.section}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.textPrimary,
                fontWeight: '600',
                marginBottom: theme.spacing.xs,
              },
            ]}
          >
            Nombre del lugar *
          </Text>
          <BottomSheetTextInput
            value={name}
            onChangeText={(text) => {
              setName(text);
              if (nameError) {
                setNameError(null);
              }
            }}
            placeholder="Ej. Mercado Central — Puesto 12"
            placeholderTextColor={theme.colors.textTertiary}
            editable={!isBusy}
            accessibilityLabel="Nombre del lugar"
            maxLength={120}
            returnKeyType="done"
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surface,
                borderColor: nameError
                  ? theme.colors.danger
                  : theme.colors.border,
                borderRadius: theme.radii.md,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          />
          {nameError ? (
            <Text
              accessibilityRole="alert"
              style={[
                theme.typography.caption,
                { color: theme.colors.danger, marginTop: theme.spacing.xs },
              ]}
            >
              {nameError}
            </Text>
          ) : null}
        </View>

        {/* Referencia */}
        <View style={styles.section}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.textPrimary,
                fontWeight: '600',
                marginBottom: theme.spacing.xs,
              },
            ]}
          >
            Referencia o dirección (opcional)
          </Text>
          <BottomSheetTextInput
            value={addressReference}
            onChangeText={setAddressReference}
            placeholder="Ej. Pasillo 4, Local 12"
            placeholderTextColor={theme.colors.textTertiary}
            editable={!isBusy}
            accessibilityLabel="Referencia o dirección del lugar"
            maxLength={200}
            returnKeyType="done"
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          />
        </View>

        {/* Ubicación GPS */}
        <View style={styles.section}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.textPrimary,
                fontWeight: '600',
                marginBottom: theme.spacing.xs,
              },
            ]}
          >
            Ubicación GPS (opcional)
          </Text>

          <View
            style={[
              styles.gpsCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                padding: theme.spacing.md,
                gap: theme.spacing.sm,
              },
            ]}
          >
            <View style={styles.gpsStatusRow}>
              <MapPin
                size={18}
                color={hasCoords ? theme.colors.primary : theme.colors.textTertiary}
                strokeWidth={2}
              />
              <Text
                style={[
                  theme.typography.label,
                  {
                    color: hasCoords
                      ? theme.colors.textPrimary
                      : theme.colors.textSecondary,
                    flex: 1,
                  },
                ]}
              >
                {hasCoords
                  ? `Guardada (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`
                  : 'Sin coordenadas registradas'}
              </Text>
            </View>

            {location.isDenied && !location.canAskAgain ? (
              <View style={styles.gpsActionsRow}>
                <Pressable
                  onPress={location.openAppSettings}
                  disabled={isBusy}
                  accessibilityRole="button"
                  accessibilityLabel="Abrir ajustes para activar ubicación"
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    {
                      backgroundColor: pressed
                        ? theme.colors.border
                        : theme.colors.surfaceMuted,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radii.full,
                    },
                  ]}
                >
                  <Settings size={16} color={theme.colors.textPrimary} />
                  <Text
                    style={[
                      theme.typography.button,
                      { fontSize: 14, color: theme.colors.textPrimary },
                    ]}
                  >
                    Abrir ajustes
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.gpsActionsRow}>
              <Pressable
                onPress={() => {
                  void handleUseCurrentGps();
                }}
                disabled={isBusy || isLocating}
                accessibilityRole="button"
                accessibilityLabel="Usar ubicación GPS actual"
                style={({ pressed }) => [
                  styles.secondaryButton,
                  {
                    flex: 1,
                    backgroundColor: pressed
                      ? theme.colors.border
                      : theme.colors.surfaceMuted,
                    borderColor: theme.colors.primary,
                    borderRadius: theme.radii.full,
                    opacity: isBusy || isLocating ? 0.65 : 1,
                  },
                ]}
              >
                {isLocating ? (
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                ) : (
                  <MapPin size={16} color={theme.colors.primary} strokeWidth={2.2} />
                )}
                <Text
                  style={[
                    theme.typography.button,
                    { fontSize: 14, color: theme.colors.primary },
                  ]}
                >
                  {hasCoords ? 'Actualizar GPS' : 'Usar GPS actual'}
                </Text>
              </Pressable>

              {hasCoords ? (
                <Pressable
                  onPress={handleClearCoords}
                  disabled={isBusy}
                  accessibilityRole="button"
                  accessibilityLabel="Quitar coordenadas GPS"
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    {
                      backgroundColor: pressed
                        ? theme.colors.border
                        : theme.colors.surfaceMuted,
                      borderColor: theme.colors.border,
                      borderRadius: theme.radii.full,
                      opacity: isBusy ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.button,
                      { fontSize: 14, color: theme.colors.textSecondary },
                    ]}
                  >
                    Quitar
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {location.error ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.danger },
                ]}
              >
                {location.error}
              </Text>
            ) : null}
          </View>
        </View>

        {submitError ? (
          <Text
            accessibilityRole="alert"
            style={[
              theme.typography.caption,
              { color: theme.colors.danger, textAlign: 'center' },
            ]}
          >
            {submitError}
          </Text>
        ) : null}

        {/* Guardar */}
        <Pressable
          onPress={() => {
            void handleSave();
          }}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Guardar cambios del lugar"
          accessibilityState={{ disabled: isBusy, busy: isSaving }}
          style={({ pressed }) => [
            styles.primaryButton,
            {
              backgroundColor: pressed
                ? theme.colors.primaryPressed
                : theme.colors.primary,
              borderRadius: theme.radii.full,
              opacity: isBusy ? 0.75 : 1,
            },
          ]}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={theme.colors.primaryText} />
          ) : (
            <Text
              style={[
                theme.typography.button,
                { color: theme.colors.primaryText },
              ]}
            >
              Guardar cambios
            </Text>
          )}
        </Pressable>

        {/* Eliminar */}
        <Pressable
          onPress={handleConfirmDelete}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Eliminar lugar"
          accessibilityState={{ disabled: isBusy, busy: isDeleting }}
          style={({ pressed }) => [
            styles.dangerButton,
            {
              backgroundColor: theme.colors.dangerBg,
              borderColor: theme.colors.danger,
              borderRadius: theme.radii.full,
              opacity: pressed ? 0.8 : isBusy ? 0.6 : 1,
            },
          ]}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color={theme.colors.danger} />
          ) : (
            <Trash2 size={18} color={theme.colors.danger} strokeWidth={2} />
          )}
          <Text
            style={[
              theme.typography.button,
              { color: theme.colors.danger },
            ]}
          >
            Eliminar lugar
          </Text>
        </Pressable>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetContainer: {
    zIndex: 90,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  section: {
    width: '100%',
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    paddingVertical: 12,
  },
  gpsCard: {
    borderWidth: 1,
  },
  gpsStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  dangerButton: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
});
