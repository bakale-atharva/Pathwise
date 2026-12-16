import { notFound } from "next/navigation";
import { JobDetail } from "@/components/jobs/JobDetail";
import { requirePro } from "@/lib/agent-access";
import { loadJobDetail } from "@/lib/jobs-feed";

export const metadata = { title: "Role — Pathwise" };

/** One role in full, next to how it scored against the candidate (Pro). Shares JobDetail with /jobs/[jobId]. */
export default async function JobDetailPage({ params }: PageProps<"/matches/[jobId]">) {
  const { jobId } = await params;
  await requirePro("ranked_matches", `/matches/${encodeURIComponent(jobId)}`);
  const data = await loadJobDetail(jobId, true);
  if (!data) notFound();
  return <JobDetail data={data} isPro back={{ href: "/matches", label: "All matches" }} />;
}
