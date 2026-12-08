import type { Metadata } from "next";
import { connection } from "next/server";
import { Brand } from "@/components/brand";

export const metadata: Metadata = { title: "How this app runs" };

// Unlike every other page, this one renders on the server for each request.
// Locally that's the Next.js dev server. On Amplify it's server compute in your Region.
export default async function DeploymentPage() {
  await connection(); // opt out of the static build: render on every request

  const backendUrl = process.env.AMPLIFY_BACKEND_URL || "";
  const backendHost = backendUrl ? new URL(backendUrl).host : null;
  const local = !backendUrl || /localhost|127\.0\.0\.1/.test(backendUrl);
  const region = process.env.AWS_REGION;
  const renderedAt = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";

  return (
    <div className="deploy">
      <Brand />
      <h1>How this app runs</h1>
      <p className="deploy-lede">
        Tally is one Next.js app with an AWS Amplify backend. The same code runs on your computer and on Amplify. What
        changes is where each part lives. This page is rendered fresh on every request, so reload it and the time
        changes.
      </p>

      <dl className="deploy-facts">
        <div>
          <dt>Running</dt>
          <dd>{local ? "On your computer" : "On AWS Amplify"}</dd>
        </div>
        <div>
          <dt>Rendered at</dt>
          <dd className="num">{renderedAt}</dd>
        </div>
        <div>
          <dt>Server Region</dt>
          <dd>{local ? "None (local dev server)" : (region ?? "Not reported")}</dd>
        </div>
        <div>
          <dt>Node.js</dt>
          <dd className="num">{process.version}</dd>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <dt>Backend endpoint</dt>
          <dd>{backendHost ?? "Not connected. Run aws amplifygen3 local run or deploy the app."}</dd>
        </div>
      </dl>

      <h2>Where each part runs</h2>
      <table className="where-table">
        <thead>
          <tr>
            <th scope="col">Part</th>
            <th scope="col">On your computer</th>
            <th scope="col">On Amplify</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Home, sign-in, Overview, and Transactions pages</td>
            <td>The Next.js dev server builds them as you open them</td>
            <td>
              Built once during the deploy, then served from a global CDN <span className="tag">static</span>
            </td>
          </tr>
          <tr>
            <td>This page</td>
            <td>The Next.js dev server renders it</td>
            <td>
              Server compute in your app&apos;s Region renders it on each request <span className="tag">server</span>
            </td>
          </tr>
          <tr>
            <td>Charts and totals</td>
            <td colSpan={2}>Your browser reads your transactions from the Data API and adds them up</td>
          </tr>
          <tr>
            <td>Sign-in</td>
            <td>The local backend, in a Docker container</td>
            <td>The backend&apos;s managed sign-in (Better Auth)</td>
          </tr>
          <tr>
            <td>Database</td>
            <td>PostgreSQL 17 in the same container</td>
            <td>Amazon Aurora PostgreSQL, with storage copied across multiple Availability Zones</td>
          </tr>
          <tr>
            <td>Tables and access rules</td>
            <td>
              <code>migrations/</code>, applied by <code>aws amplifygen3 local run</code>
            </td>
            <td>
              The same <code>migrations/</code>, applied by each <code>aws amplifygen3 deploy</code>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
