"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { stageLargeFile } from "@/lib/upload-client";

const uploadFields = new Set([
  "coverUpload",
  "mediaUploads",
  "photoUpload",
  "galleryUpload",
  "mediaUpload",
  "posterUpload",
  "budgetFile",
  "expensesFile",
  "responsibilityFile",
]);

export function StagedUploadForms() {
  const pathname = usePathname();
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!pathname.startsWith("/admin")) return;
    const pending = new WeakSet<HTMLFormElement>();
    const resumed = new WeakSet<HTMLFormElement>();
    function onSubmit(event: SubmitEvent) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (resumed.has(form)) {
        resumed.delete(form);
        return;
      }
      const inputs = Array.from(form.elements).filter(
        (element): element is HTMLInputElement =>
          element instanceof HTMLInputElement &&
          element.type === "file" &&
          uploadFields.has(element.name) &&
          !!element.files?.length,
      );
      if (inputs.flatMap((input) => Array.from(input.files ?? [])).reduce((sum, file) => sum + file.size, 0) <= 2 * 1024 * 1024) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pending.has(form)) return;
      pending.add(form);
      const submitter = event.submitter;
      setIsError(false);
      setStatus("Uploading files securely. Please wait…");
      void (async () => {
        try {
          // Stage all files, then replace inputs only after every upload succeeds.
          const replacements = await Promise.all(
            inputs.map(async (input) => ({
              input,
              files: await Promise.all(Array.from(input.files ?? []).map((file) => stageLargeFile(file, true))),
            })),
          );
          for (const { input, files } of replacements) {
            const list = new DataTransfer();
            files.forEach((file) => list.items.add(file));
            input.files = list.files;
          }
          setStatus("");
          setIsError(false);
          resumed.add(form);
          if ((submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement) && submitter.form === form) {
            form.requestSubmit(submitter);
          } else {
            form.requestSubmit();
          }
        } catch (error) {
          setIsError(true);
          setStatus(error instanceof Error ? error.message : "Upload failed. Please try again.");
        } finally {
          pending.delete(form);
        }
      })();
    }
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, [pathname]);

  if (!pathname.startsWith("/admin") || !status) return null;
  return (
    <div
      role={isError ? "alert" : "status"}
      className="local-preview-banner"
      style={{
        position: "fixed",
        bottom: 20,
        right: 20,
        zIndex: 90,
        maxWidth: 420,
        borderRadius: 10,
        padding: "12px 16px",
        boxShadow: "0 12px 30px rgba(0,0,0,0.22)",
        background: isError ? "#991b1b" : "var(--ces-blue-dark)",
        display: "flex",
        alignItems: "center",
        gap: 12,
        textAlign: "left",
      }}
    >
      <span>{status}</span>
      {isError && (
        <button
          type="button"
          onClick={() => { setStatus(""); setIsError(false); }}
          aria-label="Dismiss upload error"
          style={{
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.45)",
            color: "#fff",
            borderRadius: 6,
            padding: "2px 8px",
            cursor: "pointer",
            fontSize: 12,
          }}
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
