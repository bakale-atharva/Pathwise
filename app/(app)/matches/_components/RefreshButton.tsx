"use client";

import { RefreshCw } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { refreshMatches, type RefreshState } from "../_actions";

export function RefreshButton() {
  const [state, action, pending] = useActionState<RefreshState>(refreshMatches, { status: "idle" });
  return (
    <form action={action} className="flex flex-col items-end gap-1.5">
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        <RefreshCw className={pending ? "animate-spin" : undefined} aria-hidden />
        {pending ? "Scoring…" : "Refresh matches"}
      </Button>
      <p
        role="status"
        className={cn(
          "max-w-xs text-right text-xs",
          state.status === "error" || state.status === "limited"
            ? "text-destructive"
            : "text-muted-foreground",
        )}
      >
        {pending ? "Scoring every open role against your profile." : state.message}
      </p>
    </form>
  );
}
