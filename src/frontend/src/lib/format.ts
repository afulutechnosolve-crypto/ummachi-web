const MALAYALAM_MONTHS = [
  "ജനുവരി",
  "ഫെബ്രുവരി",
  "മാർച്ച്",
  "ഏപ്രിൽ",
  "മേയ്",
  "ജൂൺ",
  "ജൂലൈ",
  "ഓഗസ്റ്റ്",
  "സെപ്റ്റംബർ",
  "ഒക്ടോബർ",
  "നവംബർ",
  "ഡിസംബർ",
];

/** Format a whole-rupee amount as ₹1,23,456 using Indian digit grouping. */
export function formatRupees(amount: bigint | number): string {
  const value =
    typeof amount === "bigint" ? amount : BigInt(Math.trunc(amount));
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString();
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest
    ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${lastThree}`
    : lastThree;
  return `${negative ? "-" : ""}₹${grouped}`;
}

/** Parse a YYYY-MM-DD date string into a local Date, or null when invalid. */
export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Convert a Date to a YYYY-MM-DD string in local time. */
export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Today's date as YYYY-MM-DD. */
export function todayIso(): string {
  return toIsoDate(new Date());
}

/** Render a YYYY-MM-DD string as "15 നവംബർ 2024". */
export function formatSheetDate(iso: string): string {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  return `${date.getDate()} ${MALAYALAM_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** A sensible default sheet name for a given date, e.g. "വീട്ടുചെലവുകൾ · 15 നവംബർ". */
export function defaultSheetName(date: Date): string {
  return `വീട്ടുചെലവുകൾ · ${date.getDate()} ${MALAYALAM_MONTHS[date.getMonth()]}`;
}
