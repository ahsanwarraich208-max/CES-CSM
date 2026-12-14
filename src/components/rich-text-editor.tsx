"use client";

import { useRef, useState } from "react";
import { RichTextContent } from "@/lib/rich-text";

type RichTextEditorProps = {
  id: string;
  name: string;
  initialValue?: string;
};

export function RichTextEditor({ id, name, initialValue = "" }: RichTextEditorProps) {
  const [value, setValue] = useState(initialValue);
  const [preview, setPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  function wrapSelection(prefix: string, suffix: string, placeholder: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    setValue(`${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  }

  function prefixLines(prefix: string, placeholder: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const formatted = selected.split(/\r?\n/).map((line) => `${prefix}${line}`).join("\n");
    setValue(`${value.slice(0, start)}${formatted}${value.slice(end)}`);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start, start + formatted.length);
    });
  }

  return <div className="rich-text-editor">
    <input type="hidden" name={name} value={value} />
    <div className="rich-text-toolbar" role="toolbar" aria-label="Description formatting">
      <button type="button" onClick={() => wrapSelection("**", "**", "bold text")} aria-label="Bold">Bold</button>
      <button type="button" onClick={() => wrapSelection("*", "*", "italic text")} aria-label="Italic">Italic</button>
      <button type="button" onClick={() => prefixLines("## ", "Heading")} aria-label="Add heading">Heading</button>
      <button type="button" onClick={() => prefixLines("- ", "List item")} aria-label="Add bullet list">Bullets</button>
      <button type="button" onClick={() => wrapSelection("[", "](https://example.com)", "link text")} aria-label="Add link">Link</button>
      <button type="button" aria-pressed={preview} onClick={() => setPreview((current) => !current)}>{preview ? "Edit" : "Preview"}</button>
    </div>
    {preview
      ? <RichTextContent className="rich-text-preview" content={value || "Your formatted description will appear here."} />
      : <textarea
        ref={textareaRef}
        id={id}
        aria-label="Full description"
        aria-required="true"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Write the event details. Use the toolbar to add headings, emphasis, links, or lists."
        rows={8}
      />}
    <p className="form-note">Format with the toolbar, then preview before publishing. Headings, bold, italic, links, and lists are supported.</p>
  </div>;
}
