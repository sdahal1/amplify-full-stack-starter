"use client";

import { backend } from "./backend";
import type { Kind } from "./categories";

export type Transaction = {
  id: number;
  kind: Kind;
  amount_cents: number;
  category: string;
  description: string;
  occurred_on: string;
  created_at: string;
};

export type TransactionInput = Pick<Transaction, "kind" | "amount_cents" | "category" | "description" | "occurred_on">;

const COLUMNS = "id, kind, amount_cents, category, description, occurred_on, created_at";

// The Data API returns at most 1,000 rows per read, so read in pages.
const PAGE_SIZE = 1000;

export class BackendError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.code = code;
  }
}

function fail(error: { message: string; code?: string }): never {
  throw new BackendError(friendlyMessage(error), error.code);
}

function friendlyMessage(error: { message: string; code?: string; status?: number }) {
  if (error.code === "PGRST205") return "The transactions table doesn't exist yet. Apply the migrations, then reload.";
  if (error.code === "42501") return "You don't have access to these transactions. Sign in again.";
  if (error.code === "DB_UNAVAILABLE") return "The database is restarting. Try again in a few seconds.";
  if (/fetch/i.test(error.message)) return "Can't reach the backend. Check your connection and try again.";
  return error.message;
}

/** Reads every transaction in a date range, newest first. No owner filter is needed: RLS adds it. */
export async function fetchTransactions(from: string | null, to: string | null): Promise<Transaction[]> {
  const rows: Transaction[] = [];
  for (let page = 0; ; page++) {
    let query = backend().from("transactions").select(COLUMNS);
    if (from) query = query.gte("occurred_on", from);
    if (to) query = query.lte("occurred_on", to);
    const { data, error } = await query
      .order("occurred_on", { ascending: false })
      .order("id", { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (error) fail(error);
    rows.push(...((data ?? []) as Transaction[]));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

export async function createTransaction(input: TransactionInput) {
  const { data, error } = await backend().from("transactions").insert(input).select(COLUMNS).single();
  if (error) fail(error);
  return data as Transaction;
}

export async function updateTransaction(id: number, input: TransactionInput) {
  const { data, error } = await backend().from("transactions").update(input).eq("id", id).select(COLUMNS);
  if (error) fail(error);
  // An empty result means the row isn't yours (RLS filtered it) or it was already deleted.
  if (!data || data.length === 0) throw new BackendError("That transaction no longer exists.");
  return data[0] as Transaction;
}

export async function deleteTransaction(id: number) {
  const { data, error } = await backend().from("transactions").delete().eq("id", id).select("id");
  if (error) fail(error);
  if (!data || data.length === 0) throw new BackendError("That transaction no longer exists.");
}

/** Deletes every transaction the signed-in user owns. RLS limits it to their rows. */
export async function deleteAllTransactions() {
  const { error } = await backend().from("transactions").delete().gt("id", 0);
  if (error) fail(error);
}

export async function insertTransactions(rows: TransactionInput[]) {
  // Batches keep each request small.
  for (let i = 0; i < rows.length; i += 250) {
    const { error } = await backend().from("transactions").insert(rows.slice(i, i + 250));
    if (error) fail(error);
  }
}

export async function countTransactions() {
  const { count, error } = await backend().from("transactions").select("id", { count: "exact", head: true });
  if (error) fail(error);
  return count ?? 0;
}
