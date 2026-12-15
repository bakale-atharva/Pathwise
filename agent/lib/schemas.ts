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

/**
 * Input schema for a Convex document id passed by the model. A plain string,
 * because tool schemas are sent to the model as JSON Schema; turn it into a
 * typed id with `toId` before calling agentApi.
 */
export function idOf(table: TableNames) {
  return z.string().min(1).describe(`A ${table} id returned by an earlier tool call.`);
}

/**
 * Type guard for a Convex id. Only the shape is checked here: Convex checks
 * that the id really belongs to `table` (agentApi args use v.id(table)) and
 * rejects it otherwise.
 */
function isId<T extends TableNames>(_table: T, value: string): value is Id<T> {
  return /^[a-z0-9]{16,}$/.test(value);
}

/** Narrows a model-supplied string to a typed Convex id, or throws. */
export function toId<T extends TableNames>(table: T, value: string): Id<T> {
  if (!isId(table, value)) throw new Error(`"${value}" is not a valid ${table} id.`);
  return value;
}

/** `toId` for an optional id. */
export function toOptionalId<T extends TableNames>(table: T, value: string | undefined) {
  return value === undefined ? undefined : toId(table, value);
}
