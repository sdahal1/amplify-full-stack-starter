import type { Metadata } from "next";
import { Suspense, ViewTransition } from "react";
import { PageTransition } from "@/components/page-transition";
import { PeriodBar } from "@/components/period-bar";
import { OverviewView, OverviewSkeleton } from "./overview-view";

export const metadata: Metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <PageTransition>
      <div>
        <Suspense fallback={<div className="period-bar" style={{ height: 70 }} />}>
          <PeriodBar />
        </Suspense>
        <Suspense
          fallback={
            <ViewTransition exit="slide-down" default="none">
              <OverviewSkeleton />
            </ViewTransition>
          }
        >
          <ViewTransition enter="slide-up" default="none">
            <OverviewView />
          </ViewTransition>
        </Suspense>
      </div>
    </PageTransition>
  );
}
