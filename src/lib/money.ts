/** Botswana Pula, e.g. P14,520.00 */
export const pula = (n: number) =>
  'P' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Standard monthly pay: 22 working days; a worked public holiday pays `multiplier`× the daily rate. */
export const payRates = (salary: number, multiplier: number) => {
  const daily = salary / 22;
  return { daily, extra: daily * (multiplier - 1) };
};
