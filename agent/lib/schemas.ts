import { z } from "zod";
import type { Id, TableNames } from "../../convex/_generated/dataModel";

// Zod mirrors of the Convex enums, for tool input schemas.
export const remoteType = z.enum(["remote", "hybrid", "onsite"]);
export const seniority = z.enum(["intern", "junior", "mid", "senior", "lead"]);
export const skillLevel = z.enum(["beginner", "intermediate", "advanced", "expert"]);
export const applicationStatus = z.enum([
  "saved",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "withdrawn",
]);
export const resumeSection = z.enum(["summary", "experience", "skills", "projects", "education"]);

/** A Convex document id passed by the model, as returned by an earlier tool call. */
export function idOf<T extends TableNames>(table: T) {
  // A type guard, not a cast: Convex then checks the id belongs to `table`
  // (the agentApi args use v.id(table)) and rejects it otherwise.
  return z
    .custom<Id<T>>((value) => typeof value === "string" && value.length > 0, {
      message: `Expected a ${table} id.`,
    })
    .describe(`A ${table} id returned by an earlier tool call.`);
}
