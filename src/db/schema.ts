import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'snapcost.db';
export const SCHEMA_VERSION = 2;

interface UserVersionRow {
  user_version: number;
}

const CREATE_SCHEMA_V1_SQL = `
CREATE TABLE IF NOT EXISTS places (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  address_reference TEXT NULL,
  latitude REAL NULL,
  longitude REAL NULL,
  cover_photo_uri TEXT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY NOT NULL,
  place_id TEXT NOT NULL,
  name TEXT NOT NULL,
  photo_uri TEXT NULL,
  current_price REAL NOT NULL,
  previous_price REAL NULL,
  unit TEXT NOT NULL DEFAULT 'pieza',
  notes TEXT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS price_history (
  id TEXT PRIMARY KEY NOT NULL,
  product_id TEXT NOT NULL,
  price REAL NOT NULL,
  recorded_at INTEGER NOT NULL,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE
);

CREATE TABLE IF NOT EXISTS product_tags (
  product_id TEXT NOT NULL,
  tag_id TEXT NOT NULL,
  PRIMARY KEY (product_id, tag_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_places_updated_at
  ON places(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_place_id
  ON products(place_id);

CREATE INDEX IF NOT EXISTS idx_products_updated_at
  ON products(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_price_history_product_recorded
  ON price_history(product_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_tags_tag_id
  ON product_tags(tag_id);
`;

const CREATE_SCHEMA_V2_SQL = `
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<UserVersionRow>('PRAGMA user_version;');
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion >= SCHEMA_VERSION) {
    return;
  }

  await db.withTransactionAsync(async () => {
    if (currentVersion < 1) {
      await db.execAsync(CREATE_SCHEMA_V1_SQL);
    }

    if (currentVersion < 2) {
      await db.execAsync(CREATE_SCHEMA_V2_SQL);
    }

    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION};`);
  });
}
