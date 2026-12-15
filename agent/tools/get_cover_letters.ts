import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { idOf, toOptionalId } from "../lib/schemas";

export default defineTool({
  description:
    "Get the candidate's saved cover letters. Pass `jobId` for the letter for one job, or nothing to list all of them.",
  inputSchema: z.object({ jobId: idOf("jobs").optional() }),
  execute: ({ jobId }, ctx) =>
    asCaller(ctx, async (caller) => {
      const letters = await callAgentApi(api.agentApi.getCoverLetters, { ...caller, jobId: toOptionalId("jobs", jobId) });
      return letters.map((l) => ({
        coverLetterId: l._id,
        jobId: l.jobId,
        jobTitle: "jobTitle" in l ? l.jobTitle : null,
        status: l.status,
        tone: l.tone ?? null,
        content: l.content,
        updatedAt: new Date(l.updatedAt).toISOString(),
      }));
    }),
});
