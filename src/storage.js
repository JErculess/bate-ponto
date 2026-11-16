import * as SQLite from 'expo-sqlite';
import { newSession, transition, validateProject } from './tracking.mjs';
import { earningsSummary } from './earnings.mjs';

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
      );
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY, state TEXT NOT NULL, revision INTEGER NOT NULL, payload TEXT NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS one_active_session ON sessions ((1)) WHERE state != 'finished';
      CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS earnings (month TEXT PRIMARY KEY, payload TEXT NOT NULL);`);
    return db;
  })();
  try { return await connection; } catch (error) { connection = null; throw error; }
}

export async function listSessions() {
  const db = await database();
  return (await db.getAllAsync('SELECT payload FROM sessions')).map(row => JSON.parse(row.payload)).sort((a, b) => b.startedAt - a.startedAt);
}
export async function recordPunch(activeId, type, version) {
  const db = await database();
  await db.withExclusiveTransactionAsync(async tx => {
    const current = await tx.getFirstAsync("SELECT payload FROM sessions WHERE state != 'finished'");
    const active = current ? JSON.parse(current.payload) : null;
    const now = Date.now();
    if (type === 'start') {
      if (active) throw new Error('Já existe uma jornada em andamento.');
      const session = newSession(`${now}-${Math.random().toString(36).slice(2)}`, version, now);
      await tx.runAsync('INSERT INTO sessions (id, state, revision, payload) VALUES (?, ?, ?, ?)', session.id, session.state, session.revision, JSON.stringify(session));
    } else {
      if (!active || active.id !== activeId) throw new Error('A jornada mudou. Atualize a tela.');
      const next = transition(active, type, now);
      await tx.runAsync('UPDATE sessions SET state = ?, revision = ?, payload = ? WHERE id = ?', next.state, next.revision, JSON.stringify(next), next.id);
    }
  });
  return listSessions();
}
export async function listProjects() {
  const db = await database();
  return (await db.getAllAsync('SELECT payload FROM projects')).map(row => JSON.parse(row.payload)).sort((a, b) => a.deadline.localeCompare(b.deadline));
}
export async function saveProject(project) {
  const clean = validateProject(project); const db = await database();
  const id = clean.id ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await db.runAsync('INSERT INTO projects (id, payload) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload', id, JSON.stringify({ ...clean, id }));
  return listProjects();
}
export async function deleteProject(id) {
  const db = await database(); await db.runAsync('DELETE FROM projects WHERE id = ?', id); return listProjects();
}
export async function getEarnings(month) {
  const db = await database(); const row = await db.getFirstAsync('SELECT payload FROM earnings WHERE month = ?', month);
  return row ? JSON.parse(row.payload) : null;
}
export async function saveEarnings(form) {
  const summary = earningsSummary(form); const db = await database();
  const value = { ...form, cents: summary, savedAt: new Date().toISOString() };
  await db.runAsync('INSERT INTO earnings (month, payload) VALUES (?, ?) ON CONFLICT(month) DO UPDATE SET payload = excluded.payload', form.month, JSON.stringify(value));
  return value;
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
