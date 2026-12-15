"use client";

import { FileSignature, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Opens the job's letter, or drafts one with the free models and opens it. */
export function DraftLetterButton({ jobId, letterId }: { readonly jobId: string; readonly letterId: string | null }) {
  const router = useRouter();
  const [drafting, setDrafting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (letterId) {
    return (
      <Button asChild variant="secondary">
        <Link href={`/letters/${letterId}`}>
          <FileSignature /> Open cover letter
        </Link>
      </Button>
    );
  }

  async function draft() {
    setDrafting(true);
    setError(null);
    try {
      const res = await fetch("/api/letters/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = (await res.json().catch(() => ({}))) as { coverLetterId?: string; error?: string };
      if (!res.ok || !data.coverLetterId) throw new Error(data.error ?? "We couldn't write a draft.");
      router.push(`/letters/${data.coverLetterId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "We couldn't write a draft.");
      setDrafting(false);
    }
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <Button type="button" variant="secondary" onClick={draft} disabled={drafting}>
        {drafting ? <Loader2 className="animate-spin" /> : <FileSignature />}
        {drafting ? "Writing your letter…" : "Draft cover letter"}
      </Button>
      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  );
}
