import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Amplify sets these two variables for every build and for `aws amplifygen3 local run`.
  // Listing them here inlines them into the browser bundle so the client can reach the backend.
  // Both are safe to ship to the browser: row-level security protects the data.
  env: {
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL ?? "",
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? "",
  },
};

export default nextConfig;
