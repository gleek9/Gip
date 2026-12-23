import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { getDatabase, SCHEMA_VERSION } from '@/db';

export interface BackupCounts {
  places: number;
  products: number;
  historyEntries: number;
  tags: number;
}

export interface ExportBackupResult {
  filename: string;
  counts: BackupCounts;
}

interface BackupPayload {
  app: 'GIP';
  schemaVersion: number;
  exportedAt: string;
  counts: BackupCounts;
  data: {
    places: Record<string, unknown>[];
    products: Record<string, unknown>[];
    price_history: Record<string, unknown>[];
    tags: Record<string, unknown>[];
    product_tags: Record<string, unknown>[];
    app_settings: Record<string, unknown>[];
  };
}

function buildBackupFilename(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `gip-respaldo-${year}-${month}-${day}.json`;
}

/**
 * Exports all SQLite tables into a JSON backup file in `Paths.cache`
 * and opens the native share sheet so the user can save it to Google Drive.
 */
export async function exportBackupToDrive(): Promise<ExportBackupResult> {
  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error(
      'La función para compartir archivos no está disponible en este dispositivo.'
    );
  }

  const db = await getDatabase();

  const [places, products, priceHistory, tags, productTags, appSettings] =
    await Promise.all([
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM places;'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM products;'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM price_history;'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM tags;'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM product_tags;'),
      db.getAllAsync<Record<string, unknown>>('SELECT * FROM app_settings;'),
    ]);

  const counts: BackupCounts = {
    places: places.length,
    products: products.length,
    historyEntries: priceHistory.length,
    tags: tags.length,
  };

  const now = new Date();
  const payload: BackupPayload = {
    app: 'GIP',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    counts,
    data: {
      places,
      products,
      price_history: priceHistory,
      tags,
      product_tags: productTags,
      app_settings: appSettings,
    },
  };

  const filename = buildBackupFilename(now);
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(JSON.stringify(payload, null, 2));

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Guardar respaldo de GIP en Google Drive',
    UTI: 'public.json',
  });

  return { filename, counts };
}
