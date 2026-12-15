import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { callAgentApi, safely } from "../lib/pathwise";
import { remoteType, seniority } from "../lib/schemas";

export default defineTool({
  description:
    "Keyword search over open jobs' titles, skills, requirements and descriptions (for example \"react\", \"payments\", \"fastapi\"). Returns job summaries; use get_job for the full posting.",
  inputSchema: z.object({
    query: z.string().min(1),
    remoteType: remoteType.optional(),
    seniority: seniority.optional(),
    limit: z.number().int().min(1).max(25).optional(),
  }),
  execute: (input) =>
    safely(async (auth) => {
      const jobs = await callAgentApi(api.agentApi.searchJobs, { ...auth, ...input });
      return jobs.map((j) => ({
        jobId: j._id,
        title: j.title,
        company: j.company?.name ?? null,
        location: j.location,
        remoteType: j.remoteType,
        seniority: j.seniority,
        skills: j.skills,
      }));
    }),
});
