// Proves the row-level security rules in migrations/ work: two users sign up, one adds a
// transaction, and only that user can read it. Signed-out visitors see nothing.
//
// Run it against the local backend (aws amplifygen3 local run must be running):
//   AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
//   CHECK_PASSWORD="$(openssl rand -base64 18)" node scripts/check-access.mjs
//
// It creates two test users. Delete them afterwards with the commands it prints.
// Don't run it against production.

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const password = process.env.CHECK_PASSWORD;
if (!password) throw new Error("Set CHECK_PASSWORD to a throwaway test password.");

const created = [];
async function user(tag) {
  const backend = createClientFromEnv(); // in Node, each client is its own session
  const email = `check-${tag}-${Date.now()}@tally.test`;
  created.push(email);
  for (const r of [
    await backend.auth.signUp.email({ email, password, name: `Check ${tag}` }),
    await backend.auth.signIn.email({ email, password }),
  ]) {
    if (r.error) throw new Error(`${tag}: ${r.error.code ?? ""} ${r.error.message}`);
  }
  return backend;
}

const alice = await user("alice");
const bob = await user("bob");

const ins = await alice
  .from("transactions")
  .insert({ kind: "expense", amount_cents: 1250, category: "dining", description: "Only Alice sees this", occurred_on: "2026-01-15" })
  .select();
if (ins.error) throw new Error(`insert: ${ins.error.code} ${ins.error.message}`);

try {
  const own = (await alice.from("transactions").select("id")).data?.length ?? 0;
  const other = (await bob.from("transactions").select("id")).data?.length ?? 0;
  const anonRead = await createClientFromEnv().from("transactions").select("id");
  const anon = anonRead.data?.length ?? 0;
  const bobDelete = (await bob.from("transactions").delete().eq("id", ins.data[0].id).select()).data?.length ?? 0;
  const forged = await bob
    .from("transactions")
    .insert({ owner_id: "someone-else", kind: "expense", amount_cents: 100, category: "other", occurred_on: "2026-01-15" });

  const ok = own === 1 && other === 0 && anon === 0 && bobDelete === 0 && Boolean(forged.error);
  console.log({
    aliceSeesHerRow: own,
    bobSeesAlicesRow: other,
    signedOutSees: anon,
    bobCanDeleteAlicesRow: bobDelete,
    bobCanInsertForSomeoneElse: !forged.error,
  });
  console.log(ok ? "OK: each user sees only their own transactions" : "FAIL");
  process.exitCode = ok ? 0 : 1;
} finally {
  await alice.from("transactions").delete().eq("id", ins.data[0].id);
  console.log("\nDelete the test users:");
  for (const email of created) console.log(`  aws amplifygen3 local backend user delete --email ${email} --yes`);
}
