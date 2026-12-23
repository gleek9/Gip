import type { SaleUnit } from '@/types';

const DEFAULT_LOCALE = 'es-MX';
const DEFAULT_CURRENCY = 'MXN';

const UNIT_LABELS: Record<SaleUnit, string> = {
  pieza: 'pieza',
  kg: 'kg',
  metro: 'metro',
  docena: 'docena',
  caja: 'caja',
  paquete: 'paquete',
  litro: 'litro',
  otro: 'otro',
};

/**
 * Formats a numeric amount as a localized currency string (es-MX / MXN by default).
 * Returns a safe fallback when given non-finite values.
 */
export function formatCurrency(
  value: number,
  currencyCode: string = DEFAULT_CURRENCY
): string {
  const safeValue = Number.isFinite(value) ? value : 0;

  try {
    return new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `$${safeValue.toFixed(2)}`;
  }
}

/**
 * Parses a raw user price input string into a positive finite number.
 * Cleans currency symbols, whitespace and handles common `.` / `,` decimal formats.
 * Returns `null` when invalid, non-finite, or `<= 0`.
 */
export function parsePriceInput(raw: string): number | null {
  // Strip surrounding currency symbols, currency codes (e.g. MXN/USD) and outer spaces,
  // while keeping internal whitespace so malformed values like "12 34" are rejected.
  const cleaned = raw
    .trim()
    .replace(/^[^0-9.-]+/, '')
    .replace(/[^0-9.,]+$/, '')
    .trim();

  if (cleaned.length === 0 || /\s/.test(cleaned) || cleaned.includes('-')) {
    return null;
  }

  let normalized: string;

  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
    // US/MX thousands separators with optional decimal point: "1,234.50", "1,250,000"
    normalized = cleaned.replace(/,/g, '');
  } else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    // European thousands separators with optional decimal comma: "1.234,50"
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d+,\d{1,2}$/.test(cleaned)) {
    // Single comma decimal with 1-2 fractional digits: "45,5", "45,50"
    normalized = cleaned.replace(',', '.');
  } else if (/^\d+(\.\d+)?$/.test(cleaned)) {
    // Plain integer or decimal with dot: "45", "45.50"
    normalized = cleaned;
  } else {
    // Reject malformed inputs such as "1,2345", "1,23,4", "45,", multiple dots, etc.
    return null;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return parsed;
}

/**
 * Returns the readable Spanish label for a sale unit.
 */
export function formatUnitLabel(unit: SaleUnit): string {
  return UNIT_LABELS[unit] ?? 'pieza';
}

/**
 * Formats a price alongside its sale unit, e.g. "$45.00 / kg".
 */
export function formatPriceWithUnit(
  price: number,
  unit: SaleUnit,
  currencyCode: string = DEFAULT_CURRENCY
): string {
  return `${formatCurrency(price, currencyCode)} / ${formatUnitLabel(unit)}`;
}
