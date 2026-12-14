"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled page error:", error);
  }, [error]);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 640, textAlign: "center" }}>
        <span className="eyebrow">Something went wrong</span>
        <h1 style={{ font: "400 clamp(28px, 4vw, 40px)/1.15 Georgia, serif", margin: "12px 0" }}>
          We couldn&apos;t complete that request.
        </h1>
        <p style={{ color: "var(--muted)", marginBottom: 24 }}>
          Please try again or return to the homepage. If the problem persists, contact the CES team.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="button button-primary" onClick={() => reset()}>
            Try again
          </button>
          <Link href="/" className="button button-outline-dark">
            Return home
          </Link>
        </div>
      </div>
    </section>
  );
}
