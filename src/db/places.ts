import * as Crypto from 'expo-crypto';

import { getDatabase, runInTransaction } from './client';
import type {
  CreatePlaceInput,
  DeleteResult,
  Place,
  PlaceWithMeta,
  UpdatePlaceInput,
  UpdatePlaceResult,
} from '@/types';

interface PlaceRow {
  id: string;
  name: string;
  address_reference: string | null;
  latitude: number | null;
  longitude: number | null;
  cover_photo_uri: string | null;
  created_at: number;
  updated_at: number;
}

interface PlaceWithCountRow extends PlaceRow {
  product_count: number;
}

interface PreviewPhotoRow {
  place_id: string;
  photo_uri: string;
}

interface PhotoUriRow {
  photo_uri: string | null;
}

function mapPlaceRow(row: PlaceRow): Place {
  return {
    id: row.id,
    name: row.name,
    addressReference: row.address_reference,
    latitude: row.latitude,
    longitude: row.longitude,
    coverPhotoUri: row.cover_photo_uri,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeCoordinates(
  rawLat: number | null | undefined,
  rawLng: number | null | undefined
): { latitude: number | null; longitude: number | null } {
  const hasLat = rawLat !== undefined && rawLat !== null;
  const hasLng = rawLng !== undefined && rawLng !== null;

  if (!hasLat && !hasLng) {
    return { latitude: null, longitude: null };
  }

  if (typeof rawLat !== 'number' || typeof rawLng !== 'number') {
    throw new Error('Debes proporcionar latitud y longitud juntas.');
  }

  if (!Number.isFinite(rawLat) || !Number.isFinite(rawLng)) {
    throw new Error('Las coordenadas deben ser números válidos.');
  }

  if (rawLat < -90 || rawLat > 90) {
    throw new Error('La latitud debe estar entre -90 y 90.');
  }

  if (rawLng < -180 || rawLng > 180) {
    throw new Error('La longitud debe estar entre -180 y 180.');
  }

  return { latitude: rawLat, longitude: rawLng };
}

function validatePlaceName(rawName: string): string {
  const name = rawName.trim();
  if (name.length === 0) {
    throw new Error('El nombre del lugar es obligatorio.');
  }
  return name;
}

export async function getPlacesWithMeta(): Promise<PlaceWithMeta[]> {
  const db = await getDatabase();

  const placeRows = await db.getAllAsync<PlaceWithCountRow>(`
    SELECT
      p.id,
      p.name,
      p.address_reference,
      p.latitude,
      p.longitude,
      p.cover_photo_uri,
      p.created_at,
      p.updated_at,
      COUNT(pr.id) AS product_count
    FROM places p
    LEFT JOIN products pr ON pr.place_id = p.id
    GROUP BY p.id
    ORDER BY p.updated_at DESC;
  `);

  if (placeRows.length === 0) {
    return [];
  }

  const previewRows = await db.getAllAsync<PreviewPhotoRow>(`
    SELECT place_id, photo_uri
    FROM products
    WHERE photo_uri IS NOT NULL AND TRIM(photo_uri) <> ''
    ORDER BY updated_at DESC;
  `);

  const previewsByPlace = new Map<string, string[]>();
  for (const row of previewRows) {
    const existing = previewsByPlace.get(row.place_id);
    if (!existing) {
      previewsByPlace.set(row.place_id, [row.photo_uri]);
    } else if (existing.length < 4) {
      existing.push(row.photo_uri);
    }
  }

  return placeRows.map((row) => ({
    ...mapPlaceRow(row),
    productCount: row.product_count,
    previewPhotoUris: previewsByPlace.get(row.id) ?? [],
  }));
}

export async function getPlaceById(id: string): Promise<PlaceWithMeta | null> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<PlaceWithCountRow>(
    `
      SELECT
        p.id,
        p.name,
        p.address_reference,
        p.latitude,
        p.longitude,
        p.cover_photo_uri,
        p.created_at,
        p.updated_at,
        COUNT(pr.id) AS product_count
      FROM places p
      LEFT JOIN products pr ON pr.place_id = p.id
      WHERE p.id = ?
      GROUP BY p.id;
    `,
    [id]
  );

  if (!row) {
    return null;
  }

  const previewRows = await db.getAllAsync<PreviewPhotoRow>(
    `
      SELECT place_id, photo_uri
      FROM products
      WHERE place_id = ?
        AND photo_uri IS NOT NULL
        AND TRIM(photo_uri) <> ''
      ORDER BY updated_at DESC
      LIMIT 4;
    `,
    [id]
  );

  return {
    ...mapPlaceRow(row),
    productCount: row.product_count,
    previewPhotoUris: previewRows.map((item) => item.photo_uri),
  };
}

export async function createPlace(input: CreatePlaceInput): Promise<Place> {
  const db = await getDatabase();
  const id = Crypto.randomUUID();
  const now = Date.now();
  const name = validatePlaceName(input.name);
  const addressReference = normalizeOptionalText(input.addressReference);
  const { latitude, longitude } = normalizeCoordinates(
    input.latitude,
    input.longitude
  );
  const coverPhotoUri = normalizeOptionalText(input.coverPhotoUri);

  await db.runAsync(
    `
      INSERT INTO places (
        id,
        name,
        address_reference,
        latitude,
        longitude,
        cover_photo_uri,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
    `,
    [id, name, addressReference, latitude, longitude, coverPhotoUri, now, now]
  );

  return {
    id,
    name,
    addressReference,
    latitude,
    longitude,
    coverPhotoUri,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updatePlace(
  id: string,
  input: UpdatePlaceInput
): Promise<UpdatePlaceResult> {
  return runInTransaction(async (db) => {
    const existing = await db.getFirstAsync<PlaceRow>(
      'SELECT * FROM places WHERE id = ?;',
      [id]
    );

    if (!existing) {
      throw new Error('El lugar especificado no existe.');
    }

    const name =
      input.name !== undefined ? validatePlaceName(input.name) : existing.name;
    const addressReference =
      input.addressReference !== undefined
        ? normalizeOptionalText(input.addressReference)
        : existing.address_reference;

    const rawLat =
      input.latitude !== undefined ? input.latitude : existing.latitude;
    const rawLng =
      input.longitude !== undefined ? input.longitude : existing.longitude;
    const { latitude, longitude } = normalizeCoordinates(rawLat, rawLng);

    const coverPhotoUri =
      input.coverPhotoUri !== undefined
        ? normalizeOptionalText(input.coverPhotoUri)
        : existing.cover_photo_uri;

    const updatedAt = Date.now();

    await db.runAsync(
      `
        UPDATE places
        SET
          name = ?,
          address_reference = ?,
          latitude = ?,
          longitude = ?,
          cover_photo_uri = ?,
          updated_at = ?
        WHERE id = ?;
      `,
      [
        name,
        addressReference,
        latitude,
        longitude,
        coverPhotoUri,
        updatedAt,
        id,
      ]
    );

    const replacedCoverPhotoUri =
      existing.cover_photo_uri !== null &&
      existing.cover_photo_uri !== coverPhotoUri
        ? existing.cover_photo_uri
        : null;

    return {
      place: {
        id,
        name,
        addressReference,
        latitude,
        longitude,
        coverPhotoUri,
        createdAt: existing.created_at,
        updatedAt,
      },
      replacedCoverPhotoUri,
    };
  });
}

export async function deletePlace(id: string): Promise<DeleteResult> {
  return runInTransaction(async (db) => {
    const uris = new Set<string>();

    const placeRow = await db.getFirstAsync<{ cover_photo_uri: string | null }>(
      'SELECT cover_photo_uri FROM places WHERE id = ?;',
      [id]
    );

    if (!placeRow) {
      throw new Error('El lugar especificado no existe.');
    }

    if (placeRow.cover_photo_uri && placeRow.cover_photo_uri.trim().length > 0) {
      uris.add(placeRow.cover_photo_uri);
    }

    const productPhotos = await db.getAllAsync<PhotoUriRow>(
      `
        SELECT photo_uri
        FROM products
        WHERE place_id = ?
          AND photo_uri IS NOT NULL
          AND TRIM(photo_uri) <> '';
      `,
      [id]
    );

    for (const row of productPhotos) {
      if (row.photo_uri) {
        uris.add(row.photo_uri);
      }
    }

    await db.runAsync('DELETE FROM places WHERE id = ?;', [id]);

    return { deletedPhotoUris: Array.from(uris) };
  });
}
