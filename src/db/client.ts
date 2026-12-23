import * as SQLite from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { DATABASE_NAME, migrateDatabase } from './schema';
import { seedDemoDataIfNeeded } from './demoSeed';

let databasePromise: Promise<SQLiteDatabase> | null = null;
let transactionQueue: Promise<void> = Promise.resolve();

async function openAndConfigureDatabase(): Promise<SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await migrateDatabase(db);
  await seedDemoDataIfNeeded(db);
  return db;
}

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openAndConfigureDatabase().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}

export async function initializeDatabase(): Promise<void> {
  await getDatabase();
}

export async function runInTransaction<T>(
  fn: (db: SQLiteDatabase) => Promise<T>
): Promise<T> {
  const db = await getDatabase();

  let releaseQueue: () => void = () => {};
  const nextInQueue = new Promise<void>((resolve) => {
    releaseQueue = resolve;
  });

  const previous = transactionQueue;
  transactionQueue = previous.then(() => nextInQueue);

  await previous;

  try {
    let result!: T;
    await db.withTransactionAsync(async () => {
      result = await fn(db);
    });
    return result;
  } finally {
    releaseQueue();
  }
}

export function resetDatabaseConnectionForTests(): void {
  databasePromise = null;
  transactionQueue = Promise.resolve();
}
