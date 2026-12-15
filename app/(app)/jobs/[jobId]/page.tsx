import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { JobDetail } from "@/components/jobs/JobDetail";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { loadJobDetail } from "@/lib/jobs-feed";

export const metadata = { title: "Role — Pathwise" };

/** One role in full, for every signed-in user. Fit and agent actions are Pro. */
export default async function JobPage({ params }: PageProps<"/jobs/[jobId]">) {
  const { has } = await auth.protect();
  const isPro = has({ feature: AGENT_FEATURE });
  const { jobId } = await params;
  const data = await loadJobDetail(jobId, isPro);
  if (!data) notFound();
  return <JobDetail data={data} isPro={isPro} back={{ href: "/jobs", label: "All jobs" }} />;
}
