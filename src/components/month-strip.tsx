"use client";

import { startTransition, useMemo, useState } from "react";
import { bucketLabel, todayISO, toISO } from "@/lib/dates";
import { formatMoneyCompact, formatMoney } from "@/lib/money";
import { usePeriod } from "@/lib/use-period";
import { useTransactions } from "@/lib/use-transactions";
import { CaretLeftIcon, CaretRightIcon } from "./icons";

/**
 * Twelve months of one year side by side. The bar height is that month's spending, months
 * inside the selected range are inked in, and clicking a month jumps to it.
 */
export function MonthStrip() {
  const { period, setPeriod } = usePeriod();
  const anchorYear = Number((period.to ?? todayISO()).slice(0, 4));
  const [year, setYear] = useState(anchorYear);
  const [lastAnchor, setLastAnchor] = useState(anchorYear);
  // Follow the selected range when it moves to another year.
  if (anchorYear !== lastAnchor) {
    setLastAnchor(anchorYear);
    setYear(anchorYear);
  }

  return (
    <section className="strip" aria-labelledby="strip-title">
      <div className="strip-head">
        <div className="strip-title">
          <button type="button" className="icon-btn" onClick={() => startTransition(() => setYear((y) => y - 1))} aria-label="Previous year">
            <CaretLeftIcon size={16} weight="bold" />
          </button>
          <h2 id="strip-title" className="num">
            {year}
          </h2>
          <button type="button" className="icon-btn" onClick={() => startTransition(() => setYear((y) => y + 1))} aria-label="Next year">
            <CaretRightIcon size={16} weight="bold" />
          </button>
        </div>
        <span className="strip-hint">Spending by month. Select a month to see it.</span>
      </div>
      <StripMonths
        year={year}
        from={period.from}
        to={period.to}
        onPick={(from, to) => setPeriod({ ...period, preset: "custom", from, to })}
      />
    </section>
  );
}

function StripMonths({
  year,
  from,
  to,
  onPick,
}: {
  year: number;
  from: string | null;
  to: string | null;
  onPick: (from: string, to: string) => void;
}) {
  const { data: rows } = useTransactions(`${year}-01-01`, `${year}-12-31`);
  const thisMonth = todayISO().slice(0, 7);

  const totals = useMemo(() => {
    const spent = new Array<number>(12).fill(0);
    for (const r of rows) if (r.kind === "expense") spent[Number(r.occurred_on.slice(5, 7)) - 1] += r.amount_cents;
    return spent;
  }, [rows]);
  const max = Math.max(...totals, 1);
  const allInRange = (!from || from <= `${year}-01-01`) && (!to || to >= `${year}-12-31`);

  return (
    <div className={`strip-months${allInRange ? " all-in-range" : ""}`}>
      {totals.map((cents, i) => {
        const key = `${year}-${String(i + 1).padStart(2, "0")}`;
        const start = `${key}-01`;
        const end = toISO(new Date(year, i + 1, 0));
        const inRange = (!from || end >= from) && (!to || start <= to);
        const future = key > thisMonth;
        const label = bucketLabel(key, { long: true });
        return (
          <button
            key={key}
            type="button"
            className={`strip-month${inRange ? " in-range" : ""}${future ? " future" : ""}${key === thisMonth ? " current" : ""}`}
            onClick={() => onPick(start, end)}
            aria-label={`${label}: ${future ? "upcoming" : `${formatMoney(cents)} spent`}`}
            aria-pressed={from === start && to === end}
          >
            <span className="strip-bar-track">
              <span className="strip-bar" style={{ height: future ? 8 : `${Math.max(4, (cents / max) * 100)}%` }} />
            </span>
            <span className="strip-label">{bucketLabel(key)}</span>
            <span className="strip-amount">{future ? "–" : formatMoneyCompact(cents)}</span>
          </button>
        );
      })}
    </div>
  );
}
