"use client";

import useSWR, { useSWRConfig } from "swr";
import { useCallback } from "react";
import { countTransactions, fetchTransactions } from "./transactions";

// SWR caches each date range, so switching between Overview and Transactions
// with the same range shows data at once and refreshes it in the background.

export function useTransactions(from: string | null, to: string | null) {
  return useSWR(["transactions", from, to], () => fetchTransactions(from, to), {
    suspense: true,
    revalidateOnFocus: false,
  });
}

export function useTransactionCount() {
  return useSWR(["transactions-count"], countTransactions, { suspense: true, revalidateOnFocus: false });
}

/** Refetches every cached range after a change, so every chart and list stays in sync. */
export function useRefreshTransactions() {
  const { mutate } = useSWRConfig();
  return useCallback(
    () =>
      mutate(
        (key) => Array.isArray(key) && typeof key[0] === "string" && key[0].startsWith("transactions"),
        undefined,
        { revalidate: true },
      ),
    [mutate],
  );
}
