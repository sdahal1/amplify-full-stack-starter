import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { PageTransition } from "@/components/page-transition";
import { PeriodBar } from "@/components/period-bar";
import { LedgerSkeleton, TransactionsView } from "./transactions-view";

export const metadata: Metadata = { title: "Transactions" };

export default function TransactionsPage() {
  return (
    <PageTransition>
      <div>
        <div className="page-title-row" style={{ marginBottom: 0 }}>
          <div>
            <h1 className="page-title">Transactions</h1>
            <p className="page-sub">Every purchase and paycheck in the selected range. Select a row to edit it.</p>
          </div>
        </div>
        <Suspense fallback={<div className="period-bar" style={{ height: 70 }} />}>
          <PeriodBar />
        </Suspense>
        <Suspense
          fallback={
            <ViewTransition exit="slide-down" default="none">
              <LedgerSkeleton />
            </ViewTransition>
          }
        >
          <ViewTransition enter="slide-up" default="none">
            <TransactionsView />
          </ViewTransition>
        </Suspense>
      </div>
    </PageTransition>
  );
}
