// Dates are kept as "YYYY-MM-DD" strings, the same format as the Postgres `date`
// column. That avoids time zone surprises: a coffee bought on March 3 stays on March 3.

export type Group = "month" | "year";

export type Preset =
  | "this-month"
  | "last-month"
  | "last-3-months"
  | "this-year"
  | "last-year"
  | "all-time"
  | "custom";

export type Period = {
  preset: Preset;
  /** Inclusive start, or null for "from the first transaction". */
  from: string | null;
  /** Inclusive end, or null for "through today". */
  to: string | null;
  group: Group;
};

export const PRESETS: { id: Preset; label: string }[] = [
  { id: "this-month", label: "This month" },
  { id: "last-month", label: "Last month" },
  { id: "last-3-months", label: "Last 3 months" },
  { id: "this-year", label: "This year" },
  { id: "last-year", label: "Last year" },
  { id: "all-time", label: "All time" },
  { id: "custom", label: "Custom range" },
];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function toISO(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISO(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isISODate(s: string | null | undefined): s is string {
  if (!s || !ISO.test(s)) return false;
  return toISO(parseISO(s)) === s;
}

export function todayISO() {
  return toISO(new Date());
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}

export function rangeForPreset(preset: Preset, today = new Date()): { from: string | null; to: string | null } {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (preset) {
    case "this-month":
      return { from: toISO(startOfMonth(today)), to: toISO(endOfMonth(today)) };
    case "last-month": {
      const d = new Date(y, m - 1, 1);
      return { from: toISO(d), to: toISO(endOfMonth(d)) };
    }
    case "last-3-months":
      return { from: toISO(new Date(y, m - 2, 1)), to: toISO(endOfMonth(today)) };
    case "this-year":
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    case "last-year":
      return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
    case "all-time":
    case "custom":
      return { from: null, to: null };
  }
}

export const DEFAULT_PERIOD: Period = { preset: "this-year", ...rangeForPreset("this-year"), group: "month" };

/** Reads the period from the page URL, so filtered views can be shared and survive a refresh. */
export function parsePeriod(params: URLSearchParams): Period {
  const group: Group = params.get("group") === "year" ? "year" : "month";
  const presetParam = params.get("range") as Preset | null;
  const preset = PRESETS.some((p) => p.id === presetParam) ? presetParam! : "this-year";

  if (preset === "custom") {
    let from = isISODate(params.get("from")) ? params.get("from") : null;
    let to = isISODate(params.get("to")) ? params.get("to") : null;
    if (from && to && from > to) [from, to] = [to, from];
    return { preset, from, to, group };
  }
  return { preset, ...rangeForPreset(preset), group };
}

export function periodToSearch(period: Period, extra?: Record<string, string | null>) {
  const params = new URLSearchParams();
  params.set("range", period.preset);
  if (period.preset === "custom") {
    if (period.from) params.set("from", period.from);
    if (period.to) params.set("to", period.to);
  }
  if (period.group !== "month") params.set("group", period.group);
  for (const [k, v] of Object.entries(extra ?? {})) {
    if (v) params.set(k, v);
  }
  return params.toString();
}

const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const dayYearFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const weekdayFormat = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short" });
const monthLong = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });

export function formatDay(iso: string) {
  return dayFormat.format(parseISO(iso));
}

export function formatDayWithYear(iso: string) {
  return dayYearFormat.format(parseISO(iso));
}

export function formatWeekday(iso: string) {
  return weekdayFormat.format(parseISO(iso));
}

/** "Jan 1 – Dec 31, 2026", or "Jan 1, 2025 – Mar 3, 2026" across years. */
export function formatRange(from: string | null, to: string | null) {
  if (!from && !to) return "Every transaction";
  if (!from) return `Through ${formatDayWithYear(to!)}`;
  if (!to) return `Since ${formatDayWithYear(from)}`;
  if (from.slice(0, 4) === to.slice(0, 4)) return `${formatDay(from)} – ${formatDayWithYear(to)}`;
  return `${formatDayWithYear(from)} – ${formatDayWithYear(to)}`;
}

/** Bucket key for a date: "2026-03" by month, "2026" by year. */
export function bucketKey(iso: string, group: Group) {
  return group === "month" ? iso.slice(0, 7) : iso.slice(0, 4);
}

export function bucketLabel(key: string, opts: { long?: boolean; showYear?: boolean } = {}) {
  if (key.length === 4) return key;
  if (key.length === 10) return opts.long ? formatWeekday(key) : String(Number(key.slice(8)));
  const d = parseISO(`${key}-01`);
  if (opts.long) return monthLong.format(d);
  const label = monthShort.format(d);
  return opts.showYear ? `${label} ’${key.slice(2, 4)}` : label;
}

/** Every bucket between two dates, so months with no spending still show up as zero. */
export function bucketsBetween(from: string, to: string, group: Group) {
  const keys: string[] = [];
  if (group === "year") {
    for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) keys.push(String(y));
    return keys;
  }
  let d = parseISO(`${from.slice(0, 7)}-01`);
  const end = parseISO(`${to.slice(0, 7)}-01`);
  while (d <= end && keys.length < 600) {
    keys.push(toISO(d).slice(0, 7));
    d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  }
  return keys;
}

/** Inclusive number of days between two dates. */
export function daysBetween(from: string, to: string) {
  const ms = parseISO(to).getTime() - parseISO(from).getTime();
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
}
