import { AppShell } from "@/components/app-shell";

// Every page in this folder needs a signed-in user. The pages themselves are
// static files on the CDN; the browser checks the session and loads the data.
export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
