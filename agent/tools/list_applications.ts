import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { applicationStatus } from "../lib/schemas";

const day = (ms: number | undefined) => (ms ? new Date(ms).toISOString().slice(0, 10) : null);

export default defineTool({
  description:
    "List the candidate's tracked job applications (saved, applied, interviewing, offer, rejected, withdrawn), optionally by status, with the day they applied and the next step. Use it to find the jobId of an application the user mentions by company or title. Also returns today's date.",
  inputSchema: z.object({ status: applicationStatus.optional() }),
  execute: ({ status }, ctx) =>
    asCaller(ctx, async (caller) => {
      const apps = await callAgentApi(api.agentApi.listApplications, { ...caller, status });
      return {
        // Today (UTC), so "tomorrow" or "last Monday" can be turned into a day.
        today: day(Date.now()),
        applications: apps.map((a) => ({
          applicationId: a._id,
          jobId: a.jobId,
          jobTitle: a.jobTitle,
          company: a.company,
          status: a.status,
          appliedOn: day(a.appliedAt),
          nextStep: a.nextStep ?? null,
          nextStepOn: day(a.nextStepAt),
          lastFollowedUpOn: day(a.followedUpAt),
          notes: a.notes ?? null,
        })),
      };
    }),
});
