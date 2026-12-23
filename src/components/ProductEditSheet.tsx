import BottomSheet, {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { Store, Trash2, X } from 'lucide-react-native';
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
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getPriceHistory } from '@/db';
import { useTheme } from '@/hooks/useTheme';
import { deleteImageSafely, saveCompressedImage } from '@/services';
import { useDataStore } from '@/store';
import type { PriceHistoryEntry, Product, SaleUnit } from '@/types';
import { validatePrice, validateProductName } from '@/utils';

import { CameraCaptureBox } from './CameraCaptureBox';
import { PriceHistoryList } from './PriceHistoryList';
import { TagSelector } from './TagSelector';
import { UnitPicker } from './UnitPicker';

export interface ProductEditSheetProps {
  product: Product | null;
  visible: boolean;
  onClose: () => void;
}

type SheetTab = 'details' | 'history';

export function ProductEditSheet({
  product,
  visible,
  onClose,
}: ProductEditSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheet>(null);
  const isBusyRef = useRef(false);
  const wasVisibleRef = useRef(false);
  const historyRequestIdRef = useRef(0);

  const places = useDataStore((s) => s.places);
  const tags = useDataStore((s) => s.tags);
  const orderedUnits = useDataStore((s) => s.orderedUnits);
  const editProduct = useDataStore((s) => s.editProduct);
  const removeProduct = useDataStore((s) => s.removeProduct);
  const ensureTag = useDataStore((s) => s.ensureTag);

  const [activeTab, setActiveTab] = useState<SheetTab>('details');
  const [openSession, setOpenSession] = useState(0);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isPhotoSkipped, setIsPhotoSkipped] = useState(false);
  const [name, setName] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [unit, setUnit] = useState<SaleUnit>('pieza');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  const [historyEntries, setHistoryEntries] = useState<PriceHistoryEntry[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isBusy = isSaving || isDeleting;
  isBusyRef.current = isBusy;

  const snapPoints = useMemo(() => ['80%'], []);

  const fetchHistory = useCallback(async (productId: string) => {
    const requestId = historyRequestIdRef.current + 1;
    historyRequestIdRef.current = requestId;
    setIsLoadingHistory(true);
    try {
      const entries = await getPriceHistory(productId);
      if (historyRequestIdRef.current === requestId) {
        setHistoryEntries(entries);
      }
    } catch {
      if (historyRequestIdRef.current === requestId) {
        setHistoryEntries([]);
      }
    } finally {
      if (historyRequestIdRef.current === requestId) {
        setIsLoadingHistory(false);
      }
    }
  }, []);

  useEffect(() => {
    if (visible && product) {
      if (!wasVisibleRef.current) {
        wasVisibleRef.current = true;
        setOpenSession((prev) => prev + 1);
        setActiveTab('details');
        setPhotoUri(product.photoUri);
        setIsPhotoSkipped(product.photoUri === null);
        setName(product.name);
        setSelectedPlaceId(product.placeId);
        setPriceInput(String(product.currentPrice));
        setUnit(product.unit);
        setSelectedTagIds(product.tags.map((tag) => tag.id));
        setNotes(product.notes ?? '');
        setNameError(null);
        setPriceError(null);
        setSubmitError(null);
        setHistoryEntries([]);
        void fetchHistory(product.id);
        sheetRef.current?.snapToIndex(0);
      }
    } else if (wasVisibleRef.current) {
      wasVisibleRef.current = false;
      historyRequestIdRef.current += 1;
      Keyboard.dismiss();
      sheetRef.current?.close();
    }
  }, [visible, product, fetchHistory]);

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

  const handleToggleTag = useCallback((tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId],
    );
  }, []);

  const handleSave = useCallback(async () => {
    if (!product || isBusyRef.current) {
      return;
    }

    setNameError(null);
    setPriceError(null);
    setSubmitError(null);

    const validatedName = validateProductName(name);
    const validatedPrice = validatePrice(priceInput);

    let hasError = false;
    if (!validatedName.valid) {
      setNameError(validatedName.error);
      hasError = true;
    }
    if (!validatedPrice.valid) {
      setPriceError(validatedPrice.error);
      hasError = true;
    }
    if (!selectedPlaceId) {
      setSubmitError('Selecciona un lugar para este producto.');
      hasError = true;
    }

    if (hasError || !validatedName.valid || !validatedPrice.valid) {
      return;
    }

    setIsSaving(true);
    Keyboard.dismiss();

    let newlySavedPhotoUri: string | null = null;

    try {
      let finalPhotoUri: string | null = null;
      if (photoUri && !isPhotoSkipped) {
        if (photoUri === product.photoUri) {
          finalPhotoUri = photoUri;
        } else {
          newlySavedPhotoUri = await saveCompressedImage(photoUri);
          finalPhotoUri = newlySavedPhotoUri;
        }
      }

      const trimmedNotes = notes.trim();

      await editProduct(product.id, {
        placeId: selectedPlaceId,
        name: validatedName.value,
        photoUri: finalPhotoUri,
        currentPrice: validatedPrice.value,
        unit,
        notes: trimmedNotes.length > 0 ? trimmedNotes : null,
        tagIds: selectedTagIds,
      });

      onClose();
    } catch (err: unknown) {
      if (newlySavedPhotoUri) {
        await deleteImageSafely(newlySavedPhotoUri);
      }
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el producto. Inténtalo de nuevo.',
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    editProduct,
    isPhotoSkipped,
    name,
    notes,
    onClose,
    photoUri,
    priceInput,
    product,
    selectedPlaceId,
    selectedTagIds,
    unit,
  ]);

  const handleConfirmDelete = useCallback(() => {
    if (!product || isBusyRef.current) {
      return;
    }

    Alert.alert(
      'Eliminar producto',
      `¿Seguro que deseas eliminar "${product.name}"? También se borrarán su historial de precios, sus etiquetas y su foto local.`,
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
                await removeProduct(product.id, product.placeId);
                onClose();
              } catch (err: unknown) {
                setSubmitError(
                  err instanceof Error
                    ? err.message
                    : 'No se pudo eliminar el producto.',
                );
              } finally {
                setIsDeleting(false);
              }
            })();
          },
        },
      ],
    );
  }, [onClose, product, removeProduct]);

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

  const historyTabLabel = isLoadingHistory
    ? 'Historial'
    : `Historial (${historyEntries.length})`;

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
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            borderBottomColor: theme.colors.border,
            paddingHorizontal: theme.spacing.lg,
            paddingBottom: theme.spacing.sm,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.heading,
            { color: theme.colors.textPrimary, flex: 1 },
          ]}
        >
          Editar producto
        </Text>

        <Pressable
          onPress={handleRequestClose}
          disabled={isBusy}
          accessibilityRole="button"
          accessibilityLabel="Cerrar edición de producto"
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

      {/* Pestañas segmentadas */}
      <View
        style={[
          styles.tabsWrapper,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            borderBottomColor: theme.colors.border,
          },
        ]}
      >
        <View
          accessibilityRole="tablist"
          style={[
            styles.segmentedControl,
            {
              backgroundColor: theme.colors.surfaceMuted,
              borderRadius: theme.radii.full,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Pressable
            onPress={() => setActiveTab('details')}
            disabled={isBusy}
            accessibilityRole="tab"
            accessibilityState={{
              selected: activeTab === 'details',
              disabled: isBusy,
            }}
            style={[
              styles.tabButton,
              {
                borderRadius: theme.radii.full,
                backgroundColor:
                  activeTab === 'details'
                    ? theme.colors.surface
                    : 'transparent',
                opacity: isBusy ? 0.6 : 1,
              },
              activeTab === 'details' ? theme.shadows.sm : undefined,
            ]}
          >
            <Text
              style={[
                theme.typography.label,
                {
                  color:
                    activeTab === 'details'
                      ? theme.colors.textPrimary
                      : theme.colors.textSecondary,
                  fontWeight: activeTab === 'details' ? '600' : '500',
                },
              ]}
            >
              Detalles
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setActiveTab('history');
            }}
            disabled={isBusy}
            accessibilityRole="tab"
            accessibilityState={{
              selected: activeTab === 'history',
              disabled: isBusy,
            }}
            style={[
              styles.tabButton,
              {
                borderRadius: theme.radii.full,
                backgroundColor:
                  activeTab === 'history'
                    ? theme.colors.surface
                    : 'transparent',
                opacity: isBusy ? 0.6 : 1,
              },
              activeTab === 'history' ? theme.shadows.sm : undefined,
            ]}
          >
            <Text
              style={[
                theme.typography.label,
                {
                  color:
                    activeTab === 'history'
                      ? theme.colors.textPrimary
                      : theme.colors.textSecondary,
                  fontWeight: activeTab === 'history' ? '600' : '500',
                },
              ]}
            >
              {historyTabLabel}
            </Text>
          </Pressable>
        </View>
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
        {activeTab === 'details' ? (
          <>
            {/* Foto del producto */}
            <CameraCaptureBox
              active={visible && Boolean(product) && activeTab === 'details'}
              photoUri={photoUri}
              skipped={isPhotoSkipped}
              disabled={isBusy}
              onChangePhoto={(uri) => {
                setPhotoUri(uri);
                if (uri) {
                  setIsPhotoSkipped(false);
                }
              }}
              onToggleSkip={setIsPhotoSkipped}
            />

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
                Nombre del producto *
              </Text>
              <BottomSheetTextInput
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (nameError) {
                    setNameError(null);
                  }
                }}
                placeholder="Ej. Bolsa kraft mediana"
                placeholderTextColor={theme.colors.textTertiary}
                editable={!isBusy}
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

            {/* Lugar */}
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
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[
                  styles.placesScroll,
                  { gap: theme.spacing.sm },
                ]}
              >
                {places.map((item) => {
                  const selected = item.id === selectedPlaceId;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => setSelectedPlaceId(item.id)}
                      disabled={isBusy}
                      accessibilityRole="radio"
                      accessibilityState={{ selected, disabled: isBusy }}
                      accessibilityLabel={`Lugar ${item.name}`}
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
                          opacity: isBusy ? 0.6 : 1,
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
                        {item.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Precio y unidad */}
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
                    {
                      color: theme.colors.textSecondary,
                      marginRight: theme.spacing.xs,
                    },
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
                  editable={!isBusy}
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
                disabled={isBusy}
              />
            </View>

            {/* Etiquetas */}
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
                key={`edit-tag-selector-${openSession}`}
                tags={tags}
                selectedTagIds={selectedTagIds}
                onToggleTag={handleToggleTag}
                onCreateTag={ensureTag}
                disabled={isBusy}
              />
            </View>

            {/* Notas */}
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
                editable={!isBusy}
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
              accessibilityLabel="Guardar cambios del producto"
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
                  Guardar cambios
                </Text>
              )}
            </Pressable>

            {/* Eliminar */}
            <Pressable
              onPress={handleConfirmDelete}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel="Eliminar producto"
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
                Eliminar producto
              </Text>
            </Pressable>
          </>
        ) : (
          <PriceHistoryList
            entries={historyEntries}
            isLoading={isLoadingHistory}
            unit={product?.unit ?? unit}
          />
        )}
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
  tabsWrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segmentedControl: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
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
  placesScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  placeChip: {
    minHeight: 44,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    maxWidth: 220,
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
