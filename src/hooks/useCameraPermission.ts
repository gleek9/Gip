import { useCallback } from 'react';
import { Linking } from 'react-native';
import { PermissionStatus, useCameraPermissions } from 'expo-camera';

export interface CameraPermissionState {
  status: PermissionStatus;
  isGranted: boolean;
  isDenied: boolean;
  canAskAgain: boolean;
  requestPermissionSafely: () => Promise<boolean>;
  openAppSettings: () => Promise<void>;
}

/**
 * Friendly wrapper around `expo-camera`'s `useCameraPermissions`.
 * Handles denials and unexpected errors without crashing so users can always
 * register products without taking a photo.
 */
export function useCameraPermission(): CameraPermissionState {
  const [permission, requestPermission] = useCameraPermissions();

  const status = permission?.status ?? PermissionStatus.UNDETERMINED;
  const isGranted = permission?.granted ?? false;
  const isDenied = status === PermissionStatus.DENIED;
  const canAskAgain = permission?.canAskAgain ?? true;

  const requestPermissionSafely = useCallback(async (): Promise<boolean> => {
    try {
      const response = await requestPermission();
      return response.granted;
    } catch (error) {
      console.warn('[useCameraPermission] Error al solicitar permiso de cámara:', error);
      return false;
    }
  }, [requestPermission]);

  const openAppSettings = useCallback(async (): Promise<void> => {
    try {
      await Linking.openSettings();
    } catch (error) {
      console.warn('[useCameraPermission] No se pudo abrir la configuración:', error);
    }
  }, []);

  return {
    status,
    isGranted,
    isDenied,
    canAskAgain,
    requestPermissionSafely,
    openAppSettings,
  };
}
