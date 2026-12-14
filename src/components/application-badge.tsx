"use client";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function ApplicationBadge({ initialCount }: { initialCount: number }) {
  const [count, setCount] = useState(initialCount);
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    let active = true;
    const update = async () => { try { const response = await fetch("/api/admin/application-count", { cache: "no-store" }); if (response.ok) { const data = await response.json() as { count: number }; if (active) setCount(data.count); } } catch { /* Try again on the next poll. */ } };
    void update();
    const timer = window.setInterval(update, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [pathname, search, initialCount]);
  if (!count) return null;
  return <span className="application-badge" aria-label={`${count} new applications`}><span aria-hidden="true" />{count > 99 ? "99+" : count}</span>;
}
