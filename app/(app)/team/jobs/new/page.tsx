import { fetchQuery } from "convex/nextjs";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { employerPageAccess } from "@/lib/employer";
import { EmployerGate } from "../_components/EmployerGate";
import { JobForm } from "../_components/JobForm";

export const metadata = { title: "Post a listing — Pathwise" };

/** A new listing. The organization's first one also sets up its company profile. */
export default async function NewTeamJobPage() {
  const access = await employerPageAccess();
  if (!access.ok) return <EmployerGate reason={access.reason} />;

  const company = await fetchQuery(api.employerJobs.companyMine, access.caller, { token: access.token });

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link href="/team/jobs">
          <ArrowLeft aria-hidden /> Job listings
        </Link>
      </Button>
      <PageHeader
        className="mt-6"
        eyebrow={company?.name ?? "Hiring"}
        title="Post a listing"
        description="It goes live on the job feed as soon as you post it, and candidates who fit see it in their matches."
      />
      <JobForm askForCompany={!company} />
    </main>
  );
}
