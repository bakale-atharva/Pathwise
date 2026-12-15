"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteVersion } from "../_actions";

/** Deletes a tailored copy after a confirm; the base resume is untouched. */
export function DeleteVersionButton({
  resumeId,
  label,
  redirectTo,
}: {
  readonly resumeId: string;
  readonly label: string;
  readonly redirectTo?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={`Delete the version for ${label}`}
      onClick={() => {
        if (!window.confirm(`Delete the resume tailored for ${label}? Your base resume stays as it is.`)) return;
        start(async () => {
          const result = await deleteVersion(resumeId);
          if (!result.ok) window.alert(result.message);
          else if (redirectTo) router.push(redirectTo);
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
      Delete
    </Button>
  );
}
