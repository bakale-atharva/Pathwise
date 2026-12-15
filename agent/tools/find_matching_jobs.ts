import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";

export default defineTool({
  description:
    "List the open jobs that best fit the signed-in candidate, best first. Each job has a fit `score` (0-100) that blends `similarityPercent` (how close the job is in meaning to their profile) with `skillScore` (skills, experience, location and title fit), plus matched and missing skills and short reasons. Use this to recommend jobs.",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(50).optional().describe("How many jobs to return (default 10)."),
  }),
  execute: ({ limit }, ctx) =>
    asCaller(ctx, async (caller) => {
      const matches = await callAgentApi(api.agentApi.topMatches, { ...caller, limit });
      return matches.map((m) => ({
        jobId: m.jobId,
        title: m.job.title,
        company: m.company?.name ?? null,
        location: m.job.location,
        remoteType: m.job.remoteType,
        seniority: m.job.seniority,
        salary:
          m.job.salaryMin !== undefined
            ? `${m.job.salaryMin}-${m.job.salaryMax ?? m.job.salaryMin} ${m.job.currency ?? ""}`.trim()
            : null,
        score: m.score,
        similarityPercent: m.semanticScore ?? null,
        skillScore: m.skillScore,
        matchedSkills: m.matchedSkills,
        missingSkills: m.missingSkills,
        reasons: m.reasons,
      }));
    }),
});
