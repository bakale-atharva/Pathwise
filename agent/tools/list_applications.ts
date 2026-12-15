import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { applicationStatus } from "../lib/schemas";

export default defineTool({
  description: "List the candidate's saved and in-progress job applications, optionally by status.",
  inputSchema: z.object({ status: applicationStatus.optional() }),
  execute: ({ status }, ctx) =>
    asCaller(ctx, async (caller) => {
      const apps = await callAgentApi(api.agentApi.listApplications, { ...caller, status });
      return apps.map((a) => ({
        applicationId: a._id,
        jobId: a.jobId,
        jobTitle: a.jobTitle,
        company: a.company,
        status: a.status,
        appliedAt: a.appliedAt ? new Date(a.appliedAt).toISOString().slice(0, 10) : null,
        notes: a.notes ?? null,
      }));
    }),
});
