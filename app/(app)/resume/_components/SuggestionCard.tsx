"use client";

import { Check, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { acceptSuggestion, rejectSuggestion } from "../_actions";

const SECTION: Record<string, string> = {
  summary: "Summary",
  experience: "Experience",
  skills: "Skills",
  projects: "Projects",
  education: "Education",
};

export type Suggestion = {
  id: string;
  section: string;
  original?: string;
  suggested: string;
  reason: string;
  jobId?: string;
  jobTitle: string | null;
  company: string | null;
};

/** One pending change: original → suggested, why, and accept / reject. */
export function SuggestionCard({ suggestion: s }: { readonly suggestion: Suggestion }) {
  const [pending, start] = useTransition();
  const [choice, setChoice] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (which: "accept" | "reject") => {
    setChoice(which);
    setError(null);
    start(async () => {
      const result = await (which === "accept" ? acceptSuggestion(s.id) : rejectSuggestion(s.id));
      if (!result.ok) setError(result.message);
    });
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="accent">{SECTION[s.section] ?? s.section}</Badge>
        {s.jobId ? (
          <Link href={`/matches/${s.jobId}`} className="text-xs text-muted-foreground hover:text-foreground">
            For {s.jobTitle ?? "a job"}
            {s.company ? ` at ${s.company}` : ""}
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">For your base resume</span>
        )}
      </div>

      <div className="space-y-2 text-sm leading-6">
        {s.original ? (
          <p className="rounded-xl bg-destructive-soft px-3 py-2 text-muted-foreground line-through decoration-destructive/60">
            {s.original}
          </p>
        ) : null}
        <p className="rounded-xl bg-success-soft px-3 py-2">
          {s.original ? null : <span className="mr-1 font-medium text-success">Add:</span>}
          {s.suggested}
        </p>
      </div>

      <p className="text-sm text-muted-foreground">{s.reason}</p>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" disabled={pending} onClick={() => run("accept")}>
          {pending && choice === "accept" ? <Loader2 className="animate-spin" /> : <Check />}
          Accept
        </Button>
        <Button type="button" size="sm" variant="secondary" disabled={pending} onClick={() => run("reject")}>
          {pending && choice === "reject" ? <Loader2 className="animate-spin" /> : <X />}
          Reject
        </Button>
        {s.jobId ? (
          <span className="text-xs text-muted-foreground">Goes into this job&apos;s copy, not your base resume.</span>
        ) : null}
      </div>
    </Card>
  );
}
