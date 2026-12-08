import { toISO } from "./dates";
import type { TransactionInput } from "./transactions";

// Builds about 14 months of believable spending and income for a student or new grad,
// ending today. Every user who clicks "Add sample data" gets their own copy.

function rng(seed: number) {
  // mulberry32: a tiny seeded random number generator, so results look varied but stay stable.
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROCERY_STORES = ["Trader Joe's", "Whole Foods", "Aldi", "Corner market", "Costco run", "Kroger"];
const RESTAURANTS = [
  "Tacos with Sam",
  "Ramen night",
  "Coffee and a bagel",
  "Pizza Friday",
  "Thai takeout",
  "Brunch",
  "Burrito bowl",
  "Boba",
  "Sushi with the team",
  "Late-night diner",
];
const TRANSPORT = ["Bus pass top-up", "Gas", "Rideshare home", "Parking", "Train ticket", "Bike repair"];
const SHOPPING = ["New sneakers", "Desk lamp", "Winter jacket", "Phone case", "Books", "Kitchen stuff", "Gift for mom"];
const FUN = ["Movie tickets", "Concert", "Bowling", "Game on sale", "Museum", "Mini golf", "Comedy show"];
const HEALTH = ["Pharmacy", "Dentist copay", "Vitamins", "Eye exam"];

export function buildSampleTransactions(today = new Date()): TransactionInput[] {
  const rand = rng(20261208);
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];
  const between = (min: number, max: number) => Math.round((min + rand() * (max - min)) * 100);
  const rows: TransactionInput[] = [];
  const todayISO = toISO(today);

  const add = (date: Date, row: Omit<TransactionInput, "occurred_on">) => {
    const iso = toISO(date);
    if (iso <= todayISO) rows.push({ ...row, occurred_on: iso });
  };

  for (let back = 13; back >= 0; back--) {
    const monthStart = new Date(today.getFullYear(), today.getMonth() - back, 1);
    const y = monthStart.getFullYear();
    const m = monthStart.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const day = (d: number) => new Date(y, m, Math.min(d, daysInMonth));
    const month = m; // 0 = January

    // Income
    add(day(1), { kind: "income", amount_cents: 214_000, category: "salary", description: "Paycheck" });
    add(day(15), { kind: "income", amount_cents: 214_000, category: "salary", description: "Paycheck" });
    if (rand() < 0.45) {
      add(day(8 + Math.floor(rand() * 15)), {
        kind: "income",
        amount_cents: between(150, 650),
        category: "freelance",
        description: pick(["Logo design gig", "Website fix for a client", "Tutoring sessions", "Photo edit job"]),
      });
    }
    if (month === 11) add(day(24), { kind: "income", amount_cents: 15_000, category: "gifts", description: "Holiday gift" });
    if (rand() < 0.2) {
      add(day(5 + Math.floor(rand() * 20)), {
        kind: "income",
        amount_cents: between(18, 90),
        category: "refunds",
        description: "Return refund",
      });
    }

    // Fixed bills
    add(day(1), { kind: "expense", amount_cents: 145_000, category: "housing", description: "Rent" });
    add(day(3), { kind: "expense", amount_cents: 1_899, category: "housing", description: "Renter's insurance" });
    const heatOrAc = month <= 1 || month === 11 || (month >= 6 && month <= 7) ? 40 : 0;
    add(day(12), { kind: "expense", amount_cents: between(62 + heatOrAc, 85 + heatOrAc), category: "utilities", description: "Electric bill" });
    add(day(18), { kind: "expense", amount_cents: 6_000, category: "utilities", description: "Internet" });
    add(day(22), { kind: "expense", amount_cents: 4_500, category: "utilities", description: "Phone plan" });
    add(day(6), { kind: "expense", amount_cents: 1_199, category: "subscriptions", description: "Music streaming" });
    add(day(14), { kind: "expense", amount_cents: 1_549, category: "subscriptions", description: "Video streaming" });
    add(day(20), { kind: "expense", amount_cents: 299, category: "subscriptions", description: "Cloud photo storage" });
    add(day(2), { kind: "expense", amount_cents: 3_500, category: "health", description: "Gym membership" });
    add(day(9), { kind: "expense", amount_cents: 25_000, category: "education", description: "Student loan payment" });

    // Everyday spending
    for (let d = 2; d <= daysInMonth; d += 6 + Math.floor(rand() * 3)) {
      add(day(d), { kind: "expense", amount_cents: between(38, 142), category: "groceries", description: pick(GROCERY_STORES) });
    }
    const meals = 6 + Math.floor(rand() * 6) + (month === 11 ? 3 : 0);
    for (let i = 0; i < meals; i++) {
      add(day(1 + Math.floor(rand() * daysInMonth)), {
        kind: "expense",
        amount_cents: between(7, 58),
        category: "dining",
        description: pick(RESTAURANTS),
      });
    }
    const rides = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < rides; i++) {
      add(day(1 + Math.floor(rand() * daysInMonth)), {
        kind: "expense",
        amount_cents: between(6, 48),
        category: "transport",
        description: pick(TRANSPORT),
      });
    }
    const buys = 1 + Math.floor(rand() * 3) + (month === 10 || month === 11 ? 2 : 0);
    for (let i = 0; i < buys; i++) {
      add(day(1 + Math.floor(rand() * daysInMonth)), {
        kind: "expense",
        amount_cents: between(14, 160),
        category: "shopping",
        description: pick(SHOPPING),
      });
    }
    const outings = 1 + Math.floor(rand() * 3);
    for (let i = 0; i < outings; i++) {
      add(day(1 + Math.floor(rand() * daysInMonth)), {
        kind: "expense",
        amount_cents: between(12, 85),
        category: "entertainment",
        description: pick(FUN),
      });
    }
    if (rand() < 0.35) {
      add(day(1 + Math.floor(rand() * daysInMonth)), {
        kind: "expense",
        amount_cents: between(9, 60),
        category: "health",
        description: pick(HEALTH),
      });
    }

    // A couple of trips and one-off costs
    if (month === 6) {
      add(day(10), { kind: "expense", amount_cents: 38_900, category: "travel", description: "Flight home for the summer" });
      add(day(12), { kind: "expense", amount_cents: between(90, 160), category: "travel", description: "Airport food and bags" });
    }
    if (month === 2) {
      add(day(16), { kind: "expense", amount_cents: 41_800, category: "travel", description: "Spring break cabin" });
    }
    if (month === 0 || month === 7) {
      add(day(20), { kind: "expense", amount_cents: between(180, 320), category: "education", description: "Course textbooks" });
    }
    if (month === 8) {
      add(day(4), { kind: "expense", amount_cents: 15_000, category: "education", description: "Certification exam" });
    }
  }

  return rows;
}
