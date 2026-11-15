import * as SQLite from 'expo-sqlite';

let connection;
async function database() {
  if (!connection) connection = (async () => {
    const db = await SQLite.openDatabaseAsync('bateponto.db');
    await db.execAsync(`PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS work_versions (
        sequence INTEGER PRIMARY KEY AUTOINCREMENT,
        id TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        config TEXT NOT NULL
      );`);
    return db;
  })();
  return connection;
}

export async function listVersions() {
  const db = await database();
  const rows = await db.getAllAsync('SELECT * FROM work_versions ORDER BY sequence DESC');
  return rows.map(row => ({ id: row.id, sequence: row.sequence, createdAt: row.created_at, config: JSON.parse(row.config) }));
}

export async function saveVersion(config) {
  const db = await database();
  const created = new Date().toISOString();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await db.runAsync('INSERT INTO work_versions (id, created_at, config) VALUES (?, ?, ?)', id, created, JSON.stringify(config));
  return listVersions();
}
