"use client";

import Link from "next/link";
import { useAuth } from "./auth-provider";

/** Signed-in visitors get a way straight back into the app. */
export function LandingActions({ size = "default" }: { size?: "default" | "lg" }) {
  const { status } = useAuth();
  const lg = size === "lg" ? " btn-lg" : "";

  if (status === "signed-in") {
    return (
      <Link href="/overview" className={`btn btn-primary${lg}`} transitionTypes={["nav-forward"]}>
        Open your overview
      </Link>
    );
  }

  return (
    <>
      <Link href="/sign-up" className={`btn btn-primary${lg}`} transitionTypes={["nav-forward"]}>
        Create a free account
      </Link>
      <Link href="/sign-in" className={`btn ${size === "lg" ? "btn-secondary" : "btn-ghost"}${lg}`} transitionTypes={["nav-forward"]}>
        Sign in
      </Link>
    </>
  );
}
