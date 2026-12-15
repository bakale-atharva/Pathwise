import { z } from "zod";

/**
 * The resume as the editor and the PDF parser see it. Optional strings are
 * "" here (simpler for form inputs); `toConvexResume` turns them back into
 * missing fields for Convex.
 */
const text = (max: number) => z.string().trim().max(max);

export const resumeDraft = z.object({
  title: text(120),
  summary: text(2000),
  experience: z
    .array(
      z.object({
        company: text(120),
        title: text(120),
        location: text(120),
        startDate: text(40).describe("e.g. 'Jan 2023' or '2023'"),
        endDate: text(40).describe("'' if this is the current job"),
        bullets: z.array(text(2000)).max(20),
      }),
    )
    .max(30),
  education: z
    .array(
      z.object({
        school: text(160),
        degree: text(160),
        field: text(160),
        startDate: text(40),
        endDate: text(40),
        gpa: text(20),
      }),
    )
    .max(30),
  projects: z
    .array(
      z.object({
        name: text(120),
        description: text(2000),
        tech: z.array(text(60)).max(30),
        url: text(300),
      }),
    )
    .max(30),
  skills: z.array(text(60)).max(80),
  certifications: z.array(text(200)).max(30),
});

export type ResumeDraft = z.infer<typeof resumeDraft>;
export type ExperienceDraft = ResumeDraft["experience"][number];
export type EducationDraft = ResumeDraft["education"][number];
export type ProjectDraft = ResumeDraft["projects"][number];

export const emptyExperience = (): ExperienceDraft => ({
  company: "",
  title: "",
  location: "",
  startDate: "",
  endDate: "",
  bullets: [""],
});
export const emptyEducation = (): EducationDraft => ({
  school: "",
  degree: "",
  field: "",
  startDate: "",
  endDate: "",
  gpa: "",
});
export const emptyProject = (): ProjectDraft => ({ name: "", description: "", tech: [], url: "" });

export const emptyResume = (): ResumeDraft => ({
  title: "My resume",
  summary: "",
  experience: [emptyExperience()],
  education: [emptyEducation()],
  projects: [],
  skills: [],
  certifications: [],
});

type StoredResume = {
  title: string;
  summary: string;
  experience: { company: string; title: string; location?: string; startDate: string; endDate?: string; bullets: string[] }[];
  education: { school: string; degree: string; field?: string; startDate?: string; endDate?: string; gpa?: string }[];
  projects: { name: string; description: string; tech: string[]; url?: string }[];
  skills: string[];
  certifications?: string[];
};

/** A stored resume as an editable draft. */
export function toDraft(r: StoredResume): ResumeDraft {
  return {
    title: r.title,
    summary: r.summary,
    experience: r.experience.map((e) => ({
      ...e,
      location: e.location ?? "",
      endDate: e.endDate ?? "",
    })),
    education: r.education.map((e) => ({
      ...e,
      field: e.field ?? "",
      startDate: e.startDate ?? "",
      endDate: e.endDate ?? "",
      gpa: e.gpa ?? "",
    })),
    projects: r.projects.map((p) => ({ ...p, url: p.url ?? "" })),
    skills: r.skills,
    certifications: r.certifications ?? [],
  };
}

const opt = (s: string) => (s.trim() ? s.trim() : undefined);
const lines = (items: string[]) => items.map((s) => s.trim()).filter(Boolean);

/** A draft as `api.resumes.saveMine` args: blank entries dropped, "" → undefined. */
export function toConvexResume(d: ResumeDraft) {
  return {
    title: d.title,
    summary: d.summary,
    experience: d.experience
      .filter((e) => e.company.trim() || e.title.trim())
      .map((e) => ({
        company: e.company.trim(),
        title: e.title.trim(),
        location: opt(e.location),
        startDate: e.startDate.trim(),
        endDate: opt(e.endDate),
        bullets: lines(e.bullets),
      })),
    education: d.education
      .filter((e) => e.school.trim() || e.degree.trim())
      .map((e) => ({
        school: e.school.trim(),
        degree: e.degree.trim(),
        field: opt(e.field),
        startDate: opt(e.startDate),
        endDate: opt(e.endDate),
        gpa: opt(e.gpa),
      })),
    projects: d.projects
      .filter((p) => p.name.trim())
      .map((p) => ({ name: p.name.trim(), description: p.description.trim(), tech: lines(p.tech), url: opt(p.url) })),
    skills: lines(d.skills),
    certifications: lines(d.certifications),
  };
}
