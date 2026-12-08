"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useDeferredValue, useMemo, useState, ViewTransition } from "react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, getCategory, type Kind } from "@/lib/categories";
import { bucketLabel, formatWeekday } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Transaction } from "@/lib/transactions";
import { usePeriod } from "@/lib/use-period";
import { useTransactions } from "@/lib/use-transactions";
import { useTransactionEditor } from "@/components/transaction-editor";
import { MagnifyingGlassIcon, PlusIcon, XIcon } from "@/components/icons";

type KindFilter = "all" | Kind;

export function TransactionsView() {
  const { period } = usePeriod();
  const { data: rows } = useTransactions(period.from, period.to);
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const openEditor = useTransactionEditor();

  const category = params.get("category");
  const [kind, setKind] = useState<KindFilter>("all");
  const [query, setQuery] = useState("");

  // Typing stays instant; the list catches up a moment later. Deferred updates also
  // let the row view transitions animate rows in and out as the list changes.
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return rows.filter((t) => {
      if (kind !== "all" && t.kind !== kind) return false;
      if (category && t.category !== category) return false;
      if (q && !t.description.toLowerCase().includes(q) && !getCategory(t.category).label.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [rows, kind, category, deferredQuery]);

  const visible = useDeferredValue(filtered);

  const groups = useMemo(() => {
    const out: { key: string; rows: Transaction[]; spent: number; earned: number }[] = [];
    for (const t of visible) {
      const key = t.occurred_on.slice(0, 7);
      let g = out.at(-1);
      if (!g || g.key !== key) {
        g = { key, rows: [], spent: 0, earned: 0 };
        out.push(g);
      }
      g.rows.push(t);
      if (t.kind === "expense") g.spent += t.amount_cents;
      else g.earned += t.amount_cents;
    }
    return out;
  }, [visible]);

  const totals = useMemo(() => {
    let spent = 0;
    let earned = 0;
    for (const t of filtered) {
      if (t.kind === "expense") spent += t.amount_cents;
      else earned += t.amount_cents;
    }
    return { spent, earned };
  }, [filtered]);

  const setCategory = (next: string | null) => {
    const search = new URLSearchParams(params.toString());
    if (next) search.set("category", next);
    else search.delete("category");
    startTransition(() => router.replace(`${pathname}?${search.toString()}`, { scroll: false }));
  };

  const chooseKind = (next: KindFilter) => {
    startTransition(() => setKind(next));
    if (category && next !== "all" && getCategory(category).kind !== next) setCategory(null);
  };

  const filtersOn = kind !== "all" || Boolean(category) || query.trim() !== "";
  const clearFilters = () => {
    setQuery("");
    setKind("all");
    setCategory(null);
  };

  return (
    <div>
      <div className="toolbar">
        <div className="search">
          <MagnifyingGlassIcon size={16} aria-hidden="true" />
          <label className="visually-hidden" htmlFor="tx-search">
            Search transactions
          </label>
          <input
            id="tx-search"
            type="search"
            className="input"
            placeholder="Search notes and categories…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="segmented" role="group" aria-label="Type">
          {(
            [
              ["all", "All"],
              ["expense", "Spending"],
              ["income", "Income"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => chooseKind(id)}>
              {label}
            </button>
          ))}
        </div>

        {category ? (
          <button type="button" className="filter-chip" onClick={() => setCategory(null)} aria-label={`Remove filter: ${getCategory(category).label}`}>
            <span className="swatch" style={{ background: getCategory(category).color }} />
            <ViewTransition name={`cat-${category}`} share="morph" default="none">
              <span>{getCategory(category).label}</span>
            </ViewTransition>
            <XIcon size={14} weight="bold" aria-hidden="true" />
          </button>
        ) : (
          <>
            <label className="visually-hidden" htmlFor="tx-category-filter">
              Category
            </label>
            <select
              id="tx-category-filter"
              className="select"
              value=""
              onChange={(e) => setCategory(e.target.value || null)}
            >
              <option value="">All categories</option>
              {kind !== "income" ? (
                <optgroup label="Spending">
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              ) : null}
              {kind !== "expense" ? (
                <optgroup label="Income">
                  {INCOME_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </select>
          </>
        )}

        <p className="result-summary" aria-live="polite">
          {filtered.length.toLocaleString()} {filtered.length === 1 ? "transaction" : "transactions"}
          {totals.spent > 0 ? `, ${formatMoney(totals.spent)} spent` : ""}
          {totals.earned > 0 ? `, ${formatMoney(totals.earned)} earned` : ""}
        </p>
      </div>

      {rows.length === 0 ? (
        <section className="empty">
          <h2>No transactions in this range</h2>
          <p>Pick another range above, or add what you spent or earned.</p>
          <div className="empty-actions">
            <button type="button" className="btn btn-primary" onClick={() => openEditor()}>
              <PlusIcon size={16} weight="bold" aria-hidden="true" />
              Add a transaction
            </button>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <section className="empty">
          <h2>Nothing matches these filters</h2>
          <p>Try a different search, type, or category.</p>
          {filtersOn ? (
            <div className="empty-actions">
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : null}
        </section>
      ) : (
        <div className="ledger">
          {groups.map((g) => (
            <section key={g.key} className="ledger-month" aria-labelledby={`m-${g.key}`}>
              <div className="ledger-month-head">
                <h2 id={`m-${g.key}`}>{bucketLabel(g.key, { long: true })}</h2>
                <div className="ledger-month-totals">
                  {g.spent > 0 ? <span>{formatMoney(g.spent)} spent</span> : null}
                  {g.earned > 0 ? <span className="earned">{formatMoney(g.earned)} earned</span> : null}
                </div>
              </div>
              <ul className="ledger-rows">
                {g.rows.map((t) => (
                  <ViewTransition key={t.id} enter="row-in" exit="row-out" default="none">
                    <li>
                      <LedgerRow t={t} onOpen={() => openEditor({ transaction: t })} />
                    </li>
                  </ViewTransition>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function LedgerRow({ t, onOpen }: { t: Transaction; onOpen: () => void }) {
  const c = getCategory(t.category);
  return (
    <button type="button" className="ledger-row" onClick={onOpen} aria-label={`Edit ${t.description || c.label}, ${formatMoney(t.amount_cents)}`}>
      <span className="ledger-date">{formatWeekday(t.occurred_on)}</span>
      <span className="ledger-desc">{t.description || c.label}</span>
      <span className="ledger-cat">
        <span className="swatch" style={{ background: c.color }} />
        <span>{c.label}</span>
      </span>
      <span className={`ledger-amt${t.kind === "income" ? " amt income" : ""}`}>
        {t.kind === "income" ? "+" : ""}
        {formatMoney(t.amount_cents)}
      </span>
    </button>
  );
}

export function LedgerSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading transactions">
      <div className="toolbar">
        <div className="chart-skeleton" style={{ width: 320, height: 40 }} />
      </div>
      <div className="ledger">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="ledger-row" style={{ cursor: "default" }}>
            <div className="chart-skeleton" style={{ height: 14 }} />
            <div className="chart-skeleton" style={{ height: 14, width: "60%" }} />
            <div className="chart-skeleton" style={{ height: 14, width: "70%" }} />
            <div className="chart-skeleton" style={{ height: 14 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
