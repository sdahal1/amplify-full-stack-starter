-- create transactions
--
-- One row per money movement: something a user spent (expense) or earned (income).
-- Row-level security makes sure each signed-in user only ever sees and changes
-- their own rows, even though every user talks to the same table.

create table public.transactions (
  id           bigint generated always as identity primary key,
  -- Who owns the row. Filled in from the signed-in user's id, never from the browser.
  owner_id     text not null default auth.uid() references auth."user"(id) on delete cascade,
  kind         text not null check (kind in ('expense', 'income')),
  -- Money is stored in cents as a whole number, so $12.34 is 1234. No rounding errors.
  amount_cents bigint not null check (amount_cents > 0 and amount_cents <= 100000000000),
  category     text not null check (char_length(category) between 1 and 40),
  description  text not null default '' check (char_length(description) <= 120),
  occurred_on  date not null default current_date,
  created_at   timestamptz not null default now()
);

-- Every query filters by owner and date, so index them together.
create index transactions_owner_occurred_idx on public.transactions (owner_id, occurred_on desc);

-- Row-level security: rows are invisible unless a policy below allows them.
alter table public.transactions enable row level security;

create policy "transactions_select_own" on public.transactions for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "transactions_insert_own" on public.transactions for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "transactions_update_own" on public.transactions for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "transactions_delete_own" on public.transactions for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- The Data API can reach the table only after this grant. Signed-out visitors (anon) get nothing.
grant select, insert, update, delete on public.transactions to authenticated;
