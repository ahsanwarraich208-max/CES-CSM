"use client";

import { useState } from "react";

type SearchableSelectProps = {
  id: string;
  name: string;
  options: Array<{ value: string; label: string }>;
  placeholder: string;
  required?: boolean;
  defaultValue?: string;
};

export function SearchableSelect({ id, name, options, placeholder, required = false, defaultValue = "" }: SearchableSelectProps) {
  const [query, setQuery] = useState(() => options.find((option) => option.value === defaultValue)?.label ?? "");
  const selected = options.find((option) => option.label.toLowerCase() === query.trim().toLowerCase());

  return <>
    <input
      id={id}
      type="search"
      list={`${id}-options`}
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      placeholder={placeholder}
      autoComplete="off"
      required={required}
    />
    <datalist id={`${id}-options`}>
      {options.map((option) => <option value={option.label} key={option.value} />)}
    </datalist>
    <input type="hidden" name={name} value={selected?.value ?? ""} />
  </>;
}
