import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, summarize, validate, versionForDate } from '../src/rules.mjs';

test('08–19 com almoço 13–15 soma 9h/dia e 45h/semana', () => {
  const result = summarize(defaults);
  assert.equal(result.worked, 540);
  assert.equal(result.weekly, 2700);
  assert.equal(result.aboveWeekly, 60);
  assert.equal(result.hourly, 10);
  assert.equal(result.overtime, 15);
});
test('rejeita horários inválidos, datas inexistentes e adicional inferior ao mínimo', () => {
  for (const change of [{ start: '25:00' }, { lunchEnd: '12:00' }, { divisor: '0' }, { extraPercent: '49' }, { effectiveFrom: '2026-02-30' }, { salary: '' }]) {
    assert.throws(() => validate({ ...defaults, ...change }));
  }
});
test('versão futura não altera configuração vigente e correção tem desempate determinístico', () => {
  const versions = [
    { sequence: 1, config: { ...defaults, effectiveFrom: '2026-01-01' } },
    { sequence: 2, config: { ...defaults, effectiveFrom: '2026-12-01' } },
    { sequence: 3, config: { ...defaults, effectiveFrom: '2026-01-01', salary: '2300' } },
  ];
  assert.equal(versionForDate(versions, '2026-11-15').sequence, 3);
  assert.equal(versionForDate(versions, '2026-12-01').sequence, 2);
  assert.equal(versionForDate(versions, '2025-12-31'), null);
});
