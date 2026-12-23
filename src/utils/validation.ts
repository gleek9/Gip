import { parsePriceInput } from './currency';
import type { Coordinates } from './distance';

export type ValidationResult<T> =
  | { valid: true; value: T }
  | { valid: false; error: string };

const MAX_NAME_LENGTH = 120;
const MAX_TAG_LENGTH = 40;

/**
 * Validates and trims a place name.
 */
export function validatePlaceName(raw: string): ValidationResult<string> {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'El nombre del lugar es obligatorio.' };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: `El nombre del lugar no puede exceder ${MAX_NAME_LENGTH} caracteres.`,
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Validates and trims a product name.
 */
export function validateProductName(raw: string): ValidationResult<string> {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: 'El nombre del producto es obligatorio.' };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: `El nombre del producto no puede exceder ${MAX_NAME_LENGTH} caracteres.`,
    };
  }
  return { valid: true, value: trimmed };
}

/**
 * Validates a price provided as a raw string or number. Must be finite and `> 0`.
 */
export function validatePrice(raw: string | number): ValidationResult<number> {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) {
      return { valid: false, error: 'Ingresa un precio válido mayor a 0.' };
    }
    return { valid: true, value: raw };
  }

  const parsed = parsePriceInput(raw);
  if (parsed === null) {
    return { valid: false, error: 'Ingresa un precio válido mayor a 0.' };
  }

  return { valid: true, value: parsed };
}

/**
 * Normalizes a tag name by trimming outer spaces and collapsing internal whitespace.
 */
export function normalizeTagName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/**
 * Validates and normalizes a tag name.
 */
export function validateTagName(raw: string): ValidationResult<string> {
  const normalized = normalizeTagName(raw);
  if (normalized.length === 0) {
    return { valid: false, error: 'El nombre de la etiqueta es obligatorio.' };
  }
  if (normalized.length > MAX_TAG_LENGTH) {
    return {
      valid: false,
      error: `La etiqueta no puede exceder ${MAX_TAG_LENGTH} caracteres.`,
    };
  }
  return { valid: true, value: normalized };
}

/**
 * Validates a latitude/longitude pair. Both may be omitted (`null`/`undefined`),
 * or both must be finite numbers within valid geographic bounds.
 */
export function validateCoordinatesPair(
  lat: number | null | undefined,
  lng: number | null | undefined
): ValidationResult<Coordinates | null> {
  const hasLat = lat !== null && lat !== undefined;
  const hasLng = lng !== null && lng !== undefined;

  if (!hasLat && !hasLng) {
    return { valid: true, value: null };
  }

  if (!hasLat || !hasLng) {
    return {
      valid: false,
      error: 'Debes proporcionar tanto la latitud como la longitud.',
    };
  }

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return {
      valid: false,
      error: 'La latitud debe ser un número entre -90 y 90.',
    };
  }

  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return {
      valid: false,
      error: 'La longitud debe ser un número entre -180 y 180.',
    };
  }

  return {
    valid: true,
    value: { latitude: lat, longitude: lng },
  };
}
