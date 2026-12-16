"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { EMPLOYMENT_LABELS, REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";

const MIN_SALARIES = [
  { value: "", label: "Any salary" },
  { value: "50000", label: "50k and up" },
  { value: "75000", label: "75k and up" },
  { value: "100000", label: "100k and up" },
  { value: "150000", label: "150k and up" },
];

const selectClass =
  "h-9 cursor-pointer rounded-full border border-border bg-card px-3 text-sm outline-none transition-colors hover:border-border-strong focus-visible:border-primary";
const inputClass =
  "h-9 w-full rounded-full border border-border bg-card px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground hover:border-border-strong focus-visible:border-primary";

/**
 * Keyword search, location and the select filters, all kept in the URL
 * (`q`, `location`, `remote`, `seniority`, `type`, `salary`) so a view can be
 * shared. Text fields apply on submit; selects apply as they change.
 */
export function JobFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function go(next: URLSearchParams) {
    startTransition(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
  }

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    go(next);
  }

  function submit(form: FormData) {
    const next = new URLSearchParams(params);
    for (const key of ["q", "location"]) {
      const value = String(form.get(key) ?? "").trim();
      if (value) next.set(key, value);
      else next.delete(key);
    }
    go(next);
  }

  return (
    <div className="space-y-3" aria-busy={pending}>
      {/* Keyed on the URL so Clear (or back/forward) resets the text fields. */}
      <form
        key={params.toString()}
        action={submit}
        role="search"
        className="flex flex-col gap-2 sm:flex-row"
      >
        <label className="sr-only" htmlFor="jobs-q">Search jobs</label>
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            id="jobs-q"
            name="q"
            type="search"
            defaultValue={params.get("q") ?? ""}
            placeholder="Title, skill or keyword"
            maxLength={200}
            className={`${inputClass} pl-9`}
          />
        </div>
        <label className="sr-only" htmlFor="jobs-location">Location</label>
        <input
          id="jobs-location"
          name="location"
          defaultValue={params.get("location") ?? ""}
          placeholder="Location"
          maxLength={100}
          className={`${inputClass} sm:w-48`}
        />
        <Button type="submit" size="sm" className="h-9" disabled={pending}>
          Search
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="jobs-remote">Work style</label>
        <select
          id="jobs-remote"
          className={selectClass}
          value={params.get("remote") ?? ""}
          onChange={(e) => set("remote", e.target.value)}
        >
          <option value="">Any work style</option>
          {Object.entries(REMOTE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="jobs-seniority">Seniority</label>
        <select
          id="jobs-seniority"
          className={selectClass}
          value={params.get("seniority") ?? ""}
          onChange={(e) => set("seniority", e.target.value)}
        >
          <option value="">Any seniority</option>
          {Object.entries(SENIORITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="jobs-type">Employment type</label>
        <select
          id="jobs-type"
          className={selectClass}
          value={params.get("type") ?? ""}
          onChange={(e) => set("type", e.target.value)}
        >
          <option value="">Any type</option>
          {Object.entries(EMPLOYMENT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        <label className="sr-only" htmlFor="jobs-salary">Minimum salary</label>
        <select
          id="jobs-salary"
          className={selectClass}
          value={params.get("salary") ?? ""}
          onChange={(e) => set("salary", e.target.value)}
          title="In the currency each job is listed in"
        >
          {MIN_SALARIES.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>

        {params.size > 0 ? (
          <button
            type="button"
            onClick={() => go(new URLSearchParams())}
            className="h-9 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            Clear
          </button>
        ) : null}
      </div>
    </div>
  );
}
