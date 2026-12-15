import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";

export default defineTool({
  description:
    "Recompute the candidate's job matches now: re-embeds their profile and new jobs, then rescores every open job. Use it if matches look stale; it takes a few seconds. If the result has `semantic: false`, the meaning-based part of the score couldn't update (a free service hit its daily limit), so matches were ranked on skills, experience, location and title only; tell the user it will fill in once the limit resets.",
  inputSchema: z.object({}),
  execute: (_input, ctx) =>
    asCaller(ctx, (caller) => callAgentApi(api.agentApi.refreshMatches, { ...caller })),
});
