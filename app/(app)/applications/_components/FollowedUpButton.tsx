"use client";

import { Check, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { markFollowedUp } from "../_actions";

/** Marks a follow-up as sent today, which rests the reminder for a week. */
export function FollowedUpButton({ applicationId }: { readonly applicationId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-1.5">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await markFollowedUp(applicationId);
            setError(result.ok ? null : result.message);
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Check />}
        I followed up
      </Button>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
