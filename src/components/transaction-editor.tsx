"use client";

import { createContext, use, useCallback, useId, useMemo, useRef, useState } from "react";
import { categoriesFor, type Kind } from "@/lib/categories";
import { todayISO, isISODate } from "@/lib/dates";
import { centsToInput, parseAmountToCents } from "@/lib/money";
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
  type Transaction,
  type TransactionInput,
} from "@/lib/transactions";
import { useRefreshTransactions } from "@/lib/use-transactions";
import { useToast } from "./toast";
import { TrashIcon, XIcon } from "./icons";

type OpenArgs = { transaction?: Transaction; kind?: Kind };

const EditorContext = createContext<((args?: OpenArgs) => void) | null>(null);

export function useTransactionEditor() {
  const ctx = use(EditorContext);
  if (!ctx) throw new Error("useTransactionEditor must be used inside <TransactionEditorProvider>");
  return ctx;
}

type FormState = {
  kind: Kind;
  amount: string;
  category: string;
  description: string;
  date: string;
};

function initialForm(args?: OpenArgs): FormState {
  const t = args?.transaction;
  if (t) {
    return {
      kind: t.kind,
      amount: centsToInput(t.amount_cents),
      category: t.category,
      description: t.description,
      date: t.occurred_on,
    };
  }
  const kind = args?.kind ?? "expense";
  return { kind, amount: "", category: categoriesFor(kind)[0].id, description: "", date: todayISO() };
}

/** Owns the add and edit dialog, so any button in the app can open it. */
export function TransactionEditorProvider({ children }: { children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [form, setForm] = useState<FormState>(() => initialForm());
  const [errors, setErrors] = useState<Partial<Record<keyof FormState | "form", string>>>({});
  const [busy, setBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const refresh = useRefreshTransactions();
  const toast = useToast();
  const titleId = useId();

  const open = useCallback((args?: OpenArgs) => {
    setEditing(args?.transaction ?? null);
    setForm(initialForm(args));
    setErrors({});
    setConfirmingDelete(false);
    dialogRef.current?.showModal();
    // Put the cursor in the amount field so people can start typing right away.
    requestAnimationFrame(() => amountRef.current?.focus());
  }, []);

  const close = () => dialogRef.current?.close();

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined, form: undefined }));
  };

  const switchKind = (kind: Kind) => {
    setForm((f) => (f.kind === kind ? f : { ...f, kind, category: categoriesFor(kind)[0].id }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cents = parseAmountToCents(form.amount);
    const next: typeof errors = {};
    if (cents === null) next.amount = "Enter an amount greater than zero, like 12.50.";
    if (!isISODate(form.date)) next.date = "Pick a date.";
    if (form.description.length > 120) next.description = "Keep the note under 120 characters.";
    if (Object.keys(next).length) {
      setErrors(next);
      if (next.amount) amountRef.current?.focus();
      return;
    }

    const input: TransactionInput = {
      kind: form.kind,
      amount_cents: cents!,
      category: form.category,
      description: form.description.trim(),
      occurred_on: form.date,
    };

    setBusy(true);
    try {
      if (editing) {
        await updateTransaction(editing.id, input);
        toast("Changes saved");
      } else {
        await createTransaction(input);
        toast(form.kind === "expense" ? "Expense added" : "Income added");
      }
      close();
      await refresh();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Couldn't save. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    setBusy(true);
    try {
      await deleteTransaction(editing.id);
      close();
      toast("Transaction deleted");
      await refresh();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Couldn't delete. Try again." });
    } finally {
      setBusy(false);
    }
  };

  const value = useMemo(() => open, [open]);
  const categories = categoriesFor(form.kind);

  return (
    <EditorContext value={value}>
      {children}
      <dialog ref={dialogRef} className="dialog" aria-labelledby={titleId} onClose={() => setBusy(false)}>
        <form onSubmit={submit} noValidate>
          <div className="dialog-head">
            <h2 id={titleId}>{editing ? "Edit transaction" : "Add a transaction"}</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <XIcon size={18} weight="bold" />
            </button>
          </div>

          <div className="dialog-body">
            <div className="segmented kind-toggle" role="group" aria-label="Type">
              <button type="button" aria-pressed={form.kind === "expense"} onClick={() => switchKind("expense")}>
                Spending
              </button>
              <button type="button" aria-pressed={form.kind === "income"} onClick={() => switchKind("income")}>
                Income
              </button>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="tx-amount">
                Amount
              </label>
              <div className="amount-field">
                <span className="prefix" aria-hidden="true">
                  $
                </span>
                <input
                  ref={amountRef}
                  id="tx-amount"
                  name="amount"
                  className="input"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  value={form.amount}
                  onChange={(e) => update("amount", e.target.value)}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? "tx-amount-error" : undefined}
                />
              </div>
              {errors.amount ? (
                <p id="tx-amount-error" className="field-error">
                  {errors.amount}
                </p>
              ) : null}
            </div>

            <div className="field-row">
              <div className="field">
                <label className="field-label" htmlFor="tx-category">
                  Category
                </label>
                <select
                  id="tx-category"
                  name="category"
                  className="select"
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="field-label" htmlFor="tx-date">
                  Date
                </label>
                <input
                  id="tx-date"
                  name="date"
                  type="date"
                  className="input input-date"
                  value={form.date}
                  onChange={(e) => update("date", e.target.value)}
                  aria-invalid={Boolean(errors.date)}
                />
                {errors.date ? <p className="field-error">{errors.date}</p> : null}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="tx-description">
                Note <span className="field-hint">(optional)</span>
              </label>
              <input
                id="tx-description"
                name="description"
                className="input"
                autoComplete="off"
                maxLength={120}
                placeholder={form.kind === "expense" ? "Groceries for the week…" : "Paycheck…"}
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
              />
            </div>

            {errors.form ? (
              <p className="field-error" role="alert">
                {errors.form}
              </p>
            ) : null}

            {confirmingDelete ? (
              <div className="confirm-box" role="alert">
                <span>Delete this transaction? You can&apos;t undo this.</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>
                    {busy ? "Deleting…" : "Delete transaction"}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setConfirmingDelete(false)}>
                    Keep it
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="dialog-foot">
            {editing && !confirmingDelete ? (
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmingDelete(true)}>
                <TrashIcon size={16} weight="bold" />
                Delete
              </button>
            ) : null}
            <span className="spacer" />
            <button type="button" className="btn btn-secondary" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy && !confirmingDelete ? "Saving…" : editing ? "Save changes" : "Add transaction"}
            </button>
          </div>
        </form>
      </dialog>
    </EditorContext>
  );
}
