import { Brand } from "@/components/brand";
import { PageTransition } from "@/components/page-transition";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <aside className="auth-side" aria-hidden="true">
        <div className="tally-field" />
        <Brand href="/" transitionTypes={["nav-back"]} />
        <div className="auth-side-copy">
          <h2>Every dollar gets a mark.</h2>
          <p>Log spending and income as it happens, then see it by category, month, or year.</p>
        </div>
      </aside>
      <main className="auth-main">
        <PageTransition>
          <div className="auth-card">{children}</div>
        </PageTransition>
      </main>
    </div>
  );
}
