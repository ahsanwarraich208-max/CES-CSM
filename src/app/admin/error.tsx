"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin workspace error:", error);
  }, [error]);

  return (
    <section className="admin-page">
      <div className="container" style={{ maxWidth: 680 }}>
        <div className="form-card">
          <span className="eyebrow">Society CMS</span>
          <h2>Could not save or load this section</h2>
          <p style={{ color: "var(--muted)", marginBottom: 16 }}>
            {error.message && !error.message.includes("Server Components render")
              ? error.message
              : "Check your inputs and file size limits, then try again. If you were uploading a file, please select the file again before resubmitting."}
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button type="button" className="button button-primary" onClick={() => reset()}>
              Try again
            </button>
            <Link href="/admin" className="button button-outline-dark">
              Back to Workspace
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
