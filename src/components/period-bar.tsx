"use client";

import { PRESETS, formatRange, isISODate, rangeForPreset, type Preset } from "@/lib/dates";
import { usePeriod } from "@/lib/use-period";
import { CalendarDotsIcon } from "./icons";

/** Pick a date range (preset or custom) and whether charts group by month or by year. */
export function PeriodBar() {
  const { period, setPeriod } = usePeriod();

  const choosePreset = (preset: Preset) => {
    if (preset === "custom") {
      // Start the custom range from whatever was showing, or this month.
      const fallback = rangeForPreset("this-month");
      setPeriod({ ...period, preset, from: period.from ?? fallback.from, to: period.to ?? fallback.to });
    } else {
      setPeriod({ ...period, preset, ...rangeForPreset(preset) });
    }
  };

  const setDate = (which: "from" | "to", value: string) => {
    if (value && !isISODate(value)) return;
    setPeriod({ ...period, preset: "custom", [which]: value || null });
  };

  return (
    <div className="period-bar">
      <label className="visually-hidden" htmlFor="period-preset">
        Date range
      </label>
      <select
        id="period-preset"
        className="select"
        value={period.preset}
        onChange={(e) => choosePreset(e.target.value as Preset)}
      >
        {PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>

      {period.preset === "custom" ? (
        <div className="period-dates">
          <label className="visually-hidden" htmlFor="period-from">
            From
          </label>
          <input
            id="period-from"
            type="date"
            className="input input-date"
            value={period.from ?? ""}
            max={period.to ?? undefined}
            onChange={(e) => setDate("from", e.target.value)}
          />
          <span aria-hidden="true">–</span>
          <label className="visually-hidden" htmlFor="period-to">
            To
          </label>
          <input
            id="period-to"
            type="date"
            className="input input-date"
            value={period.to ?? ""}
            min={period.from ?? undefined}
            onChange={(e) => setDate("to", e.target.value)}
          />
        </div>
      ) : (
        <span className="period-range-label" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <CalendarDotsIcon size={16} aria-hidden="true" />
          {formatRange(period.from, period.to)}
        </span>
      )}

      <div className="period-group">
        <span id="group-label">Group by</span>
        <div className="segmented" role="group" aria-labelledby="group-label">
          <button
            type="button"
            aria-pressed={period.group === "month"}
            onClick={() => setPeriod({ ...period, group: "month" })}
          >
            Month
          </button>
          <button
            type="button"
            aria-pressed={period.group === "year"}
            onClick={() => setPeriod({ ...period, group: "year" })}
          >
            Year
          </button>
        </div>
      </div>
    </div>
  );
}
