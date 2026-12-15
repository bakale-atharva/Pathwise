"use client";

import { RefreshCw } from "lucide-react";
import { useActionState } from "react";
import { refreshMatches, type RefreshState } from "../_actions";

export function RefreshButton() {
  const [state, action, pending] = useActionState<RefreshState>(refreshMatches, { status: "idle" });
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium transition-colors hover:border-ink/30 disabled:opacity-60"
      >
        <RefreshCw className={pending ? "size-4 animate-spin" : "size-4"} aria-hidden />
        {pending ? "Scoring…" : "Refresh matches"}
      </button>
      <p
        role="status"
        className={
          state.status === "error" || state.status === "limited"
            ? "max-w-xs text-right text-xs text-trail"
            : "max-w-xs text-right text-xs text-muted"
        }
      >
        {pending ? "Scoring every open role against your profile." : state.message}
      </p>
    </form>
  );
}
