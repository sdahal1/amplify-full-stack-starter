const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const currencyWhole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const compact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatMoney(cents: number) {
  return currency.format(cents / 100);
}

export function formatMoneyWhole(cents: number) {
  return currencyWhole.format(Math.round(cents / 100));
}

/** Short labels for chart axes, such as $1.2K. */
export function formatMoneyCompact(cents: number) {
  return compact.format(cents / 100);
}

/** Splits a formatted amount so the cents can be styled smaller. */
export function splitMoney(cents: number) {
  const text = formatMoney(Math.abs(cents));
  const dot = text.lastIndexOf(".");
  return {
    sign: cents < 0 ? "−" : "",
    whole: dot === -1 ? text : text.slice(0, dot),
    fraction: dot === -1 ? "" : text.slice(dot),
  };
}

/**
 * Turns what someone typed ("12", "12.5", "$1,204.99") into cents.
 * Returns null when it isn't a positive amount with at most two decimals.
 */
export function parseAmountToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0) return null;
  return cents;
}

export function centsToInput(cents: number) {
  return (cents / 100).toFixed(2);
}
