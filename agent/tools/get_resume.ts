import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { idOf, toOptionalId } from "../lib/schemas";

export default defineTool({
  description:
    "Get the full content of one of the candidate's resumes: summary, experience with bullets, education, projects, skills. Without `resumeId` it returns the base resume (the one the candidate wrote). A resume with a `jobId` is a copy tailored to that job, holding the suggestions they accepted for it.",
  inputSchema: z.object({
    resumeId: idOf("resumes").optional(),
  }),
  execute: ({ resumeId }, ctx) =>
    asCaller(ctx, async (caller) => {
      const resume = await callAgentApi(api.agentApi.getResume, { ...caller, resumeId: toOptionalId("resumes", resumeId) });
      if (!resume) return { resume: null, note: "Resume not found." };
      const { _id, _creationTime, userId, ...fields } = resume;
      void _creationTime; void userId;
      return { resumeId: _id, ...fields, updatedAt: new Date(fields.updatedAt).toISOString() };
    }),
});
