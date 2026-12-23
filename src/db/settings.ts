import { SALE_UNITS } from '@/types';
import type { FabSide, SaleUnit, ThemeMode } from '@/types';

import { getDatabase } from './client';

const THEME_MODE_KEY = 'theme_mode';
const LAST_USED_UNIT_KEY = 'last_used_unit';
const USER_NAME_KEY = 'user_name';
const FAB_SIDE_KEY = 'fab_side';
const PRIVACY_NOTE_DISMISSED_KEY = 'privacy_note_dismissed';
const MAX_USER_NAME_LENGTH = 40;

interface SettingValueRow {
  value: string;
}

function isThemeMode(value: string): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

function isSaleUnit(value: string): value is SaleUnit {
  return (SALE_UNITS as readonly string[]).includes(value);
}

export async function getThemeModeSetting(): Promise<ThemeMode> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingValueRow>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [THEME_MODE_KEY]
  );

  if (!row || !isThemeMode(row.value)) {
    return 'system';
  }

  return row.value;
}

export async function setThemeModeSetting(mode: ThemeMode): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [THEME_MODE_KEY, mode]
  );
}

export async function getLastUsedUnitSetting(): Promise<SaleUnit | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingValueRow>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [LAST_USED_UNIT_KEY]
  );

  if (!row || !isSaleUnit(row.value)) {
    return null;
  }

  return row.value;
}

export async function setLastUsedUnitSetting(unit: SaleUnit): Promise<void> {
  if (!isSaleUnit(unit)) {
    throw new Error('La unidad de medida especificada no es válida.');
  }

  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [LAST_USED_UNIT_KEY, unit]
  );
}

export async function getUserNameSetting(): Promise<string> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingValueRow>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [USER_NAME_KEY]
  );

  if (!row) {
    return '';
  }

  return row.value.trim().slice(0, MAX_USER_NAME_LENGTH);
}

export async function setUserNameSetting(rawName: string): Promise<string> {
  const normalized = rawName.trim().slice(0, MAX_USER_NAME_LENGTH);
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [USER_NAME_KEY, normalized]
  );

  return normalized;
}

function isFabSide(value: string): value is FabSide {
  return value === 'left' || value === 'right';
}

export async function getFabSideSetting(): Promise<FabSide> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingValueRow>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [FAB_SIDE_KEY]
  );

  if (!row || !isFabSide(row.value)) {
    return 'right';
  }

  return row.value;
}

export async function setFabSideSetting(side: FabSide): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [FAB_SIDE_KEY, side]
  );
}

export async function getPrivacyNoteDismissedSetting(): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<SettingValueRow>(
    'SELECT value FROM app_settings WHERE key = ?;',
    [PRIVACY_NOTE_DISMISSED_KEY]
  );

  return row?.value === '1';
}

export async function setPrivacyNoteDismissedSetting(
  dismissed: boolean
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO app_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value;`,
    [PRIVACY_NOTE_DISMISSED_KEY, dismissed ? '1' : '0']
  );
}
