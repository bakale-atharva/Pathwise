"use client";

import { CircleOff, Loader2, RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setJobStatus } from "../_actions";

/**
 * Closes an open listing (it leaves the candidate feed and matches) or reopens
 * a closed one. Render it only for organization admins and for whoever posted
 * the listing; the server action and Convex check the same rule.
 */
export function StatusToggle({ jobId, status }: { readonly jobId: string; readonly status: "open" | "closed" }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message?: string } | null>(null);
  const next = status === "open" ? "closed" : "open";

  const change = () => {
    if (next === "closed" && !window.confirm("Close this listing? Candidates won't see it until you reopen it.")) return;
    startTransition(async () => setResult(await setJobStatus(jobId, next)));
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <Button type="button" variant="secondary" size="sm" onClick={change} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : next === "closed" ? <CircleOff /> : <RotateCcw />}
        {next === "closed" ? "Close listing" : "Reopen listing"}
      </Button>
      {result?.message ? (
        <p
          role={result.ok ? "status" : "alert"}
          className={cn("text-xs", result.ok ? "text-success" : "text-destructive")}
        >
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
