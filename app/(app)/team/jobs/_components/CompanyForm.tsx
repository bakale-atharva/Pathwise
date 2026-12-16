"use client";

import { Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { updateCompany, type ActionResult } from "../_actions";
import { CompanyFields, type CompanyFormValues } from "./JobForm";

/** Edits the organization's company profile, shown on every listing it posts. */
export function CompanyForm({ initial }: { readonly initial: CompanyFormValues | null }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(updateCompany, null);

  // Submitted by hand so the fields keep their values when the server sends back an error.
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={submit} className="mt-8 space-y-6">
      <CompanyFields
        initial={initial}
        description="Candidates see this on every listing your organization posts. Changes show up right away."
      >
        {state && !state.ok ? (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : null}
        {state?.ok && state.message ? (
          <p role="status" className="inline-flex items-center gap-1.5 text-sm text-success">
            <Check className="size-4" /> {state.message}
          </p>
        ) : null}
      </CompanyFields>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Check />}
          Save company
        </Button>
        <Button asChild variant="secondary">
          <Link href="/team/jobs">Back to listings</Link>
        </Button>
      </div>
    </form>
  );
}
