import { fetchQuery } from "convex/nextjs";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { VoiceSettings } from "./_components/VoiceSettings";

export const metadata = { title: "Cover letters — Pathwise" };

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });

/** Saved cover letters by job, and the voice new ones are written in. */
export default async function LettersPage() {
  await requirePro("cover_letters", "/letters");
  const { hasProfile, voice, letters } = await fetchQuery(api.coverLetters.mine, {}, await convexAuth());

  if (!hasProfile) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-12">
        <PageHeader eyebrow="Cover letters" title="Your cover letters" />
        <EmptyState
          title="Finish your career profile first."
          body="Letters are written from your profile and resume. Set yours up, then come back."
          action={
            <Button asChild>
              <Link href="/onboarding">Set up profile</Link>
            </Button>
          }
        />
      </main>
    );
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0">
        <PageHeader
          eyebrow="Cover letters"
          title="Your cover letters"
          description="One letter per job, written from your resume in your voice. Open one to edit it, copy it or download it."
        />

        {letters.length > 0 ? (
          <ul className="mt-10 space-y-3">
            {letters.map((l) => (
              <li key={l._id}>
                <Link href={`/letters/${l._id}`} className="group block">
                  <Card className="transition-colors group-hover:border-border-strong">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 text-sm font-semibold tracking-tight group-hover:text-primary">
                        {l.jobTitle ?? "A job"}
                        {l.company ? <span className="font-normal text-muted-foreground"> · {l.company}</span> : null}
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge variant={l.status === "final" ? "success" : "secondary"}>
                          {l.status === "final" ? "Final" : "Draft"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{dateFormat.format(l.updatedAt)}</span>
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{l.preview}</p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="No cover letters yet."
            body="Open a role from your matches and choose Draft cover letter. It's written from your resume, and you can edit it before you send it."
            action={
              <Button asChild>
                <Link href="/matches">
                  Browse your matches <ArrowUpRight />
                </Link>
              </Button>
            }
          />
        )}
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start lg:pt-2">
        <VoiceSettings voice={voice} />
      </aside>
    </main>
  );
}
