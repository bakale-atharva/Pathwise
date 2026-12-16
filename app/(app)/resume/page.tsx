import { fetchQuery } from "convex/nextjs";
import { Download, MessageSquare, PenLine, Upload } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { DeleteVersionButton } from "./_components/DeleteVersionButton";
import { ResumeView } from "./_components/ResumeView";
import { SuggestionCard } from "./_components/SuggestionCard";

export const metadata = { title: "Your resume — Pathwise" };

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });

/** The base resume, the agent's pending suggestions, and per-job versions. */
export default async function ResumePage() {
  await requirePro("resume_rewrites", "/resume");
  const { hasProfile, base, versions, pending } = await fetchQuery(api.resumes.mine, {}, await convexAuth());

  if (!hasProfile) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-12">
        <PageHeader eyebrow="Resume" title="Your resume" />
        <EmptyState
          title="Finish your career profile first."
          body="Resumes belong to a candidate profile. Set yours up, then come back."
          action={
            <Button asChild>
              <Link href="/onboarding">Set up profile</Link>
            </Button>
          }
        />
      </main>
    );
  }

  if (!base) {
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-12">
        <PageHeader
          eyebrow="Resume"
          title="Your resume"
          description="Add your resume once. The agent then suggests changes for each role you go after, and you choose what to keep."
        />
        <EmptyState
          title="You haven't added a resume yet."
          body="Upload a PDF and we'll fill in the form for you, or type it in yourself."
          action={
            <Button asChild>
              <Link href="/resume/edit">
                <Upload /> Add your resume
              </Link>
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
          eyebrow="Resume"
          title={base.title}
          description="Your base resume. Changes the agent suggests for a job go into a copy for that job."
          actions={
            <div className="flex gap-2">
              <Button asChild variant="secondary" size="sm">
                <a href={`/resume/${base._id}/pdf`} download>
                  <Download /> PDF
                </a>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link href="/resume/edit">
                  <PenLine /> Edit
                </Link>
              </Button>
            </div>
          }
        />

        <section className="mt-10 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold tracking-tight">
              Suggestions <span className="font-normal text-muted-foreground">({pending.length})</span>
            </h2>
          </div>
          {pending.length > 0 ? (
            pending.map((s) => (
              <SuggestionCard
                key={s._id}
                suggestion={{
                  id: s._id,
                  section: s.section,
                  original: s.original,
                  suggested: s.suggested,
                  reason: s.reason,
                  jobId: s.jobId,
                  jobTitle: s.jobTitle,
                  company: s.company,
                }}
              />
            ))
          ) : (
            <Card className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground">
                No suggestions waiting. Ask the agent to tailor your resume to a role.
              </p>
              <Button asChild size="sm" variant="secondary">
                <Link href={`/chat?ask=${encodeURIComponent("Tailor my resume to my best match.")}`}>
                  <MessageSquare /> Ask the agent
                </Link>
              </Button>
            </Card>
          )}
        </section>

        <section className="mt-10">
          <ResumeView resume={base} />
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start lg:pt-2">
        <Card>
          <h2 className="text-sm font-semibold tracking-tight">Tailored versions</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            A copy per job, made when you accept a change for that job.
          </p>
          {versions.length > 0 ? (
            <ul className="mt-4 divide-y divide-border">
              {versions.map((v) => {
                const label = [v.jobTitle ?? "A job", v.company].filter(Boolean).join(" at ");
                return (
                  <li key={v.resumeId} className="py-3 first:pt-0 last:pb-0">
                    <Link href={`/resume/${v.resumeId}`} className="block text-sm font-medium hover:text-primary">
                      {label}
                    </Link>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground">
                        {v.acceptedCount} {v.acceptedCount === 1 ? "change" : "changes"} · {dateFormat.format(v.updatedAt)}
                      </p>
                      <div className="flex">
                        <Button asChild variant="ghost" size="sm">
                          <a href={`/resume/${v.resumeId}/pdf`} download aria-label={`Download the PDF for ${label}`}>
                            <Download />
                          </a>
                        </Button>
                        <DeleteVersionButton resumeId={v.resumeId} label={label} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">None yet.</p>
          )}
        </Card>
      </aside>
    </main>
  );
}
