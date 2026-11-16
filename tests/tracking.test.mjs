import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults } from '../src/rules.mjs';
import { clock, dailyTotals, dateKey, elapsed, inputDate, monthlyReport, newSession, projectStatus, splitByDay, transition, validateProject, weekDates, weeklyReport } from '../src/tracking.mjs';
import { cents, earningsSummary, emptyEarnings, monthEnd } from '../src/earnings.mjs';
const time = (day, hour = 8) => new Date(2026, 10, day, hour).getTime();
const version = { id: 'v1', sequence: 1, config: { ...defaults, compensation: 'yes', effectiveFrom: '2026-11-01' } };
function work(day, end = 19, config = version) {
  let s = newSession(String(day), config, time(day));
  s = transition(s, 'break', time(day, 13)); s = transition(s, 'resume', time(day, 15));
  return transition(s, 'finish', time(day, end));
}
test('cronômetro exclui intervalo, retoma após serializar e encerra sem continuar contando', () => {
  let s = newSession('a', version, time(16));
  s = transition(s, 'break', time(16, 13));
  assert.equal(elapsed(s, time(16, 15)), 5 * 3600000);
  s = transition(JSON.parse(JSON.stringify(s)), 'resume', time(16, 15));
  assert.equal(elapsed(s, time(16, 16)), 6 * 3600000);
  s = transition(s, 'finish', time(16, 19));
  assert.equal(elapsed(s, time(17)), 9 * 3600000);
  assert.equal(clock(elapsed(s, time(17))), '09:00:00');
});
test('saída durante intervalo não conta descanso e transições inválidas são rejeitadas', () => {
  let s = newSession('a', version, time(16));
  assert.throws(() => transition(s, 'resume', time(16, 9)));
  assert.throws(() => transition(s, 'break', time(16, 7)));
  s = transition(s, 'break', time(16, 13)); s = transition(s, 'finish', time(16, 15));
  assert.equal(elapsed(s, time(17)), 5 * 3600000);
  assert.throws(() => transition(s, 'finish', time(17)));
  assert.throws(() => newSession('b', null, time(16)));
});
test('cinco jornadas 9h: 45h semanais e 1h extra estimada com compensação, sem duplicar', () => {
  const sessions = [16,17,18,19,20].map(d => work(d));
  const report = weeklyReport(sessions, [version], '2026-11-18', time(21));
  assert.equal(report.ms, 45 * 3600000); assert.equal(report.goalMs, 44 * 3600000);
  assert.equal(report.extraMs, 3600000);
  const month = monthlyReport(sessions, '2026-11-01', time(21));
  assert.equal(month.days.length, 5); assert.equal(month.averageMs, 9 * 3600000);
  assert.equal(month.days[0].extraMs, 12 * 60000);
  assert.equal(month.dailyExtraMs, 3600000);
});
test('sem compensação: limite diário de 8h; desconhecido fica pendente', () => {
  const no = { ...version, config: { ...version.config, compensation: 'no' } };
  const unknown = { ...version, config: { ...version.config, compensation: 'unknown' } };
  assert.equal(weeklyReport([16,17,18,19,20].map(d => work(d, 19, no)), [no], '2026-11-16', time(21)).extraMs, 5 * 3600000);
  assert.equal(weeklyReport([work(16, 19, unknown)], [unknown], '2026-11-16', time(21)).extraMs, null);
});
test('sessão preserva configuração e sábado tem jornada prevista zero', () => {
  const copy = { ...version, config: { ...version.config } }; const s = work(21, 19, copy);
  copy.config.weeklyHours = '40'; assert.equal(s.config.weeklyHours, '44');
  assert.equal(dailyTotals([s], time(22))['2026-11-21'].extraMs, 9 * 3600000);
});
test('jornada atravessando meia-noite é repartida entre datas e meses', () => {
  const start = new Date(2026, 10, 30, 23).getTime(), end = new Date(2026, 11, 1, 1).getTime();
  assert.deepEqual(splitByDay(start, end), [{ date: '2026-11-30', ms: 3600000 }, { date: '2026-12-01', ms: 3600000 }]);
  const s = transition(newSession('n', version, start), 'finish', end);
  assert.equal(monthlyReport([s], '2026-11-01', end).ms, 3600000);
  assert.equal(monthlyReport([s], '2026-12-01', end).ms, 3600000);
  assert.equal(monthlyReport([], '2026-12-01', end).averageMs, 0);
});
test('datas, semana, projetos e indicadores de prazo', () => {
  assert.equal(inputDate('30/11/2026'), '2026-11-30');
  assert.throws(() => inputDate('31/11/2026')); assert.throws(() => inputDate('1/1/2026'));
  assert.equal(weekDates('2026-11-22')[0], '2026-11-16');
  const p = { title: ' Cozinha ', client: '', notes: '', deadline: '2026-11-20' };
  assert.equal(validateProject(p).title, 'Cozinha'); assert.throws(() => validateProject({ ...p, title: ' ' }));
  assert.equal(projectStatus(p, '2026-11-21'), 'Atrasado'); assert.equal(projectStatus(p, '2026-11-20'), 'Vence hoje');
  assert.equal(projectStatus(p, '2026-11-18'), 'Prazo próximo'); assert.equal(projectStatus({ ...p, done: true }, '2026-11-21'), 'Concluído');
});
test('pagamentos somam quinzenas, extras, comissão e descontos em centavos', () => {
  const report = earningsSummary({ ...emptyEarnings('2026-11'), salary1: '1100,00', salary2: '1100', extra1: '30,25', extra2: '60,50', commission: '300', deductions2: '100' });
  assert.equal(report.first, 113025); assert.equal(report.second, 136050);
  assert.equal(report.total, 249075); assert.equal(report.extras, 9075); assert.equal(report.commission, 30000);
  assert.equal(cents('0,01'), 1); assert.equal(cents(''), 0);
  for (const value of ['-1', 'NaN', '1.000,00', '2,345']) assert.throws(() => cents(value));
  assert.throws(() => earningsSummary({ ...emptyEarnings('2026-11'), deductions1: '10' }));
  assert.equal(monthEnd('2026-11'), '30/11/2026'); assert.equal(monthEnd('2028-02'), '29/02/2028');
});
