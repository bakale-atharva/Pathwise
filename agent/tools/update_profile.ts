import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { remoteType, skillLevel } from "../lib/schemas";

export default defineTool({
  description:
    "Update fields of the signed-in candidate's profile. Only the fields you pass change; `skills` and list fields replace the whole list, so send the full new list. Confirm the change with the user first. Job matches are recomputed in the background afterwards.",
  inputSchema: z.object({
    headline: z.string().optional(),
    location: z.string().optional(),
    yearsExperience: z.number().min(0).max(60).optional(),
    summary: z.string().optional(),
    skills: z
      .array(
        z.object({
          name: z.string(),
          level: skillLevel,
          years: z.number().min(0).optional(),
        }),
      )
      .optional(),
    targetRoles: z.array(z.string()).optional(),
    preferredLocations: z.array(z.string()).optional(),
    remotePreference: z.union([remoteType, z.literal("any")]).optional(),
    salaryExpectation: z
      .object({ min: z.number(), max: z.number(), currency: z.string() })
      .optional(),
    openToWork: z.boolean().optional(),
  }),
  execute: (input, ctx) =>
    asCaller(ctx, async (caller) => {
      await callAgentApi(api.agentApi.updateProfile, { ...caller, ...input });
      return { updated: Object.keys(input), matches: "Recomputing in the background." };
    }),
});
