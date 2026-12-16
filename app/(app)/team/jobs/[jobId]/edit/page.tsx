import { fetchQuery } from "convex/nextjs";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { employerPageAccess } from "@/lib/employer";
import { EmployerGate } from "../../_components/EmployerGate";
import { JobForm } from "../../_components/JobForm";
import { StatusToggle } from "../../_components/StatusToggle";

export const metadata = { title: "Edit listing — Pathwise" };

/** Edit one of the organization's listings, and open or close it. */
export default async function EditTeamJobPage({ params }: PageProps<"/team/jobs/[jobId]/edit">) {
  const access = await employerPageAccess();
  if (!access.ok) return <EmployerGate reason={access.reason} />;
  const { jobId } = await params;

  // A malformed id fails Convex's argument validation; treat it as not found,
  // like a job that belongs to another organization.
  const data = await fetchQuery(
    api.employerJobs.getMine,
    { ...access.caller, jobId: jobId as Id<"jobs"> },
    { token: access.token },
  ).catch(() => null);
  if (!data) notFound();
  const { job, company, canChangeStatus } = data;

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/team/jobs">
          <ArrowLeft aria-hidden /> Job listings
        </Link>
      </Button>
      <PageHeader
        className="mt-6"
        eyebrow={company.name}
        title={job.title}
        description={
          job.status === "open"
            ? "Open: candidates see it on the job feed. Changes show up right away."
            : "Closed: candidates don't see it. Reopen it to put it back on the job feed."
        }
        actions={
          <div className="flex flex-col items-end gap-2">
            <Badge variant={job.status === "open" ? "success" : "secondary"}>
              {job.status === "open" ? "Open" : "Closed"}
            </Badge>
            {canChangeStatus ? (
              <StatusToggle jobId={job._id} status={job.status} />
            ) : (
              <p className="max-w-56 text-right text-xs text-muted-foreground">
                Only organization admins, or whoever posted it, can open or close this listing.
              </p>
            )}
          </div>
        }
      />
      <JobForm
        jobId={job._id}
        initial={{
          title: job.title,
          location: job.location,
          remoteType: job.remoteType,
          employmentType: job.employmentType,
          seniority: job.seniority,
          minYearsExperience: job.minYearsExperience,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          currency: job.currency,
          description: job.description,
          requirements: job.requirements,
          niceToHave: job.niceToHave,
          skills: job.skills,
          applyUrl: job.applyUrl,
        }}
      />
    </main>
  );
}
