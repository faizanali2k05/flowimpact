// Lightweight formatting helpers shared across screens.
// Currency defaults to PKR because the seed gym timezone is Asia/Karachi.

export function formatCurrency(amount: number, currency = "PKR") {
  const symbol = currency === "PKR" ? "Rs " : currency === "USD" ? "$" : `${currency} `;
  return `${symbol}${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function daysBetween(from: string | Date, to: string | Date = new Date()) {
  const a = typeof from === "string" ? new Date(from) : from;
  const b = typeof to === "string" ? new Date(to) : to;
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function relativeDay(value: string | Date | null | undefined) {
  if (!value) return "—";
  const diff = daysBetween(value);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff > 1 && diff < 7) return `${diff} days ago`;
  if (diff < 0 && diff > -7) return `In ${Math.abs(diff)} days`;
  return formatDate(value);
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(date: string | Date, days: number) {
  const base = typeof date === "string" ? new Date(date) : new Date(date.getTime());
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}
