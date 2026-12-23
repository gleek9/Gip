const DEFAULT_LOCALE = 'es-MX';

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

function toValidDate(timestampMs: number): Date | null {
  if (!Number.isFinite(timestampMs)) {
    return null;
  }
  const date = new Date(timestampMs);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a Unix timestamp (ms) into a short Spanish date, e.g. "22 dic 2026".
 */
export function formatDateShort(timestampMs: number): string {
  const date = toValidDate(timestampMs);
  if (!date) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(DEFAULT_LOCALE, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
      .format(date)
      .replace(/\.$/, '')
      .replace(' de ', ' ')
      .replace(' de ', ' ');
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Formats a Unix timestamp (ms) into a readable Spanish date and time, e.g. "22 dic 2026, 20:30".
 */
export function formatDateTime(timestampMs: number): string {
  const date = toValidDate(timestampMs);
  if (!date) {
    return '';
  }

  const datePart = formatDateShort(timestampMs);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return `${datePart}, ${hours}:${minutes}`;
}

/**
 * Formats a Unix timestamp (ms) relative to `nowMs` in natural Spanish.
 * Falls back to `formatDateShort` for dates older than 7 days.
 */
export function formatRelativeDate(
  timestampMs: number,
  nowMs: number = Date.now()
): string {
  const date = toValidDate(timestampMs);
  if (!date) {
    return '';
  }

  const diffMs = nowMs - timestampMs;
  if (diffMs < 0) {
    return formatDateShort(timestampMs);
  }

  if (diffMs < MS_PER_MINUTE) {
    return 'Hace un momento';
  }

  if (diffMs < MS_PER_HOUR) {
    const minutes = Math.floor(diffMs / MS_PER_MINUTE);
    return `Hace ${minutes} min`;
  }

  if (diffMs < MS_PER_DAY) {
    const hours = Math.floor(diffMs / MS_PER_HOUR);
    return `Hace ${hours} h`;
  }

  const days = Math.floor(diffMs / MS_PER_DAY);
  if (days === 1) {
    return 'Ayer';
  }

  if (days < 7) {
    return `Hace ${days} días`;
  }

  return formatDateShort(timestampMs);
}
