import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { defaults } from '../src/rules.mjs';
import { emptyEarnings } from '../src/earnings.mjs';
import * as adapter from './sqlite-adapter.mjs';

test('migra banco anterior, preserva configurações, persiste jornada/agenda/ganhos e rejeita dupla entrada', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'bate-ponto-test-'));
  const path = join(directory, 'local.db'); process.env.BATE_PONTO_TEST_DB = path;
  const before = new DatabaseSync(path);
  before.exec('CREATE TABLE work_versions (sequence INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL, config TEXT NOT NULL)');
  before.prepare('INSERT INTO work_versions (id, created_at, config) VALUES (?, ?, ?)').run('old', '2026-11-01', JSON.stringify(defaults)); before.close();
  let source = readFileSync(new URL('../src/storage.js', import.meta.url), 'utf8');
  source = source.replace("'expo-sqlite'", JSON.stringify(new URL('./sqlite-adapter.mjs', import.meta.url).href));
  for (const name of ['tracking', 'earnings']) source = source.replace(`'./${name}.mjs'`, JSON.stringify(new URL(`../src/${name}.mjs`, import.meta.url).href));
  const storage = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  try {
    const versions = await storage.listVersions(); assert.equal(versions.length, 1); assert.equal(versions[0].id, 'old');
    let rows = await storage.recordPunch(null, 'start', versions[0]); const id = rows[0].id;
    await assert.rejects(storage.recordPunch(null, 'start', versions[0]));
    rows = await storage.recordPunch(id, 'break'); assert.equal(rows[0].state, 'paused');
    rows = await storage.recordPunch(id, 'resume'); rows = await storage.recordPunch(id, 'finish');
    assert.equal(rows[0].events.length, 4); assert.equal(rows[0].state, 'finished');
    await assert.rejects(storage.recordPunch(id, 'finish'));
    const projects = await storage.saveProject({ title: 'Projeto A', deadline: '2026-12-01', client: '', notes: '', done: false });
    await storage.saveProject({ ...projects[0], done: true }); assert.equal((await storage.listProjects())[0].done, true);
    await storage.saveEarnings({ ...emptyEarnings('2026-11'), salary1: '1100', salary2: '1100', commission: '350' });
    assert.equal((await storage.getEarnings('2026-11')).cents.total, 255000);
    const reopened = new DatabaseSync(path); assert.equal(reopened.prepare('SELECT count(*) AS n FROM sessions').get().n, 1); assert.equal(reopened.prepare('SELECT count(*) AS n FROM projects').get().n, 1); reopened.close();
    await storage.deleteProject(projects[0].id); assert.equal((await storage.listProjects()).length, 0);
  } finally { adapter.handle?.close(); rmSync(directory, { recursive: true, force: true }); }
});
