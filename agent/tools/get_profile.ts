import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";

export default defineTool({
  description:
    "Get the signed-in candidate's Pathwise profile (headline, skills with levels, experience, target roles, location and remote preferences, salary expectation, and `letterVoice`: the tone and writing sample their cover letters should match) and a list of their resumes. Call this before giving career advice.",
  inputSchema: z.object({}),
  execute: (_input, ctx) =>
    asCaller(ctx, async (caller) => {
      const { profile, resumes } = await callAgentApi(api.agentApi.getProfile, { ...caller });
      if (!profile) return { profile: null, note: "This user has no Pathwise profile yet." };
      const { _id, _creationTime, clerkUserId: _owner, ...fields } = profile;
      void _id; void _creationTime; void _owner;
      return {
        profile: fields,
        resumes: resumes.map((r) => ({
          resumeId: r._id,
          title: r.title,
          isPrimary: r.isPrimary,
          updatedAt: new Date(r.updatedAt).toISOString(),
        })),
      };
    }),
});
