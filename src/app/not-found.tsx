import Link from "next/link";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return (
    <main className="center-state">
      <div style={{ display: "grid", justifyItems: "center", gap: 16 }}>
        <Brand />
        <h1 className="page-title">This page doesn&apos;t exist</h1>
        <p>Check the address, or head back to your overview.</p>
        <Link href="/overview" className="btn btn-primary">
          Go to your overview
        </Link>
      </div>
    </main>
  );
}
