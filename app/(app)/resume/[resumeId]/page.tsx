import { fetchQuery } from "convex/nextjs";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { DeleteVersionButton } from "../_components/DeleteVersionButton";
import { ResumeView } from "../_components/ResumeView";

export const metadata = { title: "Tailored resume — Pathwise" };

/** One resume: usually a copy tailored to a job. */
export default async function ResumeVersionPage({ params }: PageProps<"/resume/[resumeId]">) {
  const { resumeId } = await params;
  await requirePro("resume_rewrites", `/resume/${encodeURIComponent(resumeId)}`);

  // A malformed id fails Convex's argument validation; treat it as not found.
  const data = await fetchQuery(api.resumes.one, { resumeId: resumeId as Id<"resumes"> }, await convexAuth()).catch(
    () => null,
  );
  if (!data) notFound();
  const { resume, jobTitle, company } = data;
  const label = [jobTitle ?? "A job", company].filter(Boolean).join(" at ");

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/resume">
          <ArrowLeft aria-hidden /> Your resume
        </Link>
      </Button>

      <PageHeader
        className="mt-6"
        eyebrow={resume.jobId ? "Tailored version" : "Base resume"}
        title={resume.jobId ? label : resume.title}
        description={
          resume.jobId
            ? "Your base resume with the changes you accepted for this job. Download it to attach to your application."
            : undefined
        }
        actions={
          <div className="flex gap-2">
            <Button asChild size="sm">
              <a href={`/resume/${resume._id}/pdf`} download>
                <Download /> Download PDF
              </a>
            </Button>
            {resume.jobId ? <DeleteVersionButton resumeId={resume._id} label={label} redirectTo="/resume" /> : null}
          </div>
        }
      />

      {resume.jobId ? (
        <p className="mt-4 text-sm">
          <Link href={`/matches/${resume.jobId}`} className="font-medium text-primary underline-offset-4 hover:underline">
            View the job
          </Link>
        </p>
      ) : null}

      <div className="mt-8">
        <ResumeView resume={resume} />
      </div>
    </main>
  );
}
