import * as Crypto from 'expo-crypto';

import { getDatabase } from './client';
import type { Tag } from '@/types';

interface TagRow {
  id: string;
  name: string;
}

function mapTagRow(row: TagRow): Tag {
  return {
    id: row.id,
    name: row.name,
  };
}

export async function getAllTags(): Promise<Tag[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TagRow>(
    'SELECT id, name FROM tags ORDER BY name COLLATE NOCASE ASC;'
  );
  return rows.map(mapTagRow);
}

export async function createOrGetTag(rawName: string): Promise<Tag> {
  const name = rawName.trim();
  if (name.length === 0) {
    throw new Error('El nombre de la etiqueta es obligatorio.');
  }

  const db = await getDatabase();

  const existing = await db.getFirstAsync<TagRow>(
    'SELECT id, name FROM tags WHERE name = ? COLLATE NOCASE;',
    [name]
  );

  if (existing) {
    return mapTagRow(existing);
  }

  const id = Crypto.randomUUID();
  await db.runAsync(
    'INSERT OR IGNORE INTO tags (id, name) VALUES (?, ?);',
    [id, name]
  );

  const persisted = await db.getFirstAsync<TagRow>(
    'SELECT id, name FROM tags WHERE name = ? COLLATE NOCASE;',
    [name]
  );

  if (!persisted) {
    throw new Error('No se pudo crear la etiqueta.');
  }

  return mapTagRow(persisted);
}

export async function deleteTag(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM tags WHERE id = ?;', [id]);
}
