import { versionForDate } from './rules.mjs';

export function dateKey(value = Date.now()) {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Informe uma data válida.');
  const [y, m, day] = value.split('-').map(Number);
  const d = new Date(y, m - 1, day, 12);
  if (dateKey(d) !== value) throw new Error('A data informada não existe.');
  return d;
}
export function inputDate(value) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) throw new Error('Use o formato DD/MM/AAAA.');
  const result = value.split('/').reverse().join('-'); parseDate(result); return result;
}
export function displayDate(value) { return value.split('-').reverse().join('/'); }
export function clock(ms) {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(v => String(v).padStart(2, '0')).join(':');
}
export function hours(ms) {
  const mins = Math.floor(Math.max(0, ms) / 60000);
  return `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, '0')}`;
}
export function newSession(id, version, now) {
  if (!version) throw new Error('Salve em Meu Trabalho uma configuração válida para hoje antes de iniciar.');
  return { id, config: { ...version.config }, versionId: version.id, state: 'working', revision: 0,
    startedAt: now, events: [{ type: 'start', at: now }] };
}
export function transition(session, type, now) {
  const allowed = { working: ['break', 'finish'], paused: ['resume', 'finish'], finished: [] };
  if (!allowed[session.state]?.includes(type)) throw new Error('Essa ação não está disponível. Atualize a tela.');
  if (!Number.isFinite(now) || now < session.events.at(-1).at) throw new Error('O relógio do aparelho voltou no tempo. Corrija o horário antes de registrar.');
  return { ...session, revision: session.revision + 1, state: type === 'finish' ? 'finished' : type === 'break' ? 'paused' : 'working', events: [...session.events, { type, at: now }] };
}
export function intervals(session, now) {
  let opened = null; const result = [];
  for (const event of session.events) {
    if (event.type === 'start' || event.type === 'resume') opened = event.at;
    else if (opened !== null) { result.push([opened, event.at]); opened = null; }
  }
  if (opened !== null) result.push([opened, Math.max(opened, now)]);
  return result;
}
export function elapsed(session, now) { return intervals(session, now).reduce((sum, [a, b]) => sum + b - a, 0); }
export function splitByDay(start, end) {
  const parts = [];
  for (let cursor = start; cursor < end;) {
    const d = new Date(cursor); d.setHours(24, 0, 0, 0);
    const next = Math.min(d.getTime(), end);
    parts.push({ date: dateKey(cursor), ms: next - cursor }); cursor = next;
  }
  return parts;
}
export function dailyTotals(sessions, now) {
  const result = {};
  for (const session of sessions) for (const [a, b] of intervals(session, now)) for (const part of splitByDay(a, b)) {
    const row = result[part.date] ?? { date: part.date, ms: 0, pending: false, extraMs: 0 };
    row.ms += part.ms; result[part.date] = row;
  }
  // A jornada da data usa a configuração imutável da primeira sessão daquele dia.
  for (const row of Object.values(result)) {
    const session = [...sessions].sort((a, b) => a.startedAt - b.startedAt).find(s => intervals(s, now).some(([a, b]) => splitByDay(a, b).some(p => p.date === row.date)));
    const config = session.config; const weekday = parseDate(row.date).getDay();
    const weekly = Number(config.weeklyHours.replace(',', '.'));
    row.pending = config.compensation === 'unknown';
    row.goalMs = [0, 6].includes(weekday) ? 0 : Math.round((config.compensation === 'yes' ? weekly / 5 : Math.min(8, weekly / 5)) * 60) * 60000;
    row.extraMs = row.pending ? null : Math.max(0, row.ms - row.goalMs);
  }
  return result;
}
export function weekDates(anchor) {
  const d = parseDate(anchor); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => { const day = new Date(d); day.setDate(day.getDate() + i); return dateKey(day); });
}
export function weeklyReport(sessions, versions, anchor, now) {
  const totals = dailyTotals(sessions, now); const dates = weekDates(anchor);
  const days = dates.map(date => totals[date] ?? { date, ms: 0, extraMs: 0, pending: false });
  let goalMs = 0, pending = days.some(d => d.pending);
  for (const date of dates.slice(0, 5)) {
    const session = [...sessions].sort((a, b) => a.startedAt - b.startedAt).find(s => dateKey(s.startedAt) === date);
    const config = session?.config ?? versionForDate(versions, date)?.config;
    if (!config) pending = true;
    else goalMs += Math.round(Number(config.weeklyHours.replace(',', '.')) * 60 / 5) * 60000;
  }
  const ms = days.reduce((n, d) => n + d.ms, 0);
  const dailyExtra = days.reduce((n, d) => n + (d.extraMs ?? 0), 0);
  const weeklyExtra = Math.max(0, ms - goalMs);
  return { days, ms, goalMs, weeklyExtra, pending, extraMs: pending ? null : Math.max(dailyExtra, weeklyExtra) };
}
export function monthlyReport(sessions, anchor, now) {
  const prefix = anchor.slice(0, 7);
  const days = Object.values(dailyTotals(sessions, now)).filter(d => d.date.startsWith(prefix)).sort((a, b) => b.date.localeCompare(a.date));
  const ms = days.reduce((sum, day) => sum + day.ms, 0);
  return { days, ms, averageMs: days.length ? ms / days.length : 0, dailyExtraMs: days.some(d => d.pending) ? null : days.reduce((n, d) => n + d.extraMs, 0) };
}
export function validateProject(project) {
  if (!project.title.trim()) throw new Error('Informe o nome do projeto.');
  if (project.title.trim().length > 120) throw new Error('Use até 120 caracteres no nome.');
  parseDate(project.deadline);
  return { ...project, title: project.title.trim(), client: project.client.trim(), notes: project.notes.trim() };
}
export function projectStatus(project, today) {
  if (project.done) return 'Concluído';
  if (project.deadline < today) return 'Atrasado';
  if (project.deadline === today) return 'Vence hoje';
  const limit = parseDate(today); limit.setDate(limit.getDate() + 3);
  return project.deadline <= dateKey(limit) ? 'Prazo próximo' : 'Em andamento';
}
