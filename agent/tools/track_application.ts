import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";
import { applicationStatus, idOf, toId } from "../lib/schemas";

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.")
  .describe("A calendar day, YYYY-MM-DD.");

/** "2026-03-14" → that day at UTC midnight; null clears the date. */
function toDay(value: string | null | undefined) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const ms = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new Error(`"${value}" isn't a valid date.`);
  return ms;
}

export default defineTool({
  description:
    "Save a job to the candidate's application tracker, or update an application they already track: its status (saved, applied, interviewing, offer, rejected, withdrawn), notes, the day they applied, and the next step with its day (e.g. an interview). Creates the application the first time, then updates only the fields you pass. Find the jobId first with list_applications, find_matching_jobs or search_jobs.",
  inputSchema: z.object({
    jobId: idOf("jobs"),
    status: applicationStatus.optional(),
    notes: z.string().max(4000).optional().describe("Replaces the existing notes. Pass an empty string to clear."),
    appliedOn: day.nullable().optional().describe("The day they applied (YYYY-MM-DD). Defaults to today when status becomes applied. null clears it."),
    nextStep: z.string().max(200).optional().describe('What happens next, e.g. "Phone screen with the hiring manager". Empty string clears it.'),
    nextStepOn: day.nullable().optional().describe("The day of the next step or interview (YYYY-MM-DD). null clears it."),
  }),
  execute: ({ jobId, status, notes, appliedOn, nextStep, nextStepOn }, ctx) =>
    asCaller(ctx, async (caller) => {
      await callAgentApi(api.agentApi.trackApplication, {
        ...caller,
        jobId: toId("jobs", jobId),
        status,
        notes,
        appliedAt: toDay(appliedOn),
        nextStep,
        nextStepAt: toDay(nextStepOn),
      });
      return { saved: true, status: status ?? "unchanged", viewAt: "/applications" };
    }),
});
