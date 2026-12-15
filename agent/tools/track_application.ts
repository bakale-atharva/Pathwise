import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { applicationStatus, idOf, toId } from "../lib/schemas";

export default defineTool({
  description:
    "Save a job or record where the candidate's application stands (saved, applied, interviewing, offer, rejected, withdrawn). Creates the application the first time, then updates it.",
  inputSchema: z.object({
    jobId: idOf("jobs"),
    status: applicationStatus,
    notes: z.string().optional(),
  }),
  execute: (input, ctx) =>
    asCaller(ctx, async (caller) => {
      await callAgentApi(api.agentApi.trackApplication, {
        ...caller,
        ...input, jobId: toId("jobs", input.jobId),
      });
      return { saved: true, status: input.status };
    }),
});
