"use client";

import { createContext, use, useCallback, useMemo, useState } from "react";
import { buildSampleTransactions } from "@/lib/sample-data";
import { deleteAllTransactions, insertTransactions } from "@/lib/transactions";
import { useRefreshTransactions } from "@/lib/use-transactions";
import { ConfirmDialog } from "./confirm-dialog";
import { useToast } from "./toast";

type Actions = {
  addSampleData: () => void;
  deleteAll: () => void;
  busy: boolean;
};

const Ctx = createContext<Actions | null>(null);

export function useDataActions() {
  const ctx = use(Ctx);
  if (!ctx) throw new Error("useDataActions must be used inside <DataActionsProvider>");
  return ctx;
}

/** "Add sample data" and "Delete all transactions", shared by the account menu and empty states. */
export function DataActionsProvider({ children }: { children: React.ReactNode }) {
  const [confirm, setConfirm] = useState<"sample" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = useRefreshTransactions();
  const toast = useToast();

  const run = useCallback(
    async (kind: "sample" | "delete") => {
      setBusy(true);
      try {
        if (kind === "sample") {
          const rows = buildSampleTransactions();
          await insertTransactions(rows);
          toast(`Added ${rows.length} sample transactions`);
        } else {
          await deleteAllTransactions();
          toast("Deleted all your transactions");
        }
        await refresh();
        setConfirm(null);
      } catch (err) {
        toast(err instanceof Error ? err.message : "Something went wrong. Try again.", "error");
      } finally {
        setBusy(false);
      }
    },
    [refresh, toast],
  );

  const value = useMemo(
    () => ({ addSampleData: () => setConfirm("sample"), deleteAll: () => setConfirm("delete"), busy }),
    [busy],
  );

  return (
    <Ctx value={value}>
      {children}
      <ConfirmDialog
        open={confirm === "sample"}
        title="Add sample data?"
        confirmLabel="Add sample data"
        busyLabel="Adding…"
        busy={busy}
        onConfirm={() => run("sample")}
        onCancel={() => !busy && setConfirm(null)}
      >
        <p>
          This adds about 14 months of example spending and income to your account, ending today, so you can try the
          charts. You can delete it all later from the account menu.
        </p>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "delete"}
        title="Delete all transactions?"
        confirmLabel="Delete everything"
        busyLabel="Deleting…"
        busy={busy}
        danger
        onConfirm={() => run("delete")}
        onCancel={() => !busy && setConfirm(null)}
      >
        <p>This permanently deletes every transaction in your account, including sample data. You can&apos;t undo this.</p>
      </ConfirmDialog>
    </Ctx>
  );
}
