"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useCallback, useMemo } from "react";
import { parsePeriod, periodToSearch, type Period } from "./dates";

/**
 * The selected date range and grouping, stored in the URL (?range=this-year&group=month).
 * Changing it runs inside a transition, so the current charts stay on screen while the
 * next range loads, and the view transitions in globals.css can animate the change.
 */
export function usePeriod() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const period = useMemo(() => parsePeriod(new URLSearchParams(params.toString())), [params]);

  const setPeriod = useCallback(
    (next: Period, extra?: Record<string, string | null>) => {
      const keep: Record<string, string | null> = {};
      const category = params.get("category");
      if (category) keep.category = category;
      startTransition(() => {
        router.replace(`${pathname}?${periodToSearch(next, { ...keep, ...extra })}`, { scroll: false });
      });
    },
    [params, pathname, router],
  );

  return { period, setPeriod, search: periodToSearch(period) };
}
