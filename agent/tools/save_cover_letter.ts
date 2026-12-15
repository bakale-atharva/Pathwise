import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { idOf, toId, toOptionalId } from "../lib/schemas";

export default defineTool({
  description:
    "Save a cover letter for a job. There is one letter per job: saving again replaces its text. Save as a draft unless the user says it's final. Write the letter yourself from the job (get_job) and the candidate's resume (get_resume); never invent experience they don't have.",
  inputSchema: z.object({
    jobId: idOf("jobs"),
    content: z.string().min(1).describe("The full letter text."),
    resumeId: idOf("resumes").optional().describe("The resume the letter is based on."),
    tone: z.string().optional().describe("For example: formal, warm, concise."),
    status: z.enum(["draft", "final"]).optional(),
  }),
  execute: (input, ctx) =>
    asCaller(ctx, async (caller) => {
      await callAgentApi(api.agentApi.saveCoverLetter, {
        ...caller,
        ...input, jobId: toId("jobs", input.jobId), resumeId: toOptionalId("resumes", input.resumeId),
      });
      return { saved: true, status: input.status ?? "draft" };
    }),
});
