import { fetchQuery } from "convex/nextjs";
import { Building2, PenLine, Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/convex/_generated/api";
import { employerPageAccess } from "@/lib/employer";
import { EMPLOYMENT_LABELS, formatSalary, REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";
import { EmployerGate } from "./_components/EmployerGate";

export const metadata = { title: "Job listings — Pathwise" };

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

/** The organization's job listings, open and closed, newest first. */
export default async function TeamJobsPage() {
  const access = await employerPageAccess();
  if (!access.ok) return <EmployerGate reason={access.reason} />;

  const { company, jobs, more } = await fetchQuery(api.employerJobs.listMine, access.caller, { token: access.token });
  const openCount = jobs.filter((job) => job.status === "open").length;

  const postButton = (
    <Button asChild>
      <Link href="/team/jobs/new">
        <Plus /> Post a listing
      </Link>
    </Button>
  );

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <PageHeader
        eyebrow={company?.name ?? "Hiring"}
        title="Job listings"
        description={
          jobs.length > 0
            ? `${openCount} open, ${jobs.length - openCount} closed. Open listings show up on the job feed and in candidates' matches.`
            : "Post a role and it shows up on the job feed, and in the matches of candidates who fit."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href="/team/jobs/company">
                <Building2 /> Company profile
              </Link>
            </Button>
            {jobs.length > 0 ? postButton : null}
          </div>
        }
      />

      {jobs.length > 0 ? (
        <ul className="mt-10 space-y-3">
          {jobs.map((job) => {
            const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);
            return (
              <li key={job._id}>
                <Card className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold tracking-tight">{job.title}</p>
                      <Badge variant={job.status === "open" ? "success" : "secondary"}>
                        {job.status === "open" ? "Open" : "Closed"}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[
                        job.location,
                        REMOTE_LABELS[job.remoteType],
                        SENIORITY_LABELS[job.seniority],
                        EMPLOYMENT_LABELS[job.employmentType],
                        salary,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">Posted {dateFormat.format(job.postedAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    {job.status === "open" ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/jobs/${job._id}`}>View</Link>
                      </Button>
                    ) : null}
                    <Button asChild variant="secondary" size="sm">
                      <Link href={`/team/jobs/${job._id}/edit`}>
                        <PenLine /> Edit
                      </Link>
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState
          title="No listings yet."
          body={
            company
              ? "Post your first role. It goes live on the job feed right away."
              : "Post your first role. We'll ask for a few details about your company along the way."
          }
          action={postButton}
        />
      )}

      {more ? (
        <p className="mt-6 text-center text-xs text-muted-foreground">Showing your 200 newest listings.</p>
      ) : null}
    </main>
  );
}
