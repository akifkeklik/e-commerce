const moneyFormatters = new Map<string, Intl.NumberFormat>();

/** Formats an amount from the API (a JSON number from a Java BigDecimal) in the order's currency. */
export function formatMoney(amount: number | null | undefined, currency = "USD"): string {
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-US", { style: "currency", currency });
    moneyFormatters.set(currency, formatter);
  }
  return formatter.format(amount ?? 0);
}

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });
const dateTimeFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

/** The API sends LocalDateTime without a zone; it is shown as written. */
export function formatDate(value: string | null | undefined, withTime = false): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return (withTime ? dateTimeFormatter : dateFormatter).format(date);
}

/** "OUT_FOR_DELIVERY" -> "Out for delivery" */
export function humanize(value: string | null | undefined): string {
  if (!value) return "";
  const text = value.toLowerCase().replaceAll("_", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
