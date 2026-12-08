import { getCategory } from "./categories";
import { bucketKey, bucketsBetween, daysBetween, parseISO, toISO, todayISO, type Group } from "./dates";
import type { Transaction } from "./transactions";

export type CategoryTotal = {
  id: string;
  label: string;
  color: string;
  cents: number;
  share: number;
  count: number;
};

export type BucketTotal = {
  key: string;
  spent: number;
  earned: number;
};

export type Summary = {
  spent: number;
  earned: number;
  net: number;
  count: number;
  /** Average spending per day across the part of the range that has happened. */
  perDay: number;
  byCategory: CategoryTotal[];
  byBucket: BucketTotal[];
  largest: Transaction[];
};

export type StackRow = { key: string; earned: number; spent: number } & Record<string, number | string>;

/**
 * Spending per month (or year) split by the biggest categories, plus income,
 * shaped for a stacked bar chart. Smaller categories are folded into "Everything else".
 */
export function stackByCategory(
  rows: Transaction[],
  summary: Summary,
  group: Group | "day",
  range?: { from: string; to: string },
  top = 5,
) {
  const topIds = summary.byCategory.slice(0, top).map((c) => c.id);
  const topSet = new Set(topIds);
  const hasRest = summary.byCategory.length > top;
  const index = new Map<string, StackRow>();
  const buckets = group === "day" && range ? daysInRange(rows, range) : summary.byBucket;
  const data = buckets.map((b) => {
    const row: StackRow = { key: b.key, earned: b.earned, spent: b.spent };
    for (const id of topIds) row[id] = 0;
    if (hasRest) row.rest = 0;
    index.set(b.key, row);
    return row;
  });
  for (const r of rows) {
    if (r.kind !== "expense") continue;
    const row = index.get(group === "day" ? r.occurred_on : bucketKey(r.occurred_on, group));
    if (!row) continue;
    const slot = topSet.has(r.category) ? r.category : "rest";
    if (slot === "rest" && !hasRest) continue;
    row[slot] = (row[slot] as number) + r.amount_cents;
  }
  const series = summary.byCategory.slice(0, top).map((c) => ({ id: c.id, label: c.label, color: c.color }));
  if (hasRest) series.push({ id: "rest", label: "Everything else", color: "var(--cat-other)" });
  return { data, series };
}

/** One bucket per calendar day, for ranges short enough to read day by day. */
function daysInRange(rows: Transaction[], range: { from: string; to: string }): BucketTotal[] {
  const days = new Map<string, BucketTotal>();
  for (let d = parseISO(range.from); toISO(d) <= range.to && days.size < 62; d.setDate(d.getDate() + 1)) {
    const key = toISO(d);
    days.set(key, { key, spent: 0, earned: 0 });
  }
  for (const r of rows) {
    const b = days.get(r.occurred_on);
    if (!b) continue;
    if (r.kind === "expense") b.spent += r.amount_cents;
    else b.earned += r.amount_cents;
  }
  return [...days.values()];
}

/** Adds up a list of transactions in one pass. Everything on the overview comes from this. */
export function summarize(
  rows: Transaction[],
  range: { from: string | null; to: string | null },
  group: Group,
): Summary {
  let spent = 0;
  let earned = 0;
  let earliest: string | null = null;
  let latest: string | null = null;
  const categories = new Map<string, { cents: number; count: number }>();
  const buckets = new Map<string, BucketTotal>();

  for (const row of rows) {
    if (!earliest || row.occurred_on < earliest) earliest = row.occurred_on;
    if (!latest || row.occurred_on > latest) latest = row.occurred_on;
    const key = bucketKey(row.occurred_on, group);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { key, spent: 0, earned: 0 };
      buckets.set(key, bucket);
    }
    if (row.kind === "expense") {
      spent += row.amount_cents;
      bucket.spent += row.amount_cents;
      const cat = categories.get(row.category) ?? { cents: 0, count: 0 };
      cat.cents += row.amount_cents;
      cat.count += 1;
      categories.set(row.category, cat);
    } else {
      earned += row.amount_cents;
      bucket.earned += row.amount_cents;
    }
  }

  const today = todayISO();
  const from = range.from ?? earliest ?? today;
  const rangeEnd = range.to ?? latest ?? today;
  const to = rangeEnd > today ? today : rangeEnd;

  // Fill in empty months or years so the chart shows gaps instead of hiding them.
  const byBucket =
    rows.length === 0 && !range.from
      ? []
      : bucketsBetween(from, rangeEnd < from ? from : rangeEnd, group).map(
          (key) => buckets.get(key) ?? { key, spent: 0, earned: 0 },
        );

  const byCategory = [...categories.entries()]
    .map(([id, v]) => {
      const c = getCategory(id);
      return { id, label: c.label, color: c.color, cents: v.cents, count: v.count, share: spent ? v.cents / spent : 0 };
    })
    .sort((a, b) => b.cents - a.cents);

  const largest = rows
    .filter((r) => r.kind === "expense")
    .toSorted((a, b) => b.amount_cents - a.amount_cents)
    .slice(0, 5);

  const elapsedDays = to < from ? 1 : daysBetween(from, to);

  return {
    spent,
    earned,
    net: earned - spent,
    count: rows.length,
    perDay: Math.round(spent / elapsedDays),
    byCategory,
    byBucket,
    largest,
  };
}
