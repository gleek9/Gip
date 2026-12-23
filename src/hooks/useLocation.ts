import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import * as Location from 'expo-location';

import type { Coordinates } from '@/utils';

const LOCATION_TIMEOUT_MS = 10_000;
const LAST_KNOWN_MAX_AGE_MS = 120_000;

export interface UseLocationResult {
  coords: Coordinates | null;
  status: Location.PermissionStatus;
  isLoading: boolean;
  error: string | null;
  isDenied: boolean;
  canAskAgain: boolean;
  requestPermissionAndLocate: () => Promise<Coordinates | null>;
  refreshLocation: () => Promise<Coordinates | null>;
  openAppSettings: () => Promise<void>;
}

function toCoordinates(location: Location.LocationObject): Coordinates {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Tiempo de espera agotado al obtener la ubicación.'));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

/**
 * Offline-first foreground location hook built on `expo-location`.
 * Gracefully handles permission denials, disabled GPS services, and timeouts
 * without crashing the app.
 */
export function useLocation(): UseLocationResult {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [status, setStatus] = useState<Location.PermissionStatus>(
    Location.PermissionStatus.UNDETERMINED
  );
  const [canAskAgain, setCanAskAgain] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    void (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (!isMountedRef.current) return;
        setStatus(perm.status);
        setCanAskAgain(perm.canAskAgain);
      } catch {
        // Keep undetermined state if permission check fails
      }
    })();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchCurrentCoords = useCallback(async (): Promise<Coordinates | null> => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () =>
      isMountedRef.current && requestIdRef.current === requestId;

    if (isCurrent()) {
      setIsLoading(true);
      setError(null);
    }

    try {
      const providerStatus = await Location.getProviderStatusAsync();
      if (!providerStatus.locationServicesEnabled) {
        if (isCurrent()) {
          setError('El GPS está desactivado. Actívalo para ordenar o detectar lugares cercanos.');
        }
        return null;
      }

      const lastKnown = await Location.getLastKnownPositionAsync({
        maxAge: LAST_KNOWN_MAX_AGE_MS,
      });

      if (lastKnown) {
        const quickCoords = toCoordinates(lastKnown);
        if (isCurrent()) {
          setCoords(quickCoords);
        }
        return quickCoords;
      }

      const current = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        }),
        LOCATION_TIMEOUT_MS
      );

      const resolvedCoords = toCoordinates(current);
      if (isCurrent()) {
        setCoords(resolvedCoords);
        setError(null);
      }
      return resolvedCoords;
    } catch (err) {
      console.warn('[useLocation] No se pudo obtener la ubicación:', err);
      if (isCurrent()) {
        setError('No se pudo obtener tu ubicación actual. Puedes continuar sin GPS.');
      }
      return null;
    } finally {
      if (isCurrent()) {
        setIsLoading(false);
      }
    }
  }, []);

  const requestPermissionAndLocate = useCallback(async (): Promise<Coordinates | null> => {
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (isMountedRef.current) {
        setStatus(perm.status);
        setCanAskAgain(perm.canAskAgain);
      }

      if (!perm.granted) {
        if (isMountedRef.current) {
          setError('Permiso de ubicación denegado. Puedes seguir usando la app sin GPS.');
        }
        return null;
      }

      return await fetchCurrentCoords();
    } catch (err) {
      console.warn('[useLocation] Error al solicitar permiso de ubicación:', err);
      if (isMountedRef.current) {
        setError('No se pudo solicitar el permiso de ubicación.');
      }
      return null;
    }
  }, [fetchCurrentCoords]);

  const refreshLocation = useCallback(async (): Promise<Coordinates | null> => {
    try {
      const perm = await Location.getForegroundPermissionsAsync();
      if (isMountedRef.current) {
        setStatus(perm.status);
        setCanAskAgain(perm.canAskAgain);
      }

      if (!perm.granted) {
        if (isMountedRef.current) {
          setError('Permiso de ubicación denegado. Puedes seguir usando la app sin GPS.');
        }
        return null;
      }

      return await fetchCurrentCoords();
    } catch (err) {
      console.warn('[useLocation] Error al verificar permiso de ubicación:', err);
      if (isMountedRef.current) {
        setError('No se pudo verificar el permiso de ubicación.');
      }
      return null;
    }
  }, [fetchCurrentCoords]);

  const openAppSettings = useCallback(async (): Promise<void> => {
    try {
      await Linking.openSettings();
    } catch (err) {
      console.warn('[useLocation] No se pudo abrir la configuración:', err);
    }
  }, []);

  const isDenied = status === Location.PermissionStatus.DENIED;

  return {
    coords,
    status,
    isLoading,
    error,
    isDenied,
    canAskAgain,
    requestPermissionAndLocate,
    refreshLocation,
    openAppSettings,
  };
}
