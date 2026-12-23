import type { SQLiteDatabase } from 'expo-sqlite';

import { DEMO_PHOTO_URIS } from '@/constants/demoAssets';

const DEMO_SEEDED_KEY = 'demo_seeded';

interface SettingRow {
  value: string;
}

interface CountRow {
  count: number;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * Seeds realistic offline demo places, products, tags, and price history once
 * on a completely fresh install (when `demo_seeded` is not set and `places` is
 * empty). Deleting demo items afterwards will never re-seed them.
 */
export async function seedDemoDataIfNeeded(db: SQLiteDatabase): Promise<void> {
  const flag = await db.getFirstAsync<SettingRow>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [DEMO_SEEDED_KEY]
  );

  if (flag?.value === '1') {
    return;
  }

  const placeCount = await db.getFirstAsync<CountRow>(
    'SELECT COUNT(*) AS count FROM places;'
  );

  if ((placeCount?.count ?? 0) > 0) {
    await db.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, '1')
       ON CONFLICT(key) DO UPDATE SET value = '1';`,
      [DEMO_SEEDED_KEY]
    );
    return;
  }

  const now = Date.now();

  await db.withTransactionAsync(async () => {
    // Tags
    const tags = [
      { id: 'demo-tag-verduras', name: 'Verduras' },
      { id: 'demo-tag-frutas', name: 'Frutas' },
      { id: 'demo-tag-mayoreo', name: 'Mayoreo' },
      { id: 'demo-tag-abarrotes', name: 'Abarrotes' },
      { id: 'demo-tag-envases', name: 'Envases' },
      { id: 'demo-tag-empaque', name: 'Empaque' },
    ];

    for (const tag of tags) {
      await db.runAsync(
        'INSERT OR IGNORE INTO tags (id, name) VALUES (?, ?);',
        [tag.id, tag.name]
      );
    }

    // Places (ordered by updated_at DESC: Central de Abastos is hero/featured)
    const places = [
      {
        id: 'demo-place-central',
        name: 'Central de Abastos',
        addressReference: 'Pasillo 4, Local 12',
        latitude: 19.3712,
        longitude: -99.0928,
        coverPhotoUri: DEMO_PHOTO_URIS.centralAbastos,
        createdAt: now - 3 * DAY_MS,
        updatedAt: now - 10 * MINUTE_MS,
      },
      {
        id: 'demo-place-abarrotes',
        name: 'Abarrotes Don Pepe',
        addressReference: 'Pasillo 2',
        latitude: 19.3724,
        longitude: -99.0915,
        coverPhotoUri: DEMO_PHOTO_URIS.abarrotesDonPepe,
        createdAt: now - 5 * DAY_MS,
        updatedAt: now - 2 * HOUR_MS,
      },
      {
        id: 'demo-place-plasticos',
        name: 'Local 38 - Plásticos y Envases',
        addressReference: 'Pasillo 5, Local 38',
        latitude: 19.3705,
        longitude: -99.0941,
        coverPhotoUri: DEMO_PHOTO_URIS.local38Plasticos,
        createdAt: now - 7 * DAY_MS,
        updatedAt: now - 1 * DAY_MS,
      },
    ];

    for (const place of places) {
      await db.runAsync(
        `INSERT OR IGNORE INTO places (
          id, name, address_reference, latitude, longitude, cover_photo_uri, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          place.id,
          place.name,
          place.addressReference,
          place.latitude,
          place.longitude,
          place.coverPhotoUri,
          place.createdAt,
          place.updatedAt,
        ]
      );
    }

    // Products
    const products = [
      {
        id: 'demo-prod-tomate',
        placeId: 'demo-place-central',
        name: 'Tomate saladet',
        photoUri: DEMO_PHOTO_URIS.tomateSaladet,
        currentPrice: 22,
        previousPrice: 37,
        unit: 'kg',
        notes: 'Caja de 20 kg a mejor precio antes de las 8 am.',
        createdAt: now - 3 * DAY_MS,
        updatedAt: now - 10 * MINUTE_MS,
        tagIds: ['demo-tag-verduras', 'demo-tag-mayoreo'],
        history: [
          { id: 'demo-hist-tomate-1', price: 37, recordedAt: now - 3 * DAY_MS },
          { id: 'demo-hist-tomate-2', price: 22, recordedAt: now - 10 * MINUTE_MS },
        ],
      },
      {
        id: 'demo-prod-aguacate',
        placeId: 'demo-place-central',
        name: 'Aguacate Hass',
        photoUri: DEMO_PHOTO_URIS.aguacateHass,
        currentPrice: 45,
        previousPrice: 42,
        unit: 'kg',
        notes: 'Calibre mediano, listo para entrega en 2 días.',
        createdAt: now - 2 * DAY_MS,
        updatedAt: now - 40 * MINUTE_MS,
        tagIds: ['demo-tag-frutas'],
        history: [
          { id: 'demo-hist-aguacate-1', price: 42, recordedAt: now - 2 * DAY_MS },
          { id: 'demo-hist-aguacate-2', price: 45, recordedAt: now - 40 * MINUTE_MS },
        ],
      },
      {
        id: 'demo-prod-cebolla',
        placeId: 'demo-place-central',
        name: 'Cebolla blanca',
        photoUri: null,
        currentPrice: 28,
        previousPrice: null,
        unit: 'kg',
        notes: 'Arpilla limpia de primera.',
        createdAt: now - 1 * DAY_MS,
        updatedAt: now - 1 * DAY_MS,
        tagIds: ['demo-tag-verduras'],
        history: [
          { id: 'demo-hist-cebolla-1', price: 28, recordedAt: now - 1 * DAY_MS },
        ],
      },
      {
        id: 'demo-prod-frijol',
        placeId: 'demo-place-abarrotes',
        name: 'Frijol negro',
        photoUri: null,
        currentPrice: 34,
        previousPrice: 38,
        unit: 'kg',
        notes: 'Mayoreo a partir de bulto de 25 kg.',
        createdAt: now - 5 * DAY_MS,
        updatedAt: now - 2 * HOUR_MS,
        tagIds: ['demo-tag-mayoreo', 'demo-tag-abarrotes'],
        history: [
          { id: 'demo-hist-frijol-1', price: 38, recordedAt: now - 5 * DAY_MS },
          { id: 'demo-hist-frijol-2', price: 34, recordedAt: now - 2 * HOUR_MS },
        ],
      },
      {
        id: 'demo-prod-arroz',
        placeId: 'demo-place-abarrotes',
        name: 'Arroz súper extra',
        photoUri: null,
        currentPrice: 26,
        previousPrice: null,
        unit: 'kg',
        notes: 'Grano entero nacional.',
        createdAt: now - 4 * DAY_MS,
        updatedAt: now - 4 * DAY_MS,
        tagIds: ['demo-tag-abarrotes'],
        history: [
          { id: 'demo-hist-arroz-1', price: 26, recordedAt: now - 4 * DAY_MS },
        ],
      },
      {
        id: 'demo-prod-chile',
        placeId: 'demo-place-abarrotes',
        name: 'Chile guajillo',
        photoUri: null,
        currentPrice: 95,
        previousPrice: null,
        unit: 'kg',
        notes: 'Seco de primera, sin semilla.',
        createdAt: now - 3 * DAY_MS,
        updatedAt: now - 3 * DAY_MS,
        tagIds: ['demo-tag-abarrotes'],
        history: [
          { id: 'demo-hist-chile-1', price: 95, recordedAt: now - 3 * DAY_MS },
        ],
      },
      {
        id: 'demo-prod-contenedor',
        placeId: 'demo-place-plasticos',
        name: 'Contenedor 1 L con tapa',
        photoUri: null,
        currentPrice: 68,
        previousPrice: null,
        unit: 'paquete',
        notes: 'Paquete con 25 piezas grado alimenticio.',
        createdAt: now - 7 * DAY_MS,
        updatedAt: now - 1 * DAY_MS,
        tagIds: ['demo-tag-envases'],
        history: [
          { id: 'demo-hist-contenedor-1', price: 68, recordedAt: now - 1 * DAY_MS },
        ],
      },
      {
        id: 'demo-prod-caja',
        placeId: 'demo-place-plasticos',
        name: 'Caja organizadora reforzada',
        photoUri: null,
        currentPrice: 145,
        previousPrice: null,
        unit: 'pieza',
        notes: 'Apilable, varios colores disponibles.',
        createdAt: now - 6 * DAY_MS,
        updatedAt: now - 2 * DAY_MS,
        tagIds: ['demo-tag-envases', 'demo-tag-mayoreo'],
        history: [
          { id: 'demo-hist-caja-1', price: 145, recordedAt: now - 2 * DAY_MS },
        ],
      },
      {
        id: 'demo-prod-bolsa',
        placeId: 'demo-place-plasticos',
        name: 'Bolsa térmica mediana',
        photoUri: null,
        currentPrice: 110,
        previousPrice: null,
        unit: 'paquete',
        notes: 'Ideal para entregas de alimentos.',
        createdAt: now - 4 * DAY_MS,
        updatedAt: now - 4 * DAY_MS,
        tagIds: ['demo-tag-empaque'],
        history: [
          { id: 'demo-hist-bolsa-1', price: 110, recordedAt: now - 4 * DAY_MS },
        ],
      },
    ];

    for (const product of products) {
      await db.runAsync(
        `INSERT OR IGNORE INTO products (
          id, place_id, name, photo_uri, current_price, previous_price, unit, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          product.id,
          product.placeId,
          product.name,
          product.photoUri,
          product.currentPrice,
          product.previousPrice,
          product.unit,
          product.notes,
          product.createdAt,
          product.updatedAt,
        ]
      );

      for (const tagId of product.tagIds) {
        await db.runAsync(
          'INSERT OR IGNORE INTO product_tags (product_id, tag_id) VALUES (?, ?);',
          [product.id, tagId]
        );
      }

      for (const entry of product.history) {
        await db.runAsync(
          `INSERT OR IGNORE INTO price_history (id, product_id, price, recorded_at)
           VALUES (?, ?, ?, ?);`,
          [entry.id, product.id, entry.price, entry.recordedAt]
        );
      }
    }

    await db.runAsync(
      `INSERT INTO app_settings (key, value) VALUES (?, '1')
       ON CONFLICT(key) DO UPDATE SET value = '1';`,
      [DEMO_SEEDED_KEY]
    );
  });
}
