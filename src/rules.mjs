export const defaults = {
  salary: '2200,00', weeklyHours: '44', divisor: '220',
  start: '08:00', lunchStart: '13:00', lunchEnd: '15:00', end: '19:00',
  extraPercent: '50', effectiveFrom: '2026-11-15', compensation: 'unknown',
};

export function minutes(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Use horários no formato HH:MM.');
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

export function validate(config) {
  const number = value => Number(String(value).replace(',', '.'));
  for (const key of ['salary', 'weeklyHours', 'divisor', 'extraPercent']) {
    if (!Number.isFinite(number(config[key])) || number(config[key]) <= 0) throw new Error('Preencha os valores numéricos com números positivos.');
  }
  if (number(config.extraPercent) < 50) throw new Error('O adicional de hora extra deve ser de pelo menos 50%.');
  if (number(config.weeklyHours) > 44) throw new Error('Esta versão aceita jornada contratual de até 44 horas semanais.');
  const times = ['start', 'lunchStart', 'lunchEnd', 'end'].map(key => minutes(config[key]));
  if (times.some((value, index) => index > 0 && value <= times[index - 1])) throw new Error('Confira a ordem dos horários. Esta versão trabalha com jornadas no mesmo dia.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(config.effectiveFrom) || !Number.isFinite(Date.parse(config.effectiveFrom)) || new Date(config.effectiveFrom).toISOString().slice(0, 10) !== config.effectiveFrom) throw new Error('Informe uma data válida no formato AAAA-MM-DD.');
  if (!['unknown', 'yes', 'no'].includes(config.compensation)) throw new Error('Confira a informação sobre compensação.');
  return config;
}

export function summarize(config) {
  validate(config);
  const worked = minutes(config.lunchStart) - minutes(config.start) + minutes(config.end) - minutes(config.lunchEnd);
  const weekly = worked * 5;
  const hourly = Number(config.salary.replace(',', '.')) / Number(config.divisor.replace(',', '.'));
  return { worked, weekly, aboveWeekly: Math.max(0, weekly - Number(config.weeklyHours.replace(',', '.')) * 60),
    hourly, overtime: hourly * (1 + Number(config.extraPercent.replace(',', '.')) / 100) };
}

export function versionForDate(versions, date) {
  return [...versions].filter(v => v.config.effectiveFrom <= date)
    .sort((a, b) => b.config.effectiveFrom.localeCompare(a.config.effectiveFrom) || b.sequence - a.sequence)[0] ?? null;
}

export function duration(value) { return `${Math.floor(value / 60)}h${String(value % 60).padStart(2, '0')}`; }
