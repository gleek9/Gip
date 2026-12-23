import BottomSheet, {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { useDataStore, useUiStore } from '@/store';
import type { SaleUnit } from '@/types';
import {
  findNearestPlace,
  validateCoordinatesPair,
  validatePlaceName,
  validatePrice,
  validateProductName,
} from '@/utils';

import { CameraCaptureBox } from './CameraCaptureBox';
import { PlacePickerSection } from './PlacePickerSection';
import { TagSelector } from './TagSelector';
import { UnitPicker } from './UnitPicker';

export function QuickAddSheet() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheet>(null);
  const wasOpenRef = useRef(false);
  const isSavingRef = useRef(false);

  const isQuickAddOpen = useUiStore((s) => s.isQuickAddOpen);
  const quickAddPlaceId = useUiStore((s) => s.quickAddPlaceId);
  const closeQuickAdd = useUiStore((s) => s.closeQuickAdd);

  const places = useDataStore((s) => s.places);
  const tags = useDataStore((s) => s.tags);
  const orderedUnits = useDataStore((s) => s.orderedUnits);
  const addPlace = useDataStore((s) => s.addPlace);
  const addProduct = useDataStore((s) => s.addProduct);
  const ensureTag = useDataStore((s) => s.ensureTag);

  const location = useLocation();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isPhotoSkipped, setIsPhotoSkipped] = useState(false);
  const [productName, setProductName] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [isCreatingPlace, setIsCreatingPlace] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceAddress, setNewPlaceAddress] = useState('');
  const [includeGps, setIncludeGps] = useState(false);
  const [priceInput, setPriceInput] = useState('');
  const [unit, setUnit] = useState<SaleUnit>('pieza');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [openSession, setOpenSession] = useState(0);
  const [nameError, setNameError] = useState<string | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const snapPoints = useMemo(() => ['80%'], []);

  const resetForm = useCallback(() => {
    setPhotoUri(null);
    setIsPhotoSkipped(false);
    setProductName('');
    setNewPlaceName('');
    setNewPlaceAddress('');
    setIncludeGps(false);
    setPriceInput('');
    setUnit(useDataStore.getState().orderedUnits[0] ?? 'pieza');
    setSelectedTagIds([]);
    setNotes('');
    setNameError(null);
    setPlaceError(null);
    setPriceError(null);
    setSubmitError(null);
  }, []);

  useEffect(() => {
    if (isQuickAddOpen) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        setOpenSession((prev) => prev + 1);
        resetForm();

        const currentPlaces = useDataStore.getState().places;
        const preselected =
          quickAddPlaceId &&
          currentPlaces.some((item) => item.id === quickAddPlaceId)
            ? quickAddPlaceId
            : null;

        setSelectedPlaceId(preselected);
        setIsCreatingPlace(currentPlaces.length === 0);

        if (location.status === 'granted') {
          void location.refreshLocation();
        }

        sheetRef.current?.snapToIndex(0);
      }
    } else {
      wasOpenRef.current = false;
      Keyboard.dismiss();
      sheetRef.current?.close();
    }
  }, [
    isQuickAddOpen,
    quickAddPlaceId,
    resetForm,
    location.status,
    location.refreshLocation,
  ]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isQuickAddOpen) {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!isSavingRef.current) {
        closeQuickAdd();
      }
      return true;
    });

    return () => subscription.remove();
  }, [isQuickAddOpen, closeQuickAdd]);

  const handleSheetChanges = useCallback(
    (index: number) => {
      if (index === -1 && useUiStore.getState().isQuickAddOpen) {
        closeQuickAdd();
      }
    },
    [closeQuickAdd],
  );

  const handleClose = useCallback(() => {
    if (isSavingRef.current) {
      return;
    }
    Keyboard.dismiss();
    closeQuickAdd();
  }, [closeQuickAdd]);

  const suggestedPlace = useMemo(() => {
    if (!location.coords || places.length === 0) {
      return null;
    }
    return findNearestPlace(places, location.coords);
  }, [location.coords, places]);

  const handleToggleTag = useCallback((tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    );
  }, []);

  const handleSelectPlace = useCallback((placeId: string) => {
    setSelectedPlaceId(placeId);
    setIsCreatingPlace(false);
    setPlaceError(null);
  }, []);

  const handleToggleCreatePlace = useCallback((creating: boolean) => {
    setIsCreatingPlace(creating);
    setPlaceError(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (isSavingRef.current) {
      return;
    }

    setNameError(null);
    setPlaceError(null);
    setPriceError(null);
    setSubmitError(null);

    const validatedProductName = validateProductName(productName);
    const validatedPrice = validatePrice(priceInput);

    let validatedPlaceNameValue: string | null = null;
    let validatedCoords: { latitude: number; longitude: number } | null = null;
    let localPlaceError: string | null = null;

    if (isCreatingPlace) {
      const placeCheck = validatePlaceName(newPlaceName);
      if (!placeCheck.valid) {
        localPlaceError = placeCheck.error;
      } else {
        validatedPlaceNameValue = placeCheck.value;
      }

      if (includeGps && location.coords) {
        const coordsCheck = validateCoordinatesPair(
          location.coords.latitude,
          location.coords.longitude,
        );
        if (!coordsCheck.valid) {
          localPlaceError = coordsCheck.error;
        } else {
          validatedCoords = coordsCheck.value;
        }
      }
    } else if (!selectedPlaceId) {
      localPlaceError = 'Selecciona un lugar o crea uno nuevo.';
    }

    let hasError = false;
    if (!validatedProductName.valid) {
      setNameError(validatedProductName.error);
      hasError = true;
    }
    if (localPlaceError) {
      setPlaceError(localPlaceError);
      hasError = true;
    }
    if (!validatedPrice.valid) {
      setPriceError(validatedPrice.error);
      hasError = true;
    }

    if (hasError || !validatedProductName.valid || !validatedPrice.valid) {
      return;
    }

    isSavingRef.current = true;
    setIsSaving(true);
    Keyboard.dismiss();

    let savedPhotoUri: string | null = null;

    try {
      if (photoUri && !isPhotoSkipped) {
        savedPhotoUri = await saveCompressedImage(photoUri);
      }

      let targetPlaceId = selectedPlaceId;
      if (isCreatingPlace && validatedPlaceNameValue) {
        const trimmedAddress = newPlaceAddress.trim();
        const createdPlace = await addPlace({
          name: validatedPlaceNameValue,
          addressReference: trimmedAddress.length > 0 ? trimmedAddress : null,
          latitude: validatedCoords?.latitude ?? null,
          longitude: validatedCoords?.longitude ?? null,
        });
        targetPlaceId = createdPlace.id;
        setSelectedPlaceId(createdPlace.id);
        setIsCreatingPlace(false);
      }

      if (!targetPlaceId) {
        throw new Error('Selecciona un lugar o crea uno nuevo.');
      }

      const trimmedNotes = notes.trim();
      await addProduct({
        placeId: targetPlaceId,
        name: validatedProductName.value,
        photoUri: savedPhotoUri,
        currentPrice: validatedPrice.value,
        unit,
        notes: trimmedNotes.length > 0 ? trimmedNotes : null,
        tagIds: selectedTagIds,
      });

      resetForm();
      closeQuickAdd();
    } catch (err: unknown) {
      if (savedPhotoUri) {
        await deleteImageSafely(savedPhotoUri);
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el producto. Inténtalo de nuevo.',
      );
    } finally {
      isSavingRef.current = false;
      setIsSaving(false);
    }
  }, [
    addPlace,
    addProduct,
    closeQuickAdd,
    includeGps,
    isCreatingPlace,
    isPhotoSkipped,
    location.coords,
    newPlaceAddress,
    newPlaceName,
    notes,
    photoUri,
    priceInput,
    productName,
    resetForm,
    selectedPlaceId,
    selectedTagIds,
    unit,
  ]);

  const backdropOpacity = theme.isDark ? 0.65 : 0.45;

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior={isSaving ? 'none' : 'close'}
        opacity={backdropOpacity}
      />
    ),
    [backdropOpacity, isSaving],
  );

  const locationState = useMemo(
    () => ({
      coords: location.coords,
      isLoading: location.isLoading,
      error: location.error,
      isDenied: location.isDenied,
      canAskAgain: location.canAskAgain,
      onRequestLocation: location.requestPermissionAndLocate,
      onOpenSettings: location.openAppSettings,
    }),
    [
      location.canAskAgain,
      location.coords,
      location.error,
      location.isDenied,
      location.isLoading,
      location.openAppSettings,
      location.requestPermissionAndLocate,
    ],
  );

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      topInset={insets.top}
      enableDynamicSizing={false}
      enablePanDownToClose={!isSaving}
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
      style={styles.sheetShadow}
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
          Nuevo producto
        </Text>

        <Pressable
          onPress={handleClose}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityLabel="Cerrar captura rápida"
          style={({ pressed }) => [
            styles.closeButton,
            {
              backgroundColor: pressed
                ? theme.colors.border
                : theme.colors.surfaceMuted,
              borderRadius: theme.radii.full,
              opacity: isSaving ? 0.5 : 1,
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
        {/* 1. Vista previa de la cámara (opcional) */}
        <CameraCaptureBox
          active={isQuickAddOpen}
          photoUri={photoUri}
          skipped={isPhotoSkipped}
          onChangePhoto={setPhotoUri}
          onToggleSkip={setIsPhotoSkipped}
        />

        {/* 2. Nombre del producto (obligatorio) */}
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
            Nombre del producto *
          </Text>
          <BottomSheetTextInput
            value={productName}
            onChangeText={(text) => {
              setProductName(text);
              if (nameError) {
                setNameError(null);
              }
            }}
            placeholder="Ej. Bolsa kraft mediana"
            placeholderTextColor={theme.colors.textTertiary}
            editable={!isSaving}
            accessibilityLabel="Nombre del producto"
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

        {/* 3. Lugar o proveedor */}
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
            Lugar o proveedor *
          </Text>
          <PlacePickerSection
            places={places}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={handleSelectPlace}
            isCreatingPlace={isCreatingPlace}
            onToggleCreatePlace={handleToggleCreatePlace}
            newPlaceName={newPlaceName}
            onChangeNewPlaceName={(text) => {
              setNewPlaceName(text);
              if (placeError) {
                setPlaceError(null);
              }
            }}
            newPlaceAddress={newPlaceAddress}
            onChangeNewPlaceAddress={setNewPlaceAddress}
            includeGps={includeGps}
            onToggleIncludeGps={setIncludeGps}
            location={locationState}
            suggestedPlace={suggestedPlace}
            error={placeError}
            disabled={isSaving}
          />
        </View>

        {/* 4. Precio y Unidad de venta */}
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
            Precio y unidad de venta *
          </Text>
          <View
            style={[
              styles.priceRow,
              {
                backgroundColor: theme.colors.surface,
                borderColor: priceError
                  ? theme.colors.danger
                  : theme.colors.border,
                borderRadius: theme.radii.md,
                paddingHorizontal: theme.spacing.md,
                marginBottom: theme.spacing.sm,
              },
            ]}
          >
            <Text
              style={[
                theme.typography.price,
                { color: theme.colors.textSecondary, marginRight: theme.spacing.xs },
              ]}
            >
              $
            </Text>
            <BottomSheetTextInput
              value={priceInput}
              onChangeText={(text) => {
                setPriceInput(text);
                if (priceError) {
                  setPriceError(null);
                }
              }}
              placeholder="0.00"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="decimal-pad"
              editable={!isSaving}
              accessibilityLabel="Precio del producto"
              returnKeyType="done"
              style={[
                styles.priceInput,
                theme.typography.price,
                { color: theme.colors.textPrimary },
              ]}
            />
          </View>
          {priceError ? (
            <Text
              accessibilityRole="alert"
              style={[
                theme.typography.caption,
                {
                  color: theme.colors.danger,
                  marginBottom: theme.spacing.sm,
                },
              ]}
            >
              {priceError}
            </Text>
          ) : null}

          <UnitPicker
            value={unit}
            onChange={setUnit}
            units={orderedUnits}
            disabled={isSaving}
          />
        </View>

        {/* 5. Etiquetas (Tags) */}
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
            Etiquetas
          </Text>
          <TagSelector
            key={`tag-selector-${openSession}`}
            tags={tags}
            selectedTagIds={selectedTagIds}
            onToggleTag={handleToggleTag}
            onCreateTag={ensureTag}
            disabled={isSaving}
          />
        </View>

        {/* 6. Notas */}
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
            Notas
          </Text>
          <BottomSheetTextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Ej. mayoreo a partir de 6 piezas"
            placeholderTextColor={theme.colors.textTertiary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            editable={!isSaving}
            accessibilityLabel="Notas adicionales del producto"
            maxLength={500}
            style={[
              styles.notesInput,
              theme.typography.body,
              {
                color: theme.colors.textPrimary,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.md,
              },
            ]}
          />
        </View>

        {/* 7. Botón Guardar */}
        <View style={styles.submitSection}>
          {submitError ? (
            <Text
              accessibilityRole="alert"
              style={[
                theme.typography.caption,
                {
                  color: theme.colors.danger,
                  marginBottom: theme.spacing.sm,
                  textAlign: 'center',
                },
              ]}
            >
              {submitError}
            </Text>
          ) : null}

          <Pressable
            onPress={() => {
              void handleSave();
            }}
            disabled={isSaving}
            accessibilityRole="button"
            accessibilityLabel="Guardar producto"
            accessibilityState={{ disabled: isSaving, busy: isSaving }}
            style={({ pressed }) => [
              styles.saveButton,
              {
                backgroundColor: pressed
                  ? theme.colors.primaryPressed
                  : theme.colors.primary,
                borderRadius: theme.radii.full,
                opacity: isSaving ? 0.75 : 1,
              },
            ]}
          >
            {isSaving ? (
              <ActivityIndicator
                size="small"
                color={theme.colors.primaryText}
              />
            ) : (
              <Text
                style={[
                  theme.typography.button,
                  { color: theme.colors.primaryText },
                ]}
              >
                Guardar producto
              </Text>
            )}
          </Pressable>
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheetShadow: {
    zIndex: 100,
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
  priceRow: {
    minHeight: 50,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceInput: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 10,
  },
  notesInput: {
    minHeight: 92,
    borderWidth: 1,
  },
  submitSection: {
    width: '100%',
    paddingTop: 4,
  },
  saveButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
});
