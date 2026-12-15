import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { idOf, resumeSection } from "../lib/schemas";

export default defineTool({
  description:
    "Save a proposed edit to one of the candidate's resumes as a pending suggestion they can accept or reject later. Quote the current text in `original` when changing existing text. Optionally tie it to the job it targets.",
  inputSchema: z.object({
    resumeId: idOf("resumes"),
    section: resumeSection,
    original: z.string().optional().describe("The current text being replaced, if any."),
    suggested: z.string().min(1).describe("The new text."),
    reason: z.string().min(1).describe("Why this change helps, in one or two sentences."),
    jobId: idOf("jobs").optional(),
  }),
  execute: (input, ctx) =>
    asCaller(ctx, async (caller) => {
      const suggestionId = await callAgentApi(api.agentApi.suggestResumeChange, {
        ...caller,
        ...input,
      });
      return { suggestionId, status: "pending" };
    }),
});
