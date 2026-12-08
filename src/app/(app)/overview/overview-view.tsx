"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, ViewTransition } from "react";
import { getCategory } from "@/lib/categories";
import { bucketLabel, formatDay, formatRange } from "@/lib/dates";
import { formatMoney, splitMoney } from "@/lib/money";
import { stackByCategory, summarize } from "@/lib/summary";
import type { Transaction } from "@/lib/transactions";
import { usePeriod } from "@/lib/use-period";
import { useTransactionCount, useTransactions } from "@/lib/use-transactions";
import { MonthStrip } from "@/components/month-strip";
import { useDataActions } from "@/components/sample-data";
import { useTransactionEditor } from "@/components/transaction-editor";
import { PlusIcon, ReceiptIcon, SparkleIcon } from "@/components/icons";

// The chart library is the heaviest part of the page, so it loads separately.
const SpendingChart = dynamic(() => import("@/components/charts").then((m) => m.SpendingChart), {
  ssr: false,
  loading: () => <div className="chart-box"><div className="chart-skeleton" /></div>,
});
const CategoryDonut = dynamic(() => import("@/components/charts").then((m) => m.CategoryDonut), {
  ssr: false,
  loading: () => <div className="donut-wrap"><div className="chart-skeleton" /></div>,
});

export function OverviewView() {
  const { period, search } = usePeriod();
  const { data: count } = useTransactionCount();
  const { data: rows } = useTransactions(period.from, period.to);
  const summary = useMemo(() => summarize(rows, period, period.group), [rows, period]);
  // A range inside one month reads better day by day than as a single bar.
  const daily =
    period.group === "month" && period.from !== null && period.to !== null && period.from.slice(0, 7) === period.to.slice(0, 7);
  const chartGroup = daily ? "day" : period.group;
  const stacked = useMemo(
    () =>
      stackByCategory(rows, summary, chartGroup, daily ? { from: period.from!, to: period.to! } : undefined),
    [rows, summary, chartGroup, daily, period.from, period.to],
  );

  if (count === 0) return <FirstRun />;

  const amount = splitMoney(summary.spent);
  const multiYear =
    summary.byBucket.length > 0 && summary.byBucket[0].key.slice(0, 4) !== summary.byBucket.at(-1)!.key.slice(0, 4);
  const recent = rows.slice(0, 6);

  return (
    <div>
      <section className="headline" aria-label="Totals for this range">
        <div>
          <p className="headline-label">Total spent</p>
          <p className="big-amount">
            {amount.whole}
            <span className="cents">{amount.fraction}</span>
          </p>
        </div>
        <dl className="stat-row">
          <div className="stat">
            <dt>Earned</dt>
            <dd>{formatMoney(summary.earned)}</dd>
          </div>
          <div className="stat">
            <dt>Left over</dt>
            <dd className={summary.net >= 0 ? "pos" : "neg"}>
              {summary.net >= 0 ? "+" : "−"}
              {formatMoney(Math.abs(summary.net))}
            </dd>
          </div>
          <div className="stat">
            <dt>Per day</dt>
            <dd>{formatMoney(summary.perDay)}</dd>
          </div>
        </dl>
      </section>

      <MonthStrip />

      <div className="grid-2">
        <section className="panel" aria-labelledby="over-time">
          <div className="panel-head">
            <h2 id="over-time" className="panel-title">
              Spending by {chartGroup}
            </h2>
            <span className="panel-sub">{daily ? "Top categories each day" : "Top categories, with income as a line"}</span>
          </div>
          {summary.byBucket.length > 0 && summary.spent + summary.earned > 0 ? (
            <SpendingChart data={stacked.data} series={stacked.series} multiYear={multiYear} showIncome={!daily} />
          ) : (
            <div className="panel-empty">Nothing recorded in this range yet.</div>
          )}
        </section>

        <section className="panel" aria-labelledby="by-category">
          <div className="panel-head">
            <h2 id="by-category" className="panel-title">
              Where it went
            </h2>
            <Link href={`/transactions?${search}`} className="panel-link" transitionTypes={["nav-forward"]}>
              See all
            </Link>
          </div>
          {summary.byCategory.length > 0 ? (
            <>
              <CategoryDonut categories={summary.byCategory} total={summary.spent} />
              <ul className="cat-list">
                {summary.byCategory.slice(0, 6).map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/transactions?${search}&category=${encodeURIComponent(c.id)}`}
                      className="cat-row"
                      transitionTypes={["nav-forward"]}
                    >
                      <span className="swatch" style={{ background: c.color }} />
                      <ViewTransition name={`cat-${c.id}`} share="morph" default="none">
                        <span className="cat-name">{c.label}</span>
                      </ViewTransition>
                      <span className="cat-amount">{formatMoney(c.cents)}</span>
                      <span className="cat-share">{Math.round(c.share * 100)}%</span>
                      <span className="cat-meter" aria-hidden="true">
                        <span style={{ width: `${Math.max(2, c.share * 100)}%`, background: c.color }} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="panel-empty">No spending in this range.</div>
          )}
        </section>
      </div>

      <div className="grid-2" style={{ marginTop: 20 }}>
        <section className="panel" aria-labelledby="largest">
          <div className="panel-head">
            <h2 id="largest" className="panel-title">
              Biggest expenses
            </h2>
            <span className="panel-sub">{formatRange(period.from, period.to)}</span>
          </div>
          <TransactionMiniList rows={summary.largest} empty="No spending in this range." />
        </section>
        <section className="panel" aria-labelledby="recent">
          <div className="panel-head">
            <h2 id="recent" className="panel-title">
              Latest activity
            </h2>
            <Link href={`/transactions?${search}`} className="panel-link" transitionTypes={["nav-forward"]}>
              Open ledger
            </Link>
          </div>
          <TransactionMiniList rows={recent} empty="No transactions in this range." />
        </section>
      </div>

      {summary.byBucket.length > 1 ? (
        <p className="page-sub" style={{ marginTop: 20 }}>
          {summary.count.toLocaleString()} transactions from {bucketLabel(summary.byBucket[0].key, { long: true })} to{" "}
          {bucketLabel(summary.byBucket.at(-1)!.key, { long: true })}.
        </p>
      ) : null}
    </div>
  );
}

function TransactionMiniList({ rows, empty }: { rows: Transaction[]; empty: string }) {
  const openEditor = useTransactionEditor();
  if (rows.length === 0) return <div className="panel-empty">{empty}</div>;
  return (
    <ul className="mini-list">
      {rows.map((t) => {
        const c = getCategory(t.category);
        return (
          <li key={t.id}>
            <button
              type="button"
              className="mini-row"
              onClick={() => openEditor({ transaction: t })}
            >
              <span className="swatch" style={{ background: c.color }} />
              <span style={{ minWidth: 0 }}>
                <span className="desc" style={{ display: "block" }}>
                  {t.description || c.label}
                </span>
                <span className="meta">
                  {c.label}, {formatDay(t.occurred_on)}
                </span>
              </span>
              <span className={`amt${t.kind === "income" ? " income" : ""}`}>
                {t.kind === "income" ? "+" : ""}
                {formatMoney(t.amount_cents)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function FirstRun() {
  const openEditor = useTransactionEditor();
  const { addSampleData } = useDataActions();
  return (
    <section className="empty" aria-labelledby="first-run">
      <ReceiptIcon size={40} weight="duotone" aria-hidden="true" style={{ color: "var(--brand)" }} />
      <h2 id="first-run">Start your ledger</h2>
      <p>
        Add what you spend and earn, and Tally breaks it down by category, month, and year. Want to look around first?
        Add sample data to fill in about 14 months.
      </p>
      <div className="empty-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={() => openEditor()}>
          <PlusIcon size={18} weight="bold" aria-hidden="true" />
          Add a transaction
        </button>
        <button type="button" className="btn btn-secondary btn-lg" onClick={addSampleData}>
          <SparkleIcon size={18} aria-hidden="true" />
          Add sample data
        </button>
      </div>
    </section>
  );
}

export function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading overview">
      <div className="headline">
        <div>
          <div className="chart-skeleton" style={{ width: 180, height: 16 }} />
          <div className="chart-skeleton" style={{ width: 320, height: 72, marginTop: 10 }} />
        </div>
      </div>
      <div className="strip">
        <div className="chart-skeleton" style={{ height: 112 }} />
      </div>
      <div className="grid-2">
        <div className="panel">
          <div className="chart-box">
            <div className="chart-skeleton" />
          </div>
        </div>
        <div className="panel">
          <div className="chart-box">
            <div className="chart-skeleton" />
          </div>
        </div>
      </div>
    </div>
  );
}
