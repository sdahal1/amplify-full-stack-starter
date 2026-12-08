"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useSWRConfig } from "swr";
import { useAuth } from "./auth-provider";
import { Brand } from "./brand";
import { TransactionEditorProvider, useTransactionEditor } from "./transaction-editor";
import { DataActionsProvider, useDataActions } from "./sample-data";
import { ChartDonutIcon, CloudIcon, ListBulletsIcon, PlusIcon, SignOutIcon, SparkleIcon, TrashIcon } from "./icons";
import { periodToSearch, parsePeriod } from "@/lib/dates";

const NAV = [
  { href: "/overview", label: "Overview", Icon: ChartDonutIcon },
  { href: "/transactions", label: "Transactions", Icon: ListBulletsIcon },
];

/** Keeps the selected date range when you switch tabs. */
function NavLinks({ withSearch }: { withSearch: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const search = withSearch ? periodToSearch(parsePeriod(new URLSearchParams(params.toString()))) : "";
  return <NavList pathname={pathname} search={search} />;
}

function NavList({ pathname, search }: { pathname: string; search: string }) {
  return (
    <nav className="app-nav" aria-label="Main">
      {NAV.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={search ? `${href}?${search}` : href}
          aria-current={pathname === href ? "page" : undefined}
          transitionTypes={["nav-lateral"]}
        >
          <Icon size={18} weight={pathname === href ? "fill" : "regular"} aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function AccountMenu() {
  const { user, signOut } = useAuth();
  const { addSampleData, deleteAll } = useDataActions();
  const { mutate } = useSWRConfig();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const initial = (user?.name || user?.email || "?").trim().charAt(0).toUpperCase();

  const closeMenu = () => menuRef.current?.hidePopover();

  const handleSignOut = async () => {
    closeMenu();
    await signOut();
    // Forget the cached rows so the next person on this browser sees nothing of yours.
    await mutate(() => true, undefined, { revalidate: false });
    router.replace("/sign-in");
  };

  return (
    <>
      <button type="button" className="avatar-btn" popoverTarget="account-menu" aria-label="Account menu">
        {initial}
      </button>
      <div ref={menuRef} id="account-menu" popover="auto" className="menu">
        <div className="menu-head">
          <strong>{user?.name || "Your account"}</strong>
          <span>{user?.email}</span>
        </div>
        <button
          type="button"
          className="menu-item"
          onClick={() => {
            closeMenu();
            addSampleData();
          }}
        >
          <SparkleIcon size={18} aria-hidden="true" />
          Add sample data
        </button>
        <Link href="/deployment" className="menu-item" onClick={closeMenu}>
          <CloudIcon size={18} aria-hidden="true" />
          How this app runs
        </Link>
        <div className="menu-sep" role="separator" />
        <button
          type="button"
          className="menu-item danger"
          onClick={() => {
            closeMenu();
            deleteAll();
          }}
        >
          <TrashIcon size={18} aria-hidden="true" />
          Delete all transactions
        </button>
        <button type="button" className="menu-item" onClick={handleSignOut}>
          <SignOutIcon size={18} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </>
  );
}

function AddButton() {
  const openEditor = useTransactionEditor();
  return (
    <button type="button" className="btn btn-primary" onClick={() => openEditor()}>
      <PlusIcon size={16} weight="bold" aria-hidden="true" />
      <span className="btn-add-label">Add transaction</span>
    </button>
  );
}

function Header() {
  const pathname = usePathname();
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Brand href="/overview" />
        <Suspense fallback={<NavList pathname={pathname} search="" />}>
          <NavLinks withSearch />
        </Suspense>
        <div className="app-header-actions">
          <AddButton />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

/** Everything behind sign-in: checks the session, then shows the header and the page. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, error } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === "signed-out" && !error) {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
    }
  }, [status, error, router, pathname]);

  if (status === "unconfigured") {
    return (
      <main className="center-state">
        <div style={{ maxWidth: "52ch", display: "grid", gap: 12 }}>
          <h1 className="page-title">The backend isn&apos;t connected</h1>
          <p>
            This page needs the Amplify backend. Run <code>aws amplifygen3 local run</code> to start it on your
            computer, or <code>aws amplifygen3 deploy</code> to put the app on AWS.
          </p>
        </div>
      </main>
    );
  }

  if (status === "signed-out" && error) {
    return (
      <main className="center-state">
        <div style={{ maxWidth: "52ch", display: "grid", gap: 12 }}>
          <h1 className="page-title">Can&apos;t reach the backend</h1>
          <p>{error} Check that it&apos;s running, then reload the page.</p>
        </div>
      </main>
    );
  }

  if (status !== "signed-in") {
    return (
      <main className="center-state" aria-busy="true">
        <div style={{ display: "grid", justifyItems: "center", gap: 12 }}>
          <div className="spinner" aria-hidden="true" />
          <p>{status === "loading" ? "Checking sign-in…" : "Taking you to sign in…"}</p>
        </div>
      </main>
    );
  }

  return (
    <TransactionEditorProvider>
      <DataActionsProvider>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Header />
        <main id="main" className="page">
          {children}
        </main>
      </DataActionsProvider>
    </TransactionEditorProvider>
  );
}
