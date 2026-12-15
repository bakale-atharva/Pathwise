import type { Doc } from "../_generated/dataModel";

/** Text that describes a candidate, used to embed their profile. */
export function profileText(user: Doc<"users">, resume: Doc<"resumes"> | null) {
  const lines = [
    `Candidate: ${user.headline}.`,
    `Target roles: ${user.targetRoles.join(", ")}.`,
    `Experience: ${user.yearsExperience} years.`,
    `Skills: ${user.skills.map((s) => `${s.name} (${s.level})`).join(", ")}.`,
    `Prefers ${user.remotePreference} work in ${user.preferredLocations.join(", ")}.`,
    user.summary,
  ];
  if (resume) {
    for (const e of resume.experience) {
      lines.push(`${e.title} at ${e.company}: ${e.bullets.join(" ")}`);
    }
    for (const p of resume.projects) {
      lines.push(`Project ${p.name} (${p.tech.join(", ")}): ${p.description}`);
    }
  }
  return lines.join("\n");
}

/** Text that describes a job, used to embed it. */
export function jobText(job: Doc<"jobs">, company: Doc<"companies"> | null) {
  return [
    `${job.title} (${job.seniority}, ${job.employmentType.replace("_", " ")}).`,
    company ? `Company: ${company.name}, ${company.industry}.` : "",
    `${job.remoteType} in ${job.location}.`,
    `Skills: ${job.skills.join(", ")}.`,
    `Requirements: ${job.requirements.join(" ")}`,
    job.niceToHave.length ? `Nice to have: ${job.niceToHave.join(" ")}` : "",
    job.description,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Keyword-search text for a job: title, skills, requirements and description. */
export function jobSearchText(
  job: Pick<Doc<"jobs">, "title" | "description" | "skills" | "requirements" | "niceToHave">,
) {
  return [job.title, job.skills.join(" "), job.requirements.join(" "), job.niceToHave.join(" "), job.description].join(
    "\n",
  );
}

/** Small stable hash, so unchanged text isn't embedded again. */
export function textHash(text: string) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}
