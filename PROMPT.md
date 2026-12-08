# Prompt for your coding agent

Open this project folder in your coding agent (Kiro, Claude Code, Codex, Cursor, or another agent that can run terminal commands), then paste the prompt below.

It works best with Agent Toolkit for AWS set up, so the agent has the AWS MCP server and the `aws-amplify` skill.

```text
This folder is Tally, a Next.js finance tracker with an AWS Amplify backend
(PostgreSQL, sign-in, and a Data API). Help me deploy it to AWS Amplify.

1. Check my setup: Node.js 22.12 or later, and an AWS CLI new enough to have
   `aws amplifygen3` (run `aws amplifygen3 app list`). If my AWS credentials are
   missing or expired, tell me to run `aws login` and wait for me.
2. Run `npm install`, then `npm run build` to catch errors before deploying.
3. Deploy to the preview environment with `aws amplifygen3 deploy`. Tell me
   what the first deploy creates (the app, the backend database, the
   migrations it applies) and give me the Visit URL it prints.
4. Explain, in plain words, which parts of this app run on the CDN, which run
   on server compute, and which run in the backend. Point me to the files for
   each: amplify.jsonc, migrations/, next.config.ts, src/lib/backend.ts.
5. Explain how the row-level security policies in migrations/ keep each user's
   transactions private.

Don't deploy to production, delete anything, or change amplify.jsonc unless I
say yes first.
```

## Run it on your computer instead

If you have Docker Desktop or Finch, you can ask the agent to run the backend locally first:

```text
Start this app on my computer with `aws amplifygen3 local run` (I use Finch, so set
AWS_AMPLIFY_CONTAINER_RUNTIME=finch). Tell me the local app URL and the local
console URL when it's ready.
```

Leave out the Finch part if you use Docker Desktop.
