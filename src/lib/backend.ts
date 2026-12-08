"use client";

import { createClient } from "@aws-amplifygen3/backend-client-js";

// One client for the whole browser tab. It handles both sign-in (/auth) and
// reading and writing rows (/rest). After a user signs in, every query carries
// their token, so the row-level security policies in migrations/ apply to them.
//
// Where the values come from:
// - `aws amplifygen3 local run` sets them to the local backend running in Docker.
// - Every Amplify deployment sets them to that environment's backend in AWS.
// next.config.ts inlines them into the browser bundle at build time.
let client: ReturnType<typeof createClient> | undefined;

export function backendConfigured() {
  return Boolean(process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
}

export function backend() {
  if (!client) {
    const url = process.env.AMPLIFY_BACKEND_URL!;
    const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!;
    if (!url || !key) {
      throw new Error(
        "The backend URL and key are missing. Start the app with `aws amplifygen3 local run`, or deploy it with `aws amplifygen3 deploy`.",
      );
    }
    client = createClient(url, key);
  }
  return client;
}
