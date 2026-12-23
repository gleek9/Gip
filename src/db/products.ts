import * as Crypto from 'expo-crypto';

import { getDatabase, runInTransaction } from './client';
import { getLastUsedUnitSetting } from './settings';
import { SALE_UNITS } from '@/types';
import type {
  CreateProductInput,
  DeleteResult,
  PriceHistoryEntry,
  Product,
  SaleUnit,
  Tag,
  UpdateProductInput,
  UpdateProductResult,
} from '@/types';

interface ProductRow {
  id: string;
  place_id: string;
  name: string;
  photo_uri: string | null;
  current_price: number;
  previous_price: number | null;
  unit: string;
  notes: string | null;
  created_at: number;
  updated_at: number;
}

interface ProductTagJoinRow {
  product_id: string;
  tag_id: string;
  tag_name: string;
}

interface PriceHistoryRow {
  id: string;
  product_id: string;
  price: number;
  recorded_at: number;
}

interface UnitUsageRow {
  unit: string;
  usage_count: number;
  last_used: number;
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function validateProductName(rawName: string): string {
  const name = rawName.trim();
  if (name.length === 0) {
    throw new Error('El nombre del producto es obligatorio.');
  }
  return name;
}

function validatePrice(price: number): number {
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('El precio debe ser un número mayor a 0.');
  }
  return price;
}

function normalizeUnit(rawUnit: string | undefined): SaleUnit {
  if (!rawUnit) {
    return 'pieza';
  }
  const trimmed = rawUnit.trim().toLowerCase();
  const match = SALE_UNITS.find((u) => u === trimmed);
  return match ?? 'otro';
}

function deduplicateIds(ids: string[] | undefined): string[] {
  if (!ids || ids.length === 0) {
    return [];
  }
  return Array.from(new Set(ids));
}

function mapProductRow(row: ProductRow, tags: Tag[]): Product {
  return {
    id: row.id,
    placeId: row.place_id,
    name: row.name,
    photoUri: row.photo_uri,
    currentPrice: row.current_price,
    previousPrice: row.previous_price,
    unit: normalizeUnit(row.unit),
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    tags,
  };
}

function mapPriceHistoryRow(row: PriceHistoryRow): PriceHistoryEntry {
  return {
    id: row.id,
    productId: row.product_id,
    price: row.price,
    recordedAt: row.recorded_at,
  };
}

async function fetchTagsForProductIds(
  productIds: string[]
): Promise<Map<string, Tag[]>> {
  const tagsMap = new Map<string, Tag[]>();
  if (productIds.length === 0) {
    return tagsMap;
  }

  const db = await getDatabase();
  const placeholders = productIds.map(() => '?').join(', ');

  const rows = await db.getAllAsync<ProductTagJoinRow>(
    `
      SELECT
        pt.product_id,
        t.id AS tag_id,
        t.name AS tag_name
      FROM product_tags pt
      INNER JOIN tags t ON t.id = pt.tag_id
      WHERE pt.product_id IN (${placeholders})
      ORDER BY t.name COLLATE NOCASE ASC;
    `,
    productIds
  );

  for (const row of rows) {
    const tag: Tag = { id: row.tag_id, name: row.tag_name };
    const existing = tagsMap.get(row.product_id);
    if (existing) {
      existing.push(tag);
    } else {
      tagsMap.set(row.product_id, [tag]);
    }
  }

  return tagsMap;
}

export async function getProductsByPlace(placeId: string): Promise<Product[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<ProductRow>(
    `
      SELECT
        id,
        place_id,
        name,
        photo_uri,
        current_price,
        previous_price,
        unit,
        notes,
        created_at,
        updated_at
      FROM products
      WHERE place_id = ?
      ORDER BY updated_at DESC;
    `,
    [placeId]
  );

  if (rows.length === 0) {
    return [];
  }

  const tagsMap = await fetchTagsForProductIds(rows.map((row) => row.id));

  return rows.map((row) => mapProductRow(row, tagsMap.get(row.id) ?? []));
}

export async function getProductById(id: string): Promise<Product | null> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<ProductRow>(
    `
      SELECT
        id,
        place_id,
        name,
        photo_uri,
        current_price,
        previous_price,
        unit,
        notes,
        created_at,
        updated_at
      FROM products
      WHERE id = ?;
    `,
    [id]
  );

  if (!row) {
    return null;
  }

  const tagsMap = await fetchTagsForProductIds([row.id]);
  return mapProductRow(row, tagsMap.get(row.id) ?? []);
}

export async function getPriceHistory(
  productId: string
): Promise<PriceHistoryEntry[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<PriceHistoryRow>(
    `
      SELECT id, product_id, price, recorded_at
      FROM price_history
      WHERE product_id = ?
      ORDER BY recorded_at DESC, rowid DESC;
    `,
    [productId]
  );

  return rows.map(mapPriceHistoryRow);
}

export async function createProduct(
  input: CreateProductInput
): Promise<Product> {
  const id = Crypto.randomUUID();
  const historyId = Crypto.randomUUID();
  const now = Date.now();
  const name = validateProductName(input.name);
  const currentPrice = validatePrice(input.currentPrice);
  const unit = normalizeUnit(input.unit);
  const photoUri = normalizeOptionalText(input.photoUri);
  const notes = normalizeOptionalText(input.notes);
  const tagIds = deduplicateIds(input.tagIds);

  await runInTransaction(async (db) => {
    await db.runAsync(
      `
        INSERT INTO products (
          id,
          place_id,
          name,
          photo_uri,
          current_price,
          previous_price,
          unit,
          notes,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?);
      `,
      [id, input.placeId, name, photoUri, currentPrice, unit, notes, now, now]
    );

    for (const tagId of tagIds) {
      await db.runAsync(
        'INSERT INTO product_tags (product_id, tag_id) VALUES (?, ?);',
        [id, tagId]
      );
    }

    await db.runAsync(
      `
        INSERT INTO price_history (id, product_id, price, recorded_at)
        VALUES (?, ?, ?, ?);
      `,
      [historyId, id, currentPrice, now]
    );

    await db.runAsync('UPDATE places SET updated_at = ? WHERE id = ?;', [
      now,
      input.placeId,
    ]);
  });

  const created = await getProductById(id);
  if (!created) {
    throw new Error('No se pudo recuperar el producto recién creado.');
  }
  return created;
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput
): Promise<UpdateProductResult> {
  const replacedPhotoUri = await runInTransaction(async (db) => {
    const existing = await db.getFirstAsync<ProductRow>(
      'SELECT * FROM products WHERE id = ?;',
      [id]
    );

    if (!existing) {
      throw new Error('El producto especificado no existe.');
    }

    const nextPlaceId = input.placeId ?? existing.place_id;
    const nextName =
      input.name !== undefined ? validateProductName(input.name) : existing.name;
    const nextPhotoUri =
      input.photoUri !== undefined
        ? normalizeOptionalText(input.photoUri)
        : existing.photo_uri;
    const nextPrice =
      input.currentPrice !== undefined
        ? validatePrice(input.currentPrice)
        : existing.current_price;
    const nextUnit =
      input.unit !== undefined
        ? normalizeUnit(input.unit)
        : normalizeUnit(existing.unit);
    const nextNotes =
      input.notes !== undefined
        ? normalizeOptionalText(input.notes)
        : existing.notes;

    const priceChanged = nextPrice !== existing.current_price;
    const nextPreviousPrice = priceChanged
      ? existing.current_price
      : existing.previous_price;
    const now = Date.now();

    await db.runAsync(
      `
        UPDATE products
        SET
          place_id = ?,
          name = ?,
          photo_uri = ?,
          current_price = ?,
          previous_price = ?,
          unit = ?,
          notes = ?,
          updated_at = ?
        WHERE id = ?;
      `,
      [
        nextPlaceId,
        nextName,
        nextPhotoUri,
        nextPrice,
        nextPreviousPrice,
        nextUnit,
        nextNotes,
        now,
        id,
      ]
    );

    if (priceChanged) {
      const historyId = Crypto.randomUUID();
      await db.runAsync(
        `
          INSERT INTO price_history (id, product_id, price, recorded_at)
          VALUES (?, ?, ?, ?);
        `,
        [historyId, id, nextPrice, now]
      );
    }

    if (input.tagIds !== undefined) {
      await db.runAsync('DELETE FROM product_tags WHERE product_id = ?;', [id]);
      const uniqueTagIds = deduplicateIds(input.tagIds);
      for (const tagId of uniqueTagIds) {
        await db.runAsync(
          'INSERT INTO product_tags (product_id, tag_id) VALUES (?, ?);',
          [id, tagId]
        );
      }
    }

    await db.runAsync('UPDATE places SET updated_at = ? WHERE id = ?;', [
      now,
      nextPlaceId,
    ]);
    if (nextPlaceId !== existing.place_id) {
      await db.runAsync('UPDATE places SET updated_at = ? WHERE id = ?;', [
        now,
        existing.place_id,
      ]);
    }

    return existing.photo_uri !== null && existing.photo_uri !== nextPhotoUri
      ? existing.photo_uri
      : null;
  });

  const updated = await getProductById(id);
  if (!updated) {
    throw new Error('No se pudo recuperar el producto actualizado.');
  }

  return {
    product: updated,
    replacedPhotoUri,
  };
}

export async function getUnitUsageOrder(): Promise<SaleUnit[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<UnitUsageRow>(
    `SELECT unit, COUNT(*) AS usage_count, MAX(updated_at) AS last_used
     FROM products
     GROUP BY unit
     ORDER BY usage_count DESC, last_used DESC;`
  );

  const ordered: SaleUnit[] = [];
  const seen = new Set<SaleUnit>();

  for (const row of rows) {
    const normalized = row.unit.trim().toLowerCase();
    const match = SALE_UNITS.find((u) => u === normalized);
    if (match && !seen.has(match)) {
      seen.add(match);
      ordered.push(match);
    }
  }

  if (ordered.length === 0) {
    const lastUsedUnit = await getLastUsedUnitSetting();
    if (lastUsedUnit && !seen.has(lastUsedUnit)) {
      seen.add(lastUsedUnit);
      ordered.push(lastUsedUnit);
    }
  }

  for (const unit of SALE_UNITS) {
    if (!seen.has(unit)) {
      seen.add(unit);
      ordered.push(unit);
    }
  }

  return ordered;
}

export async function searchPlaceIdsByQuery(
  rawQuery: string
): Promise<string[]> {
  const normalized = rawQuery.trim();
  if (normalized.length === 0) {
    return [];
  }

  const escaped = normalized.replace(/[\\%_]/g, '\\$&');
  const pattern = `%${escaped}%`;
  const db = await getDatabase();

  const rows = await db.getAllAsync<{ id: string }>(
    `
      SELECT DISTINCT pl.id
      FROM places pl
      LEFT JOIN products pr ON pr.place_id = pl.id
      LEFT JOIN product_tags pt ON pt.product_id = pr.id
      LEFT JOIN tags t ON t.id = pt.tag_id
      WHERE pl.name COLLATE NOCASE LIKE ? ESCAPE '\\'
         OR COALESCE(pl.address_reference, '') COLLATE NOCASE LIKE ? ESCAPE '\\'
         OR COALESCE(pr.name, '') COLLATE NOCASE LIKE ? ESCAPE '\\'
         OR COALESCE(pr.notes, '') COLLATE NOCASE LIKE ? ESCAPE '\\'
         OR COALESCE(t.name, '') COLLATE NOCASE LIKE ? ESCAPE '\\';
    `,
    [pattern, pattern, pattern, pattern, pattern]
  );

  return rows.map((row) => row.id);
}

export async function deleteProduct(id: string): Promise<DeleteResult> {
  return runInTransaction(async (db) => {
    const uris: string[] = [];

    const existing = await db.getFirstAsync<{ photo_uri: string | null }>(
      'SELECT photo_uri FROM products WHERE id = ?;',
      [id]
    );

    if (!existing) {
      throw new Error('El producto especificado no existe.');
    }

    if (existing.photo_uri && existing.photo_uri.trim().length > 0) {
      uris.push(existing.photo_uri);
    }

    await db.runAsync('DELETE FROM products WHERE id = ?;', [id]);

    return { deletedPhotoUris: uris };
  });
}
