"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";

const MIN_SCORES = [
  { value: "", label: "Any fit" },
  { value: "35", label: "Partial fit and up" },
  { value: "55", label: "Good fit and up" },
  { value: "75", label: "Strong fit only" },
];

/** Work style, seniority and minimum fit, kept in the URL so links share a view. */
export function MatchFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
  }

  const selectClass =
    "h-9 cursor-pointer rounded-full border border-border bg-card px-3 text-sm outline-none transition-colors hover:border-border-strong focus-visible:border-primary";

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <label className="sr-only" htmlFor="filter-remote">Work style</label>
      <select
        id="filter-remote"
        className={selectClass}
        value={params.get("remote") ?? ""}
        onChange={(e) => set("remote", e.target.value)}
      >
        <option value="">Any work style</option>
        {Object.entries(REMOTE_LABELS).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-seniority">Seniority</label>
      <select
        id="filter-seniority"
        className={selectClass}
        value={params.get("seniority") ?? ""}
        onChange={(e) => set("seniority", e.target.value)}
      >
        <option value="">Any seniority</option>
        {Object.entries(SENIORITY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-min">Minimum fit</label>
      <select
        id="filter-min"
        className={selectClass}
        value={params.get("min") ?? ""}
        onChange={(e) => set("min", e.target.value)}
      >
        {MIN_SCORES.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>

      {params.size > 0 ? (
        <button
          type="button"
          onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}
          className="h-9 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Clear
        </button>
      ) : null}
    </div>
  );
}
