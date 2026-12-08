# Tally: a full-stack finance tracker you can deploy for free on AWS Amplify

Tally is a personal finance tracker. You sign up, log what you spend and earn, and see it by category, month, or year with charts. It's starter code for learning how to deploy a full-stack app on [AWS Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/welcome.html?trk=551ca555-cacd-46b2-b208-a024c643765c&sc_channel=el): a Next.js website, a PostgreSQL database, and user sign-in, all deployed with one command.

![The Tally overview: total spent, a month-by-month strip, spending by category, and a category donut chart](docs/overview.png)

## What you'll deploy

| Part | What it is | Where it lives in this repo |
| --- | --- | --- |
| Website | Next.js 16 app: landing page, sign-in, Overview with charts, Transactions ledger | `src/app/` |
| Database | PostgreSQL table `transactions` with row-level security, so each user sees only their own rows | `migrations/` |
| Sign-in | Email and password accounts, managed by the Amplify backend | `amplify.jsonc` (`backend.auth`) |
| Data API | The browser reads and writes rows over HTTPS with the Amplify client SDK | `src/lib/transactions.ts` |
| Amplify settings | App name, environments, build command, backend | `amplify.jsonc` |

## What you need

- An AWS account. A new account on the free plan works.
- [Node.js](https://nodejs.org/?trk=551ca555-cacd-46b2-b208-a024c643765c&sc_channel=el) 22.12 or later, and Git.
- The latest AWS CLI v2, which includes the `aws amplifygen3` commands. Check with `aws amplifygen3 help`. If it says `invalid choice`, [update the AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html?trk=551ca555-cacd-46b2-b208-a024c643765c&sc_channel=el).
- Optional: a coding agent (Kiro, Claude Code, Codex, Cursor) with [Agent Toolkit for AWS](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/what-is-agent-toolkit.html?trk=551ca555-cacd-46b2-b208-a024c643765c&sc_channel=el). Its setup installs the AWS CLI and signs you in. See [PROMPT.md](PROMPT.md) for a prompt you can paste.

You don't need Docker to deploy. You only need it (or [Finch](https://runfinch.com/?trk=551ca555-cacd-46b2-b208-a024c643765c&sc_channel=el)) if you also want to run the backend on your computer.

## Deploy it to AWS Amplify

1. Get the code:

   ```bash
   git clone https://github.com/sdahal1/tally-finance-tracker.git
   cd tally-finance-tracker
   ```

   You don't need to run `npm install` to deploy: Amplify installs the packages and builds the site in the cloud. Run `npm install` and `npm run build` only if you want to check for build errors on your computer first.

2. Sign in to AWS and check that the Amplify commands can see your account:

   ```bash
   aws login
   aws amplifygen3 app list
   ```

   In a new account, `app list` prints `No apps found in this account and region.` That's what you want.

3. Deploy to the `preview` environment:

   ```bash
   aws amplifygen3 deploy
   ```

   The first deploy creates the app, creates the backend's database, applies `migrations/`, and builds the site. Creating the database can keep the deployment in `Queued` for a while, so let it run. When it finishes, the command prints a `Visit:` URL.

4. Open the URL, create an account, and choose **Add sample data** to fill in about 14 months of example spending.

5. When you're ready to make it your live site, deploy to `production`:

   ```bash
   aws amplifygen3 deploy --env production
   ```

   Production gets its own database. It has your tables but none of the rows or users from `preview`, so you sign up again there.

### Change something and deploy again

Edit the code, then run `aws amplifygen3 deploy` again. To change the database, add a new migration file (never edit one that's already applied), then deploy. To undo a bad website release, run `aws amplifygen3 rollback --env production`. A rollback changes the website only; it doesn't undo database changes.

## Run it on your computer (optional)

The Amplify CLI can run the whole backend (database, sign-in, and Data API) on your computer in a container, and start the Next.js dev server already connected to it.

1. Start Docker Desktop. To use Finch instead, run `finch vm start` and `export AWS_AMPLIFY_CONTAINER_RUNTIME=finch`.
2. Run:

   ```bash
   aws amplifygen3 local run
   ```

   It applies `migrations/` to a local PostgreSQL database, then starts the app at `http://localhost:3000`. It also prints a local console URL where you can browse tables and users.

Nothing you do locally is copied to AWS when you deploy: no rows and no users.

## How it works

```text
Browser
  │  pages (HTML, JS, CSS)          ◄── CDN (static files built at deploy time)
  │  /deployment page               ◄── Server compute in your Region (rendered per request)
  │
  └─ sign-in and data (HTTPS) ──►  Amplify backend
                                     ├─ Auth (email and password)
                                     ├─ Data API (/rest/transactions)
                                     └─ PostgreSQL database with row-level security
```

- **The pages are static.** Next.js builds the landing, sign-in, Overview, and Transactions pages once during the deploy, and Amplify serves them from its CDN.
- **Your browser loads the data.** After you sign in, the browser asks the Data API for your transactions and adds them up for the charts (`src/lib/summary.ts`).
- **The database decides who sees what.** The migration in `migrations/` turns on row-level security and adds rules that compare each row's `owner_id` with the signed-in user's id. The app never filters by user itself. If a bug in the app asked for someone else's rows, the database would return none.
- **One page renders on the server.** `/deployment` ("How this app runs", in the account menu) renders on every request, so you can see server compute at work. It shows the time it was rendered, where it's running, and which backend it's connected to.
- **The backend URL and key are public on purpose.** Amplify sets `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` for every build, and `next.config.ts` puts them in the browser bundle. The key only lets a browser talk to the backend. Row-level security protects the data.

### Check the access rules

`scripts/check-access.mjs` signs up two test users and checks that neither can read, change, or delete the other's transactions. Run it against your local backend while `aws amplifygen3 local run` is running:

```bash
AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
CHECK_PASSWORD="$(openssl rand -base64 18)" npm run check:access
```

It prints the commands to delete the two test users when it's done.

## Project files

```text
amplify.jsonc                  Amplify settings: app name, environments, build, backend sign-in
migrations/                    The database schema and its access rules, applied in order
next.config.ts                 Passes the backend URL and key to the browser
scripts/check-access.mjs       Tests that users can't see each other's data
src/app/page.tsx               Landing page
src/app/(auth)/                Sign-in and sign-up pages
src/app/(app)/overview/        Totals, month strip, and charts
src/app/(app)/transactions/    The ledger: search, filter, add, edit, delete
src/app/deployment/page.tsx    "How this app runs" (server-rendered)
src/lib/backend.ts             The one Amplify client the browser uses
src/lib/transactions.ts        Reads and writes rows through the Data API
src/app/globals.css            Design tokens (colors, type, spacing) at the top
```

## Free plan notes

- On the free plan, Amplify pauses a backend that nobody has used for 7 days. The site still loads, but sign-in and data stop working until you run `aws amplifygen3 backend resume`.
- To remove everything this app created in your account, including every environment's database and users, run `aws amplifygen3 app delete`. It asks before deleting, and the data can't be recovered.

## Use it with a coding agent

Open this folder in your coding agent and paste the prompt in [PROMPT.md](PROMPT.md). It asks the agent to check your setup, deploy to `preview`, and walk you through what each part of the app does.

## Notes

Tally is a demo app for learning. Don't enter real bank or card numbers.
