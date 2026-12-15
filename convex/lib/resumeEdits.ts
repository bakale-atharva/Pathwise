import { ConvexError, type Infer } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { resumeSection } from "../validators";

export type ResumeContent = Pick<
  Doc<"resumes">,
  "summary" | "experience" | "education" | "projects" | "skills"
>;

export type SuggestedEdit = {
  section: Infer<typeof resumeSection>;
  original?: string;
  suggested: string;
};

const NOT_FOUND =
  "The text this suggestion replaces is no longer in the resume. Reject it and ask the agent for a new one.";

const collapse = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Replaces the first `original` in `text`, or null when it isn't there. */
function replaceIn(text: string, original: string, suggested: string): string | null {
  const at = text.indexOf(original);
  if (at !== -1) return text.slice(0, at) + suggested + text.slice(at + original.length);
  // Whole-field match despite spacing or case changes (e.g. a pasted bullet).
  return collapse(text) === collapse(original) ? suggested : null;
}

function splitSkills(text: string) {
  return text
    .split(/[,\n;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * The fields to patch on a resume to apply one suggestion. With `original` it
 * replaces that text where it appears in the section; without it, it adds the
 * suggestion (a new summary, a bullet on the latest role, new skills).
 * Throws a ConvexError the UI can show when the change can't be placed.
 */
export function applySuggestion(resume: ResumeContent, edit: SuggestedEdit): Partial<ResumeContent> {
  const original = edit.original?.trim() || undefined;
  const suggested = edit.suggested.trim();
  if (!suggested) throw new ConvexError("This suggestion is empty.");

  switch (edit.section) {
    case "summary": {
      if (!original) return { summary: suggested };
      const summary = replaceIn(resume.summary, original, suggested);
      if (summary === null) throw new ConvexError(NOT_FOUND);
      return { summary };
    }

    case "experience": {
      if (!original) {
        const [latest, ...rest] = resume.experience;
        if (!latest) throw new ConvexError("Add a role to your experience before adding bullets.");
        return { experience: [{ ...latest, bullets: [...latest.bullets, suggested] }, ...rest] };
      }
      for (let i = 0; i < resume.experience.length; i++) {
        const entry = resume.experience[i];
        for (let j = 0; j < entry.bullets.length; j++) {
          const bullet = replaceIn(entry.bullets[j], original, suggested);
          if (bullet === null) continue;
          const bullets = entry.bullets.with(j, bullet);
          return { experience: resume.experience.with(i, { ...entry, bullets }) };
        }
      }
      throw new ConvexError(NOT_FOUND);
    }

    case "projects": {
      if (!original) {
        const [first, ...rest] = resume.projects;
        if (!first) throw new ConvexError("Add a project before adding to one.");
        return { projects: [{ ...first, description: `${first.description} ${suggested}`.trim() }, ...rest] };
      }
      for (let i = 0; i < resume.projects.length; i++) {
        const project = resume.projects[i];
        const description = replaceIn(project.description, original, suggested);
        if (description !== null) {
          return { projects: resume.projects.with(i, { ...project, description }) };
        }
      }
      throw new ConvexError(NOT_FOUND);
    }

    case "education": {
      if (!original) throw new ConvexError("This suggestion doesn't say which education entry to change.");
      const fields = ["degree", "field", "school"] as const;
      for (let i = 0; i < resume.education.length; i++) {
        const entry = resume.education[i];
        for (const field of fields) {
          const value = entry[field];
          if (!value) continue;
          const next = replaceIn(value, original, suggested);
          if (next !== null) return { education: resume.education.with(i, { ...entry, [field]: next }) };
        }
      }
      throw new ConvexError(NOT_FOUND);
    }

    case "skills": {
      const added = splitSkills(suggested);
      // A skill is a name ("Playwright"), not advice ("Add Playwright once you've used it").
      if (added.some((s) => s.length > 60 || s.split(/\s+/).length > 6)) {
        throw new ConvexError(
          "This suggestion reads like advice, not a list of skills, so it can't be added to your skills. Reject it and ask the agent for skill names.",
        );
      }
      const removed = new Set(original ? splitSkills(original).map((s) => s.toLowerCase()) : []);
      const kept = resume.skills.filter((s) => !removed.has(s.toLowerCase()));
      const have = new Set(kept.map((s) => s.toLowerCase()));
      // New skills go where the replaced ones were, else at the end.
      const at = resume.skills.findIndex((s) => removed.has(s.toLowerCase()));
      const fresh = added.filter((s) => !have.has(s.toLowerCase()));
      const index = at === -1 ? kept.length : Math.min(at, kept.length);
      return { skills: [...kept.slice(0, index), ...fresh, ...kept.slice(index)] };
    }
  }
}
