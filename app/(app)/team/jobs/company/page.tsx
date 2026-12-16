import { fetchQuery } from "convex/nextjs";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { employerPageAccess } from "@/lib/employer";
import { CompanyForm } from "../_components/CompanyForm";
import { EmployerGate } from "../_components/EmployerGate";

export const metadata = { title: "Company profile — Pathwise" };

/** Edit the organization's company profile (any member of the organization). */
export default async function TeamCompanyPage() {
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
        title="Company profile"
        description={
          company
            ? "Who's hiring: the name, industry and details candidates see on your listings."
            : "Set up your company before posting, or let the first listing ask for it."
        }
      />
      <CompanyForm
        initial={
          company
            ? {
                name: company.name,
                industry: company.industry,
                size: company.size,
                website: company.website,
                about: company.about,
                headquarters: company.headquarters,
              }
            : null
        }
      />
    </main>
  );
}
