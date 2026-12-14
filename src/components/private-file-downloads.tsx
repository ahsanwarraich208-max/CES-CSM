"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const chunkSize = 2 * 1024 * 1024;

/** Download protected files in small requests; every request is authorized by the server. */
export function PrivateFileDownloads() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname.startsWith("/admin")) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link = event.target.closest("a");
      if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin || !/^\/api\/admin\/(files|operations-file|calendar-reference|meeting-file)\//.test(link.pathname)) return;
      event.preventDefault();
      const isPdfLink = /\.pdf$/i.test((link.textContent ?? "").trim());
      const preview = link.target === "_blank" && isPdfLink ? window.open("", "_blank") : null;
      if (preview) preview.document.title = "Loading document…";
      void (async () => {
        try {
          const chunks: Blob[] = [];
          let offset = 0, total = 0, mime = "application/octet-stream", filename = "document";
          do {
            const response = await fetch(link.href, { headers: { Range: `bytes=${offset}-${offset + chunkSize - 1}` }, cache: "no-store" });
            const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get("content-range") ?? "");
            if (response.status !== 206 || !range || Number(range[1]) !== offset) throw new Error("Unable to retrieve the file. Check your access and try again.");
            total = Number(range[3]);
            if (!Number.isSafeInteger(total) || total <= 0 || total > 16 * 1024 * 1024) throw new Error("The file has an invalid size.");
            const part = await response.blob();
            if (part.size !== Number(range[2]) - offset + 1) throw new Error("The file download was incomplete. Please try again.");
            chunks.push(part);
            offset += part.size;
            mime = response.headers.get("content-type") || mime;
            const encodedName = /filename\*=UTF-8''([^;]+)/i.exec(response.headers.get("content-disposition") ?? "")?.[1];
            if (encodedName) filename = decodeURIComponent(encodedName);
          } while (offset < total);
          const url = URL.createObjectURL(new Blob(chunks, { type: mime }));
          if (preview) preview.location.href = url;
          else { const download = document.createElement("a"); download.href = url; download.download = filename; document.body.append(download); download.click(); download.remove(); }
          window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
        } catch (error) {
          preview?.close();
          window.alert(error instanceof Error ? error.message : "The file could not be downloaded.");
        }
      })();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [pathname]);
  return null;
}
