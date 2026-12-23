import {
  AlertCircle,
  Check,
  CloudUpload,
  FileSpreadsheet,
  Monitor,
  Moon,
  Package,
  Scale,
  ShieldCheck,
  Store,
  Sun,
  Tag,
  User,
  WifiOff,
  X,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/hooks/useTheme';
import { exportBackupToDrive } from '@/services';
import { useDataStore, useUiStore } from '@/store';
import type { ThemeMode } from '@/types';

const GIP_LOGO = require('../../assets/gip-logo-sm.png');

interface ThemeOption {
  mode: ThemeMode;
  label: string;
  icon: typeof Monitor;
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { mode: 'system', label: 'Sistema', icon: Monitor },
  { mode: 'light', label: 'Claro', icon: Sun },
  { mode: 'dark', label: 'Oscuro', icon: Moon },
];

interface PlaceholderTool {
  id: string;
  title: string;
  description: string;
  badge: string;
  icon: typeof Tag;
}

const FUTURE_TOOLS: readonly PlaceholderTool[] = [
  {
    id: 'tags-manager',
    title: 'Gestor de Etiquetas',
    description: 'Renombra, combina o depura tus etiquetas.',
    badge: 'Pronto',
    icon: Tag,
  },
  {
    id: 'price-comparator',
    title: 'Comparador de Precios',
    description: 'Encuentra el mejor costo entre proveedores.',
    badge: 'Pronto',
    icon: Scale,
  },
  {
    id: 'csv-export',
    title: 'Exportar a CSV',
    description: 'Lleva tus precios e historial a hojas de cálculo.',
    badge: 'Pronto',
    icon: FileSpreadsheet,
  },
];

function formatBackupSummary(places: number, products: number): string {
  const placesLabel = places === 1 ? '1 lugar' : `${places} lugares`;
  const productsLabel = products === 1 ? '1 producto' : `${products} productos`;
  return `Respaldo listo: ${placesLabel}, ${productsLabel}`;
}

function getInitial(rawName: string): string | null {
  const trimmed = rawName.trim();
  if (trimmed.length === 0) {
    return null;
  }
  return trimmed.charAt(0).toUpperCase();
}

export function MoreScreen() {
  const theme = useTheme();
  const places = useDataStore((s) => s.places);
  const themeMode = useUiStore((s) => s.themeMode);
  const setThemeMode = useUiStore((s) => s.setThemeMode);
  const userName = useUiStore((s) => s.userName);
  const setUserName = useUiStore((s) => s.setUserName);

  const [draftName, setDraftName] = useState(userName);
  const [profileFeedback, setProfileFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setDraftName(userName);
  }, [userName]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const totalPlaces = places.length;
  const totalProducts = useMemo(
    () => places.reduce((acc, place) => acc + place.productCount, 0),
    [places]
  );

  const placesLabel = totalPlaces === 1 ? '1 lugar' : `${totalPlaces} lugares`;
  const productsLabel =
    totalProducts === 1 ? '1 producto' : `${totalProducts} productos`;

  const avatarInitial = getInitial(userName);
  const greetingPreview =
    userName.trim().length > 0
      ? `¡Hola, ${userName.trim()}!`
      : 'Personaliza tu saludo';

  const showProfileFeedback = useCallback((message: string) => {
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
    }
    setProfileFeedback(message);
    feedbackTimerRef.current = setTimeout(() => {
      setProfileFeedback(null);
      feedbackTimerRef.current = null;
    }, 2000);
  }, []);

  const handleSaveName = useCallback(() => {
    const cleaned = draftName.trim();
    setUserName(cleaned);
    setDraftName(cleaned);
    showProfileFeedback('Guardado');
  }, [draftName, setUserName, showProfileFeedback]);

  const handleClearName = useCallback(() => {
    setDraftName('');
    setUserName('');
    showProfileFeedback('Guardado');
  }, [setUserName, showProfileFeedback]);

  const handleExportBackup = useCallback(async () => {
    if (isExporting) {
      return;
    }
    setIsExporting(true);
    setBackupMessage(null);
    try {
      const result = await exportBackupToDrive();
      setBackupMessage({
        kind: 'success',
        text: formatBackupSummary(result.counts.places, result.counts.products),
      });
    } catch (error) {
      const fallbackMessage =
        'No se pudo crear el respaldo. Inténtalo de nuevo.';
      const errorText =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : fallbackMessage;
      setBackupMessage({
        kind: 'error',
        text: errorText,
      });
    } finally {
      setIsExporting(false);
    }
  }, [isExporting]);

  const hasSavedName = userName.trim().length > 0;
  const hasDraftText = draftName.trim().length > 0;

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
            paddingTop: theme.spacing.md,
            paddingBottom: theme.spacing.sm,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.title,
            { color: theme.colors.textPrimary },
          ]}
        >
          Más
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
          Tu perfil, respaldo y apariencia de GIP
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.sm,
          paddingBottom: theme.spacing.xxxl + 156,
          gap: theme.spacing.md,
        }}
      >
        {/* Perfil */}
        <View
          style={[
            styles.card,
            theme.shadows.sm,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
              padding: theme.spacing.lg,
            },
          ]}
        >
          <View style={styles.profileTopRow}>
            <View
              style={[
                styles.avatarRing,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: theme.isDark
                    ? 'rgba(232, 93, 63, 0.35)'
                    : 'rgba(232, 93, 63, 0.16)',
                },
              ]}
            >
              <View
                style={[
                  styles.avatarInner,
                  { backgroundColor: theme.colors.primary },
                ]}
              >
                {avatarInitial ? (
                  <Text
                    style={[
                      styles.avatarInitial,
                      { color: theme.colors.primaryText },
                    ]}
                  >
                    {avatarInitial}
                  </Text>
                ) : (
                  <User
                    size={22}
                    color={theme.colors.primaryText}
                    strokeWidth={2.2}
                  />
                )}
              </View>
            </View>

            <View style={styles.profileMeta}>
              <View style={styles.profileTitleRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    theme.typography.subheading,
                    styles.profileTitle,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {greetingPreview}
                </Text>
                {profileFeedback ? (
                  <View
                    accessibilityLiveRegion="polite"
                    style={[
                      styles.savedPill,
                      {
                        backgroundColor: theme.colors.primarySoft,
                        borderRadius: theme.radii.full,
                        paddingHorizontal: theme.spacing.sm,
                        paddingVertical: 3,
                      },
                    ]}
                  >
                    <Check
                      size={12}
                      color={theme.colors.primarySoftText}
                      strokeWidth={2.4}
                    />
                    <Text
                      style={[
                        theme.typography.caption,
                        {
                          color: theme.colors.primarySoftText,
                          fontFamily: 'PlusJakartaSans_600SemiBold',
                          marginLeft: 3,
                        },
                      ]}
                    >
                      {profileFeedback}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
              >
                {placesLabel} · {productsLabel}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.profileInputRow,
              { gap: theme.spacing.sm, marginTop: theme.spacing.md },
            ]}
          >
            <View
              style={[
                styles.nameInputWrapper,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.full,
                  paddingLeft: theme.spacing.md + 2,
                  paddingRight: hasDraftText || hasSavedName ? 4 : theme.spacing.md + 2,
                },
              ]}
            >
              <TextInput
                value={draftName}
                onChangeText={setDraftName}
                placeholder="Tu nombre (ej. Uriel)"
                placeholderTextColor={theme.colors.textTertiary}
                maxLength={40}
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
                accessibilityLabel="Tu nombre"
                style={[
                  theme.typography.body,
                  styles.nameInput,
                  { color: theme.colors.textPrimary },
                ]}
              />
              {hasDraftText || hasSavedName ? (
                <Pressable
                  onPress={handleClearName}
                  accessibilityRole="button"
                  accessibilityLabel="Limpiar nombre"
                  style={({ pressed }) => [
                    styles.clearNameButton,
                    { opacity: pressed ? 0.65 : 1 },
                  ]}
                >
                  <X
                    size={16}
                    color={theme.colors.textSecondary}
                    strokeWidth={2.2}
                  />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              onPress={handleSaveName}
              accessibilityRole="button"
              accessibilityLabel="Guardar nombre"
              style={({ pressed }) => [
                styles.saveButton,
                {
                  backgroundColor: pressed
                    ? theme.colors.primaryPressed
                    : theme.colors.primary,
                  borderRadius: theme.radii.full,
                  paddingHorizontal: theme.spacing.lg,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.button,
                  { color: theme.colors.primaryText },
                ]}
              >
                Guardar
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Respaldo en Google Drive */}
        <View
          style={[
            styles.card,
            theme.shadows.sm,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
              padding: theme.spacing.lg,
            },
          ]}
        >
          <View style={styles.backupHeader}>
            <View
              style={[
                styles.circleIconBadge,
                { backgroundColor: theme.colors.primarySoft },
              ]}
            >
              <CloudUpload
                size={21}
                color={theme.colors.primary}
                strokeWidth={2.1}
              />
            </View>
            <View style={styles.backupHeaderText}>
              <Text
                style={[
                  theme.typography.subheading,
                  { color: theme.colors.textPrimary },
                ]}
              >
                Respaldo en Google Drive
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
              >
                Exporta una copia .json completa a tu nube.
              </Text>
            </View>
          </View>

          <View style={[styles.statsPillsRow, { marginTop: theme.spacing.md }]}>
            <View
              style={[
                styles.statPill,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.full,
                },
              ]}
            >
              <Store
                size={12}
                color={theme.colors.textSecondary}
                strokeWidth={2.1}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {placesLabel}
              </Text>
            </View>

            <View
              style={[
                styles.statPill,
                {
                  backgroundColor: theme.colors.surfaceMuted,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.full,
                },
              ]}
            >
              <Package
                size={12}
                color={theme.colors.textSecondary}
                strokeWidth={2.1}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {productsLabel}
              </Text>
            </View>

            <View
              style={[
                styles.statPill,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: 'transparent',
                  borderRadius: theme.radii.full,
                },
              ]}
            >
              <WifiOff
                size={12}
                color={theme.colors.primarySoftText}
                strokeWidth={2.1}
              />
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.primarySoftText,
                    fontFamily: 'PlusJakartaSans_600SemiBold',
                  },
                ]}
              >
                Offline
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => {
              void handleExportBackup();
            }}
            disabled={isExporting}
            accessibilityRole="button"
            accessibilityState={{ disabled: isExporting, busy: isExporting }}
            accessibilityLabel="Crear respaldo y compartir"
            style={({ pressed }) => [
              styles.backupButton,
              {
                backgroundColor: pressed
                  ? theme.colors.primaryPressed
                  : theme.colors.primary,
                borderRadius: theme.radii.full,
                marginTop: theme.spacing.md,
                opacity: isExporting ? 0.78 : 1,
              },
            ]}
          >
            {isExporting ? (
              <ActivityIndicator
                size="small"
                color={theme.colors.primaryText}
              />
            ) : (
              <CloudUpload
                size={18}
                color={theme.colors.primaryText}
                strokeWidth={2.2}
              />
            )}
            <Text
              style={[
                theme.typography.button,
                {
                  color: theme.colors.primaryText,
                  marginLeft: theme.spacing.sm,
                },
              ]}
            >
              {isExporting
                ? 'Creando respaldo...'
                : 'Crear respaldo y compartir'}
            </Text>
          </Pressable>

          {backupMessage ? (
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.backupFeedback,
                {
                  backgroundColor:
                    backupMessage.kind === 'success'
                      ? theme.colors.primarySoft
                      : theme.colors.dangerBg,
                  borderRadius: theme.radii.md,
                  marginTop: theme.spacing.md,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            >
              {backupMessage.kind === 'success' ? (
                <Check
                  size={15}
                  color={theme.colors.primarySoftText}
                  strokeWidth={2.2}
                />
              ) : (
                <AlertCircle
                  size={15}
                  color={theme.colors.danger}
                  strokeWidth={2.2}
                />
              )}
              <Text
                style={[
                  theme.typography.caption,
                  styles.backupFeedbackText,
                  {
                    color:
                      backupMessage.kind === 'success'
                        ? theme.colors.primarySoftText
                        : theme.colors.danger,
                  },
                ]}
              >
                {backupMessage.text}
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.privacyStrip,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderRadius: theme.radii.md,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            <ShieldCheck
              size={16}
              color={theme.colors.primary}
              strokeWidth={2.1}
            />
            <Text
              style={[
                theme.typography.caption,
                {
                  color: theme.colors.textSecondary,
                  flex: 1,
                  lineHeight: 16,
                },
              ]}
            >
              Todo se guarda solo en tu teléfono y ningún registro se comparte.
              Los respaldos en Google Drive son manuales.
            </Text>
          </View>
        </View>

        {/* Apariencia */}
        <View
          style={[
            styles.card,
            theme.shadows.sm,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
              padding: theme.spacing.lg,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.subheading,
              { color: theme.colors.textPrimary },
            ]}
          >
            Apariencia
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
            Elige el tema de GIP o sigue el de tu teléfono.
          </Text>

          <View
            accessibilityRole="tablist"
            accessibilityLabel="Selector de tema"
            style={[
              styles.segmentedControl,
              {
                backgroundColor: theme.colors.surfaceMuted,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.full,
                padding: 4,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = themeMode === option.mode;
              return (
                <Pressable
                  key={option.mode}
                  onPress={() => setThemeMode(option.mode)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`Tema ${option.label}`}
                  style={({ pressed }) => [
                    styles.segmentButton,
                    {
                      backgroundColor: isSelected
                        ? pressed
                          ? theme.colors.primaryPressed
                          : theme.colors.primary
                        : 'transparent',
                      borderRadius: theme.radii.full,
                      opacity: !isSelected && pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <Icon
                    size={15}
                    color={
                      isSelected
                        ? theme.colors.primaryText
                        : theme.colors.textSecondary
                    }
                    strokeWidth={isSelected ? 2.2 : 1.9}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      theme.typography.label,
                      styles.segmentLabel,
                      {
                        fontSize: 13.5,
                        color: isSelected
                          ? theme.colors.primaryText
                          : theme.colors.textSecondary,
                        fontFamily: isSelected
                          ? 'PlusJakartaSans_700Bold'
                          : 'PlusJakartaSans_600SemiBold',
                        marginLeft: 5,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text
            style={[
              theme.typography.caption,
              {
                color: theme.colors.textTertiary,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            Tip: mantén presionado el botón + por 2 segundos para moverlo a la
            izquierda o derecha.
          </Text>
        </View>

        {/* Herramientas (lista agrupada limpia) */}
        <Text
          style={[
            theme.typography.caption,
            styles.sectionLabel,
            {
              color: theme.colors.textTertiary,
              marginTop: theme.spacing.xs,
              paddingHorizontal: theme.spacing.xs,
            },
          ]}
        >
          PRÓXIMAS HERRAMIENTAS
        </Text>

        <View
          style={[
            styles.groupedCard,
            theme.shadows.sm,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.card,
            },
          ]}
        >
          {FUTURE_TOOLS.map((tool, index) => {
            const Icon = tool.icon;
            const isLast = index === FUTURE_TOOLS.length - 1;
            return (
              <View
                key={tool.id}
                accessible
                accessibilityLabel={`${tool.title}. ${tool.badge}. ${tool.description}`}
                style={[
                  styles.toolRow,
                  !isLast
                    ? {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.colors.border,
                      }
                    : undefined,
                ]}
              >
                <View
                  style={[
                    styles.toolIconCircle,
                    { backgroundColor: theme.colors.surfaceMuted },
                  ]}
                >
                  <Icon
                    size={19}
                    color={theme.colors.textPrimary}
                    strokeWidth={1.9}
                  />
                </View>

                <View style={styles.toolTextCol}>
                  <Text
                    numberOfLines={1}
                    style={[
                      theme.typography.label,
                      {
                        color: theme.colors.textPrimary,
                        fontFamily: 'PlusJakartaSans_600SemiBold',
                      },
                    ]}
                  >
                    {tool.title}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 1 },
                    ]}
                  >
                    {tool.description}
                  </Text>
                </View>

                <View
                  style={[
                    styles.soonPill,
                    {
                      backgroundColor: theme.colors.primarySoft,
                      borderRadius: theme.radii.full,
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color: theme.colors.primarySoftText,
                        fontFamily: 'PlusJakartaSans_600SemiBold',
                        fontSize: 11,
                      },
                    ]}
                  >
                    {tool.badge}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Pie de marca */}
        <View style={styles.footer}>
          <Image
            source={GIP_LOGO}
            style={styles.footerLogo}
            resizeMode="contain"
            accessibilityLabel="GIP"
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textTertiary, marginTop: 6 },
            ]}
          >
            v1.0.0 · Tus precios, siempre contigo
          </Text>
        </View>
      </ScrollView>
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
  card: {
    borderWidth: 1,
  },
  groupedCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarRing: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    flex: 1,
    alignSelf: 'stretch',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 20,
    lineHeight: 24,
  },
  profileMeta: {
    flex: 1,
    minWidth: 0,
  },
  profileTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileTitle: {
    flexShrink: 1,
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  profileInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameInputWrapper: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
  },
  nameInput: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 8,
  },
  clearNameButton: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  circleIconBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  backupHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  statsPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  backupButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  backupFeedback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backupFeedbackText: {
    flex: 1,
  },
  privacyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    paddingHorizontal: 8,
  },
  segmentLabel: {
    flexShrink: 1,
  },
  sectionLabel: {
    letterSpacing: 0.9,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  toolIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  toolTextCol: {
    flex: 1,
    minWidth: 0,
  },
  soonPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    flexShrink: 0,
  },
  footer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  footerLogo: {
    width: 62,
    height: 23,
  },
});
