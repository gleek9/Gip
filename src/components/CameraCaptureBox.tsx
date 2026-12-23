import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView } from 'expo-camera';
import {
  Camera,
  EyeOff,
  ImagePlus,
  RotateCcw,
  Settings,
} from 'lucide-react-native';

import { resolveImageSource } from '@/constants/demoAssets';
import { useCameraPermission, useTheme } from '@/hooks';
import type { Theme } from '@/theme';

export interface CameraCaptureBoxProps {
  active: boolean;
  photoUri: string | null;
  skipped: boolean;
  disabled?: boolean;
  onChangePhoto: (uri: string | null) => void;
  onToggleSkip: (skipped: boolean) => void;
}

const PREVIEW_HEIGHT = 192;
const SKIPPED_HEIGHT = 56;
const SHUTTER_SIZE = 60;
const MIN_TOUCH_TARGET = 44;

export function CameraCaptureBox({
  active,
  photoUri,
  skipped,
  disabled = false,
  onChangePhoto,
  onToggleSkip,
}: CameraCaptureBoxProps) {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const {
    isGranted,
    isDenied,
    canAskAgain,
    requestPermissionSafely,
    openAppSettings,
  } = useCameraPermission();

  const cameraRef = useRef<CameraView | null>(null);
  const isMountedRef = useRef(true);
  const captureSessionRef = useRef(0);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const shouldMountCamera = active && !skipped && !photoUri && isGranted;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!shouldMountCamera) {
      captureSessionRef.current += 1;
      setIsCameraReady(false);
      setIsCapturing(false);
      setErrorMessage(null);
    }
  }, [shouldMountCamera]);

  const handleCameraReady = useCallback(() => {
    if (!isMountedRef.current) return;
    setIsCameraReady(true);
    setErrorMessage(null);
  }, []);

  const handleMountError = useCallback((event: { message: string }) => {
    console.warn('[CameraCaptureBox] onMountError:', event.message);
    if (!isMountedRef.current) return;
    setIsCameraReady(false);
    setErrorMessage('No se pudo iniciar la cámara. Puedes omitir la foto.');
  }, []);

  const handleCapture = useCallback(async () => {
    if (disabled || isCapturing || !cameraRef.current || !isCameraReady) {
      return;
    }

    const captureSession = captureSessionRef.current;
    setIsCapturing(true);
    setErrorMessage(null);

    try {
      const captured = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      if (!isMountedRef.current || captureSession !== captureSessionRef.current) {
        return;
      }

      if (captured?.uri) {
        onChangePhoto(captured.uri);
      } else {
        setErrorMessage('No se obtuvo la imagen. Intenta de nuevo.');
      }
    } catch {
      if (!isMountedRef.current || captureSession !== captureSessionRef.current) {
        return;
      }
      setErrorMessage('No se pudo tomar la foto. Intenta de nuevo u omítela.');
    } finally {
      if (isMountedRef.current && captureSession === captureSessionRef.current) {
        setIsCapturing(false);
      }
    }
  }, [disabled, isCameraReady, isCapturing, onChangePhoto]);

  const handleRequestPermission = useCallback(async () => {
    if (disabled || isRequestingPermission) return;
    setIsRequestingPermission(true);
    setErrorMessage(null);
    try {
      await requestPermissionSafely();
    } finally {
      if (isMountedRef.current) {
        setIsRequestingPermission(false);
      }
    }
  }, [disabled, isRequestingPermission, requestPermissionSafely]);

  const handleOpenSettings = useCallback(() => {
    if (disabled) return;
    void openAppSettings();
  }, [disabled, openAppSettings]);

  const handleRetake = useCallback(() => {
    if (disabled) return;
    setErrorMessage(null);
    onChangePhoto(null);
  }, [disabled, onChangePhoto]);

  const handleRemovePhoto = useCallback(() => {
    if (disabled) return;
    setErrorMessage(null);
    onChangePhoto(null);
    onToggleSkip(true);
  }, [disabled, onChangePhoto, onToggleSkip]);

  const handleSkip = useCallback(() => {
    if (disabled) return;
    setErrorMessage(null);
    onToggleSkip(true);
  }, [disabled, onToggleSkip]);

  const handleAddPhoto = useCallback(() => {
    if (disabled) return;
    setErrorMessage(null);
    onToggleSkip(false);
  }, [disabled, onToggleSkip]);

  // 1) Compact bar when user skipped taking a photo
  if (skipped) {
    return (
      <View style={styles.skippedBar}>
        <View style={styles.skippedInfo}>
          <EyeOff size={18} color={theme.colors.textSecondary} />
          <Text style={styles.skippedText} numberOfLines={1}>
            Foto omitida (opcional)
          </Text>
        </View>

        <Pressable
          onPress={handleAddPhoto}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Agregar foto del producto"
          accessibilityState={{ disabled }}
          style={({ pressed }) => [
            styles.addPhotoButton,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
        >
          <ImagePlus size={16} color={theme.colors.primary} />
          <Text style={styles.addPhotoButtonText}>Agregar foto</Text>
        </Pressable>
      </View>
    );
  }

  // 2) Preview when a photo has been captured
  if (photoUri) {
    return (
      <View style={styles.previewContainer}>
        <Image
          source={resolveImageSource(photoUri)}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          accessibilityLabel="Vista previa de la foto del producto"
        />

        <View style={styles.previewActionsRow}>
          <Pressable
            onPress={handleRetake}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Retomar foto"
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
              styles.pillButton,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <RotateCcw size={16} color={theme.colors.textPrimary} />
            <Text style={styles.pillButtonText}>Retomar</Text>
          </Pressable>

          <Pressable
            onPress={handleRemovePhoto}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Quitar foto y continuar sin imagen"
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
              styles.pillButton,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <EyeOff size={16} color={theme.colors.textPrimary} />
            <Text style={styles.pillButtonText}>Quitar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 3) Permission denied permanently (cannot ask again)
  if (!isGranted && isDenied && !canAskAgain) {
    return (
      <View style={styles.permissionCard}>
        <View style={styles.permissionIconCircle}>
          <Camera size={22} color={theme.colors.textSecondary} />
        </View>
        <Text style={styles.permissionMessage}>
          Permiso de cámara denegado. Puedes guardar solo con nombre y precio.
        </Text>
        <View style={styles.permissionActions}>
          <Pressable
            onPress={handleOpenSettings}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Abrir ajustes de la aplicación para activar la cámara"
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
              styles.primaryActionButton,
              pressed && styles.primaryPressed,
              disabled && styles.disabled,
            ]}
          >
            <Settings size={16} color={theme.colors.primaryText} />
            <Text style={styles.primaryActionText}>Abrir ajustes</Text>
          </Pressable>

          <Pressable
            onPress={handleSkip}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Omitir foto del producto"
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
              styles.secondaryActionButton,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <EyeOff size={16} color={theme.colors.textPrimary} />
            <Text style={styles.secondaryActionText}>Omitir foto</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 4) Permission not yet granted, can ask
  if (!isGranted) {
    return (
      <View style={styles.permissionCard}>
        <View style={styles.permissionIconCircle}>
          <Camera size={22} color={theme.colors.primary} />
        </View>
        <Text style={styles.permissionMessage}>
          Activa la cámara para fotografiar el producto al instante.
        </Text>
        <View style={styles.permissionActions}>
          <Pressable
            onPress={handleRequestPermission}
            disabled={disabled || isRequestingPermission}
            accessibilityRole="button"
            accessibilityLabel="Activar cámara"
            accessibilityState={{
              disabled: disabled || isRequestingPermission,
              busy: isRequestingPermission,
            }}
            style={({ pressed }) => [
              styles.primaryActionButton,
              pressed && styles.primaryPressed,
              (disabled || isRequestingPermission) && styles.disabled,
            ]}
          >
            {isRequestingPermission ? (
              <ActivityIndicator size="small" color={theme.colors.primaryText} />
            ) : (
              <Camera size={16} color={theme.colors.primaryText} />
            )}
            <Text style={styles.primaryActionText}>Activar cámara</Text>
          </Pressable>

          <Pressable
            onPress={handleSkip}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel="Omitir foto del producto"
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
              styles.secondaryActionButton,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <EyeOff size={16} color={theme.colors.textPrimary} />
            <Text style={styles.secondaryActionText}>Omitir foto</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 5) Granted: mount live CameraView ONLY when active === true && !skipped && !photoUri && isGranted
  return (
    <View style={styles.cameraContainer}>
      {shouldMountCamera ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          onCameraReady={handleCameraReady}
          onMountError={handleMountError}
        />
      ) : null}

      <View style={styles.cameraTopBar}>
        <Pressable
          onPress={handleSkip}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Omitir foto del producto"
          accessibilityState={{ disabled }}
          style={({ pressed }) => [
            styles.pillButton,
            pressed && styles.pressed,
            disabled && styles.disabled,
          ]}
        >
          <EyeOff size={15} color={theme.colors.textPrimary} />
          <Text style={styles.pillButtonText}>Omitir foto</Text>
        </Pressable>
      </View>

      {errorMessage ? (
        <View style={styles.errorBanner} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.cameraBottomBar}>
        <Pressable
          onPress={handleCapture}
          disabled={disabled || !shouldMountCamera || !isCameraReady || isCapturing}
          accessibilityRole="button"
          accessibilityLabel="Tomar foto del producto"
          accessibilityState={{
            disabled: disabled || !shouldMountCamera || !isCameraReady || isCapturing,
            busy: isCapturing,
          }}
          style={({ pressed }) => [
            styles.shutterOuter,
            pressed && styles.shutterPressed,
            (disabled || !shouldMountCamera || !isCameraReady || isCapturing) &&
              styles.disabled,
          ]}
        >
          <View style={styles.shutterInner}>
            {isCapturing ? (
              <ActivityIndicator size="small" color={theme.colors.primaryText} />
            ) : (
              <Camera size={24} color={theme.colors.primaryText} />
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme: Theme) {
  return StyleSheet.create({
    skippedBar: {
      minHeight: SKIPPED_HEIGHT,
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceMuted,
      paddingHorizontal: theme.spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    skippedInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      flexShrink: 1,
    },
    skippedText: {
      ...theme.typography.label,
      color: theme.colors.textSecondary,
    },
    addPhotoButton: {
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radii.full,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    addPhotoButtonText: {
      ...theme.typography.button,
      fontSize: 14,
      color: theme.colors.primary,
    },
    previewContainer: {
      height: PREVIEW_HEIGHT,
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceMuted,
      overflow: 'hidden',
      justifyContent: 'flex-end',
    },
    previewActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.md,
      padding: theme.spacing.md,
      backgroundColor: theme.colors.overlay,
    },
    pillButton: {
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radii.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
      ...theme.shadows.sm,
    },
    pillButtonText: {
      ...theme.typography.button,
      fontSize: 14,
      color: theme.colors.textPrimary,
    },
    permissionCard: {
      minHeight: PREVIEW_HEIGHT,
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceMuted,
      padding: theme.spacing.lg,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    permissionIconCircle: {
      width: 44,
      height: 44,
      borderRadius: theme.radii.full,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    permissionMessage: {
      ...theme.typography.body,
      fontSize: 14,
      lineHeight: 20,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      maxWidth: 280,
    },
    permissionActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
    primaryActionButton: {
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radii.full,
      backgroundColor: theme.colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    primaryActionText: {
      ...theme.typography.button,
      fontSize: 14,
      color: theme.colors.primaryText,
    },
    secondaryActionButton: {
      minHeight: MIN_TOUCH_TARGET,
      paddingHorizontal: theme.spacing.lg,
      borderRadius: theme.radii.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.xs,
    },
    secondaryActionText: {
      ...theme.typography.button,
      fontSize: 14,
      color: theme.colors.textPrimary,
    },
    cameraContainer: {
      height: PREVIEW_HEIGHT,
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceMuted,
      overflow: 'hidden',
      justifyContent: 'space-between',
    },
    cameraTopBar: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      padding: theme.spacing.sm,
    },
    cameraBottomBar: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingBottom: theme.spacing.md,
    },
    shutterOuter: {
      width: SHUTTER_SIZE,
      height: SHUTTER_SIZE,
      borderRadius: theme.radii.full,
      borderWidth: 3,
      borderColor: theme.isDark
        ? theme.colors.textPrimary
        : theme.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 3,
      ...theme.shadows.md,
    },
    shutterInner: {
      flex: 1,
      alignSelf: 'stretch',
      borderRadius: theme.radii.full,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    shutterPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.96 }],
    },
    errorBanner: {
      marginHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      paddingHorizontal: theme.spacing.sm,
      borderRadius: theme.radii.sm,
      borderWidth: 1,
      borderColor: theme.colors.danger,
      backgroundColor: theme.colors.surfaceElevated,
      alignSelf: 'center',
      ...theme.shadows.sm,
    },
    errorText: {
      ...theme.typography.caption,
      color: theme.colors.danger,
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.8,
    },
    primaryPressed: {
      backgroundColor: theme.colors.primaryPressed,
    },
    disabled: {
      opacity: 0.55,
    },
  });
}
