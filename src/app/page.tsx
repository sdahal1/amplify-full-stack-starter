import Link from "next/link";
import { Brand } from "@/components/brand";
import { ChartDonutIcon, LockKeyIcon, ReceiptIcon } from "@/components/icons";
import { LandingActions } from "@/components/landing-actions";
import { PageTransition } from "@/components/page-transition";

// This page has no data of its own, so Next.js builds it once into a static file.
// On Amplify it's served straight from the CDN.

const PREVIEW_MONTHS = [62, 58, 81, 64, 60, 57, 88, 61, 66, 59, 74, 0];
const PREVIEW_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PREVIEW_CATEGORIES = [
  { label: "Housing", cents: 146_899, color: "var(--cat-housing)" },
  { label: "Groceries", cents: 41_280, color: "var(--cat-groceries)" },
  { label: "Dining out", cents: 23_615, color: "var(--cat-dining)" },
  { label: "Utilities", cents: 18_202, color: "var(--cat-utilities)" },
  { label: "Transport", cents: 11_840, color: "var(--cat-transport)" },
];
const PREVIEW_TOTAL = PREVIEW_CATEGORIES.reduce((sum, c) => sum + c.cents, 0);
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function ProductPreview() {
  return (
    <figure className="preview" aria-label="Preview of the Tally overview: $2,418.36 spent in November">
      <div className="preview-top">
        <div>
          <div className="preview-label">Spent in November</div>
          <div className="preview-amount">
            $2,418<span className="cents">.36</span>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="preview-label">Left over</div>
          <div className="num" style={{ fontWeight: 700, fontSize: "1.25rem", color: "var(--income)" }}>
            +$1,861.64
          </div>
        </div>
      </div>
      <div className="preview-months" aria-hidden="true">
        {PREVIEW_MONTHS.map((h, i) => (
          <span key={PREVIEW_LABELS[i]} className={i === 10 ? "on" : ""} style={{ height: h ? `${h}%` : 3 }} />
        ))}
      </div>
      <div className="preview-month-labels" aria-hidden="true">
        {PREVIEW_LABELS.map((m, i) => (
          <span key={m} className={i === 10 ? "on" : ""}>
            {m}
          </span>
        ))}
      </div>
      <div className="preview-stack" aria-hidden="true">
        {PREVIEW_CATEGORIES.map((c) => (
          <span key={c.label} style={{ flex: c.cents, background: c.color }} />
        ))}
      </div>
      <ul className="preview-cats">
        {PREVIEW_CATEGORIES.map((c) => (
          <li key={c.label}>
            <span className="swatch" style={{ background: c.color }} />
            <span>{c.label}</span>
            <span className="num">{Math.round((c.cents / PREVIEW_TOTAL) * 100)}%</span>
          </li>
        ))}
        <li>
          <span className="swatch" style={{ background: "transparent" }} />
          <span>Total</span>
          <span className="num" style={{ fontWeight: 700 }}>
            {usd.format(PREVIEW_TOTAL / 100)}
          </span>
        </li>
      </ul>
    </figure>
  );
}

export default function HomePage() {
  return (
    <PageTransition>
      <div>
        <header className="site-header">
          <Brand />
          <nav aria-label="Account">
            <LandingActions />
          </nav>
        </header>

        <main>
          <section className="hero">
            <div>
              <h1>Know where every dollar went.</h1>
              <p className="hero-lede">
                Log what you spend and earn as it happens. Tally sorts it by category and shows it by month or year,
                so you can spot the rent creep and the takeout habit before they add up.
              </p>
              <div className="hero-actions">
                <LandingActions size="lg" />
              </div>
            </div>
            <ProductPreview />
          </section>

          <section className="features" aria-label="What Tally does">
            <div className="feature">
              <ReceiptIcon size={28} weight="duotone" aria-hidden="true" />
              <h2>Log it in seconds</h2>
              <p>Amount, category, date, and an optional note. Edit or delete anything later.</p>
            </div>
            <div className="feature">
              <ChartDonutIcon size={28} weight="duotone" aria-hidden="true" />
              <h2>See it by month or year</h2>
              <p>Pick any date range. Charts show where the money went and how each month compares.</p>
            </div>
            <div className="feature">
              <LockKeyIcon size={28} weight="duotone" aria-hidden="true" />
              <h2>Only you see your data</h2>
              <p>Each account can read only its own transactions. The database enforces that rule, not just the app.</p>
            </div>
          </section>
        </main>

        <footer className="site-footer">
          <span>Tally is a demo app for learning. Don&apos;t enter real bank or card numbers.</span>
          <Link href="/deployment">How this app runs</Link>
        </footer>
      </div>
    </PageTransition>
  );
}
