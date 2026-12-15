import { z } from "zod";

/** "React, TypeScript , ,Node" → ["React", "TypeScript", "Node"] */
const list = z
  .string()
  .max(500)
  .transform((s) =>
    s
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 20),
  );

/** The candidate profile form, shared by onboarding and /profile. */
export const candidateProfileForm = z.object({
  headline: z.string().trim().min(2, "Add a short headline").max(120),
  location: z.string().trim().min(2, "Where are you based?").max(80),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  summary: z.string().trim().max(1000).default(""),
  skills: list.refine((s) => s.length > 0, "List at least one skill"),
  targetRoles: list.refine((s) => s.length > 0, "List at least one role you want"),
  preferredLocations: list,
  remotePreference: z.enum(["remote", "hybrid", "onsite", "any"]),
});
