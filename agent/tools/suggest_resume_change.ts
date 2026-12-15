import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { idOf, resumeSection, toId, toOptionalId } from "../lib/schemas";

export default defineTool({
  description:
    "Save a proposed edit to the candidate's base resume as a pending suggestion they accept or reject on the Resume page. Quote the current text exactly in `original` when changing existing text; leave it out to add something new. Pass `jobId` when tailoring to a role: accepting it then changes only that job's copy, never the base resume.",
  inputSchema: z.object({
    resumeId: idOf("resumes"),
    section: resumeSection,
    original: z.string().optional().describe("The current text being replaced, if any."),
    suggested: z
      .string()
      .min(1)
      .describe("The new text. For the skills section: only skill names, comma separated (e.g. 'Playwright, Docker'), never a sentence."),
    reason: z.string().min(1).describe("Why this change helps, in one or two sentences."),
    jobId: idOf("jobs").optional(),
  }),
  execute: (input, ctx) =>
    asCaller(ctx, async (caller) => {
      await callAgentApi(api.agentApi.suggestResumeChange, {
        ...caller,
        ...input, resumeId: toId("resumes", input.resumeId), jobId: toOptionalId("jobs", input.jobId),
      });
      return { saved: true, status: "pending", note: "The user can accept or reject it later." };
    }),
});
