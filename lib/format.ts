const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const count = new Intl.NumberFormat("en-US");
const date = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const dateTime = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});
const month = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  timeZone: "UTC",
});
const monthShort = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

export const formatMoney = (value: number) => currency.format(value);
export const formatCount = (value: number) => count.format(value);
export const formatDate = (value: string) => date.format(new Date(value));
export const formatDateTime = (value: string) =>
  `${dateTime.format(new Date(value))} UTC`;
export const formatMonth = (value: string) => month.format(new Date(value));
export const formatMonthShort = (value: string) =>
  monthShort.format(new Date(value));

export function formatPeriodLabel(period: string): string {
  return formatMonth(`${period}-01T00:00:00.000Z`);
}

export function formatMonthAxis(
  value: string,
  includeYear: boolean,
  isFirst = false,
): string {
  const parsed = new Date(value);
  const label = monthShort.format(parsed);
  if (!includeYear) return label;
  if (isFirst || parsed.getUTCMonth() === 0) {
    return `${label} '${String(parsed.getUTCFullYear()).slice(-2)}`;
  }
  return label;
}
