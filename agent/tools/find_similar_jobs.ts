import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { remoteType, seniority } from "../lib/schemas";

export default defineTool({
  description:
    "Live semantic search: open jobs closest in meaning to the candidate's profile, with a similarity percentage, optionally filtered by remote type or seniority. Use it when the user asks for a filter (\"remote only\", \"junior roles\") or wants fresh results.",
  inputSchema: z.object({
    limit: z.number().int().min(1).max(50).optional(),
    remoteType: remoteType.optional(),
    seniority: seniority.optional(),
  }),
  execute: (input, ctx) =>
    asCaller(ctx, (caller) =>
      callAgentApi(api.agentApi.similarJobs, { ...caller, ...input }),
    ),
});
