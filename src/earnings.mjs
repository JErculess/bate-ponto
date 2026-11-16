export const emptyEarnings = month => ({ month, salary1: '', extra1: '', deductions1: '', salary2: '', extra2: '', commission: '', deductions2: '' });
export const moneyFields = ['salary1', 'extra1', 'deductions1', 'salary2', 'extra2', 'commission', 'deductions2'];
export function cents(value) {
  if (value === '') return 0;
  if (!/^\d+(?:[,.]\d{1,2})?$/.test(String(value))) throw new Error('Use valores como 1100,00, sem pontos de milhar.');
  const [whole, fraction = ''] = String(value).replace(',', '.').split('.');
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(result) || result > 10000000000) throw new Error('Valor acima do limite permitido.');
  return result;
}
export function earningsSummary(form) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(form.month)) throw new Error('Selecione um mês válido.');
  const values = Object.fromEntries(moneyFields.map(key => [key, cents(form[key])]));
  const first = values.salary1 + values.extra1 - values.deductions1;
  const second = values.salary2 + values.extra2 + values.commission - values.deductions2;
  if (first < 0 || second < 0) throw new Error('Os descontos não podem superar os proventos da quinzena.');
  return { ...values, first, second, total: first + second, extras: values.extra1 + values.extra2,
    salary: values.salary1 + values.salary2, deductions: values.deductions1 + values.deductions2 };
}
export function monthEnd(month) { const [y, m] = month.split('-').map(Number); return `${String(new Date(y, m, 0).getDate()).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; }
