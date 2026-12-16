import { fetchQuery } from "convex/nextjs";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { TONES, type Tone } from "@/lib/letters";
import { LetterEditor } from "../_components/LetterEditor";

export const metadata = { title: "Cover letter — Pathwise" };

/** Edit, copy and download one cover letter. */
export default async function LetterPage({ params }: PageProps<"/letters/[letterId]">) {
  const { letterId } = await params;
  await requirePro("cover_letters", `/letters/${encodeURIComponent(letterId)}`);

  // A malformed id fails Convex's argument validation; treat it as not found.
  const data = await fetchQuery(
    api.coverLetters.one,
    { coverLetterId: letterId as Id<"coverLetters"> },
    await convexAuth(),
  ).catch(() => null);
  if (!data) notFound();
  const { letter, jobTitle, company } = data;
  const tone = letter.tone && letter.tone in TONES ? TONES[letter.tone as Tone].label : letter.tone;

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/letters">
          <ArrowLeft aria-hidden /> All letters
        </Link>
      </Button>

      <PageHeader
        className="mt-6"
        eyebrow={company ?? "Cover letter"}
        title={jobTitle ?? "Cover letter"}
        description={
          <>
            {tone ? `Written in a ${tone.toLowerCase()} tone. ` : ""}
            Check every claim before you send it.{" "}
            <Link href={`/matches/${letter.jobId}`} className="font-medium text-primary underline-offset-4 hover:underline">
              View the job
            </Link>
          </>
        }
      />

      <LetterEditor
        letterId={letter._id}
        jobId={letter.jobId}
        initialContent={letter.content}
        initialStatus={letter.status}
      />
    </main>
  );
}
