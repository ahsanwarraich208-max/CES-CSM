"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function AdminRefresh() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const dirty = useRef(false);
  useEffect(() => {
    dirty.current = false;
    const onEdit = (event: Event) => { if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable='true']")) dirty.current = true; };
    const refresh = () => { if (!dirty.current && document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("input", onEdit);
    document.addEventListener("change", onEdit);
    document.addEventListener("visibilitychange", refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => { document.removeEventListener("input", onEdit); document.removeEventListener("change", onEdit); document.removeEventListener("visibilitychange", refresh); window.clearInterval(timer); };
  }, [pathname, search, router]);
  return <button className="admin-refresh-button" type="button" onClick={() => { if (dirty.current && !window.confirm("Refresh saved data? Unsaved changes on this page will be lost.")) return; window.location.reload(); }}>Refresh saved data</button>;
}
