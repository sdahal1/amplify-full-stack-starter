"use client";

// Charts are loaded with next/dynamic from the overview page, so the chart library
// only downloads when someone opens the overview.

import { useSyncExternalStore } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { bucketLabel } from "@/lib/dates";
import { formatMoney, formatMoneyCompact, formatMoneyWhole } from "@/lib/money";
import type { CategoryTotal, StackRow } from "@/lib/summary";

type Series = { id: string; label: string; color: string };

/**
 * SVG chart libraries need real color values, so this reads the CSS variables
 * from globals.css, and reads them again when the system switches light or dark mode.
 */
const colorCache = new Map<string, Record<string, string>>();

function subscribeToScheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function useResolvedColors(vars: string[]) {
  const key = vars.join("|");
  const getSnapshot = () => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const cacheKey = `${dark ? "dark" : "light"}|${key}`;
    let colors = colorCache.get(cacheKey);
    if (!colors) {
      const style = getComputedStyle(document.documentElement);
      colors = {};
      for (const v of key.split("|")) {
        const name = v.replace(/^var\((--[^)]+)\)$/, "$1");
        colors[v] = style.getPropertyValue(name).trim() || "#888";
      }
      colorCache.set(cacheKey, colors);
    }
    return colors;
  };
  return useSyncExternalStore(subscribeToScheme, getSnapshot, getSnapshot);
}

const BASE_VARS = ["var(--line)", "var(--muted)", "var(--income)", "var(--surface-2)"];

type TipEntry = { dataKey?: string | number; value?: number; color?: string; name?: string };

function StackTooltip({
  active,
  payload,
  label,
  series,
  colors,
  showIncome,
}: {
  active?: boolean;
  payload?: TipEntry[];
  label?: string;
  series: Series[];
  colors: Record<string, string>;
  showIncome: boolean;
}) {
  if (!active || !payload?.length || !label) return null;
  const row = (payload[0] as unknown as { payload: StackRow }).payload;
  const parts = series.filter((s) => (row[s.id] as number) > 0).toReversed();
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{bucketLabel(label, { long: true })}</div>
      {parts.map((s) => (
        <div key={s.id} className="chart-tooltip-row">
          <span className="swatch" style={{ background: colors[s.color] }} />
          <span>{s.label}</span>
          <span className="num">{formatMoney(row[s.id] as number)}</span>
        </div>
      ))}
      <div className="chart-tooltip-row total">
        <span className="swatch" style={{ background: "transparent" }} />
        <span>Spent</span>
        <span className="num">{formatMoney(row.spent)}</span>
      </div>
      {showIncome ? (
        <div className="chart-tooltip-row">
          <span className="swatch line" style={{ background: colors["var(--income)"] }} />
          <span>Income</span>
          <span className="num">{formatMoney(row.earned)}</span>
        </div>
      ) : null}
    </div>
  );
}

/** Stacked bars of spending by category for each month or year, with income as a line. */
export function SpendingChart({
  data,
  series,
  multiYear,
  showIncome = true,
}: {
  data: StackRow[];
  series: Series[];
  multiYear: boolean;
  showIncome?: boolean;
}) {
  const colors = useResolvedColors([...BASE_VARS, ...series.map((s) => s.color)]);
  const many = data.length > 14;

  return (
    <>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} barCategoryGap={many ? "18%" : "28%"}>
            <CartesianGrid vertical={false} stroke={colors["var(--line)"]} />
            <XAxis
              dataKey="key"
              tickLine={false}
              axisLine={false}
              tick={{ fill: colors["var(--muted)"], fontSize: 12 }}
              tickFormatter={(k: string) => bucketLabel(k, { showYear: multiYear })}
              interval="preserveStartEnd"
              minTickGap={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tick={{ fill: colors["var(--muted)"], fontSize: 12 }}
              tickFormatter={(v: number) => formatMoneyCompact(v)}
            />
            <Tooltip
              cursor={{ fill: colors["var(--surface-2)"] }}
              content={(props) => (
                <StackTooltip
                  active={props.active}
                  payload={props.payload as unknown as TipEntry[]}
                  label={props.label as string | undefined}
                  series={series}
                  colors={colors}
                  showIncome={showIncome}
                />
              )}
            />
            {series.map((s, i) => (
              <Bar
                key={s.id}
                dataKey={s.id}
                stackId="spent"
                fill={colors[s.color]}
                radius={i === series.length - 1 ? [4, 4, 0, 0] : 0}
                maxBarSize={44}
                isAnimationActive
                animationDuration={500}
              />
            ))}
            {showIncome ? (
            <Line
              type="monotone"
              dataKey="earned"
              stroke={colors["var(--income)"]}
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4 }}
              animationDuration={500}
            />
            ) : null}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ul className="legend" aria-label="Chart legend">
        {series.map((s) => (
          <li key={s.id}>
            <span className="swatch" style={{ background: colors[s.color] }} />
            {s.label}
          </li>
        ))}
        {showIncome ? (
          <li>
            <span className="swatch line" style={{ background: colors["var(--income)"] }} />
            Income
          </li>
        ) : null}
      </ul>
    </>
  );
}

/** Share of spending by category, with the total in the middle. */
export function CategoryDonut({ categories, total }: { categories: CategoryTotal[]; total: number }) {
  const colors = useResolvedColors(categories.map((c) => c.color));
  return (
    <div className="donut-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={categories}
            dataKey="cents"
            nameKey="label"
            innerRadius="68%"
            outerRadius="96%"
            paddingAngle={1.2}
            cornerRadius={3}
            stroke="none"
            startAngle={90}
            endAngle={-270}
            animationDuration={600}
          >
            {categories.map((c) => (
              <Cell key={c.id} fill={colors[c.color]} />
            ))}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const c = payload[0].payload as CategoryTotal;
              return (
                <div className="chart-tooltip" style={{ minWidth: 0 }}>
                  <div className="chart-tooltip-row">
                    <span className="swatch" style={{ background: colors[c.color] }} />
                    <span style={{ color: "var(--ink)", fontWeight: 700 }}>{c.label}</span>
                  </div>
                  <div className="num" style={{ marginTop: 4 }}>
                    {formatMoney(c.cents)} ({Math.round(c.share * 100)}%)
                  </div>
                </div>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-center" aria-hidden="true">
        <strong>{formatMoneyWhole(total)}</strong>
        <span>spent</span>
      </div>
    </div>
  );
}
