const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-03-07" -> "7 Mar 2026". Kept simple so it renders the same on server and client. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatSalary(min: number | null, max: number | null): string {
  const money = (value: number) => new Intl.NumberFormat('en-US').format(value);
  if (min === null && max === null) return 'Not stated';
  if (min !== null && max !== null) return `${money(min)} - ${money(max)} EGP / month`;
  if (min !== null) return `from ${money(min)} EGP / month`;
  return `up to ${money(max as number)} EGP / month`;
}
