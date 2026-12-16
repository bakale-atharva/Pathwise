import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { requirePro } from "@/lib/agent-access";
import { convexAuth } from "@/lib/convex-server";
import { emptyResume, toDraft } from "@/lib/resume-schema";
import { ResumeEditor } from "../_components/ResumeEditor";

export const metadata = { title: "Edit your resume — Pathwise" };

/** Create or edit the base resume: by hand, or by importing a PDF. */
export default async function EditResumePage() {
  await requirePro("resume_rewrites", "/resume/edit");
  const { hasProfile, base } = await fetchQuery(api.resumes.mine, {}, await convexAuth());

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <PageHeader
        eyebrow="Resume"
        title={base ? "Edit your resume" : "Add your resume"}
        description="This is your base resume. The agent suggests changes for each role you apply to, and accepted changes go into a copy for that job, so this one stays as you wrote it."
      />
      {hasProfile ? (
        <ResumeEditor initial={base ? toDraft(base) : emptyResume()} isNew={!base} />
      ) : (
        <EmptyState
          title="Finish your career profile first."
          body="Resumes belong to a candidate profile. Set yours up, then come back."
          action={
            <Button asChild>
              <Link href="/onboarding">Set up profile</Link>
            </Button>
          }
        />
      )}
    </main>
  );
}
