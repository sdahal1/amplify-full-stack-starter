import Link from "next/link";

/** Four strokes and the crossing fifth: the way people have tallied by hand for centuries. */
export function TallyMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M5 4.5v15M9.5 4.5v15M14 4.5v15M18.5 4.5v15" />
        <path d="M2.5 16.5 21.5 7.5" />
      </g>
    </svg>
  );
}

export function Brand({ href = "/", transitionTypes }: { href?: string; transitionTypes?: string[] }) {
  return (
    <Link href={href} className="brand" transitionTypes={transitionTypes} aria-label="Tally home">
      <TallyMark />
      <span translate="no">Tally</span>
    </Link>
  );
}
