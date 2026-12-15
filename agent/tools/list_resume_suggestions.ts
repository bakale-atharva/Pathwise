import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { idOf, toId } from "../lib/schemas";

export default defineTool({
  description: "List the pending (not yet accepted or rejected) suggestions for one of the candidate's resumes.",
  inputSchema: z.object({ resumeId: idOf("resumes") }),
  execute: ({ resumeId }, ctx) =>
    asCaller(ctx, async (caller) => {
      const items = await callAgentApi(api.agentApi.listResumeSuggestions, {
        ...caller,
        resumeId: toId("resumes", resumeId),
      });
      return items.map((s) => ({
        suggestionId: s._id,
        section: s.section,
        original: s.original ?? null,
        suggested: s.suggested,
        reason: s.reason,
        jobId: s.jobId ?? null,
      }));
    }),
});
