// Adaptador de teste: executa o mesmo SQL em SQLite real do Node.
import { DatabaseSync } from 'node:sqlite';
export let handle;
export async function openDatabaseAsync() {
  handle = new DatabaseSync(process.env.BATE_PONTO_TEST_DB);
  const db = {
    execAsync: async sql => handle.exec(sql),
    runAsync: async (sql, ...args) => handle.prepare(sql).run(...args),
    getAllAsync: async (sql, ...args) => handle.prepare(sql).all(...args),
    getFirstAsync: async (sql, ...args) => handle.prepare(sql).get(...args),
    withExclusiveTransactionAsync: async task => { handle.exec('BEGIN IMMEDIATE'); try { await task(db); handle.exec('COMMIT'); } catch (error) { handle.exec('ROLLBACK'); throw error; } },
  };
  return db;
}
