/**
 * How complete a career profile is, and what to add next. Pure: give it the
 * profile fields plus whether the user has a resume, and any page can show the
 * same meter and prompts.
 */

export type CompletenessInput = {
  readonly headline: string;
  readonly location: string;
  readonly summary: string;
  readonly skills: readonly { name: string; level: string; years?: number }[];
  readonly targetRoles: readonly string[];
  readonly preferredLocations: readonly string[];
  readonly salaryExpectation?: { min: number; max: number; currency: string } | null;
  readonly letterVoice?: { tone: string; sample?: string } | null;
  readonly hasResume: boolean;
};

export type CompletenessItem = {
  readonly id:
    | "basics"
    | "summary"
    | "skills"
    | "skillLevels"
    | "targetRoles"
    | "salary"
    | "locations"
    | "resume"
    | "voice";
  /** What's done, as a short label ("Summary"). */
  readonly label: string;
  /** The prompt shown while it's missing ("Add a summary"). */
  readonly prompt: string;
  /** Where to fix it. */
  readonly href: string;
  /** Share of the score, out of the weights of the items that count. */
  readonly weight: number;
  readonly done: boolean;
  /** The fix lives on a Pro page (/resume, /letters). */
  readonly pro: boolean;
  /** Why it helps, for Pro items shown to free users as an upsell. */
  readonly benefit?: string;
};

export type Completeness = {
  /** 0-100, rounded. */
  readonly percent: number;
  /** Every item that counts toward the percentage. */
  readonly items: readonly CompletenessItem[];
  /** Missing items, most valuable first. */
  readonly missing: readonly CompletenessItem[];
  /**
   * For free users only: missing Pro items, shown apart as upsells. They don't
   * count toward the percentage. Always empty for Pro users.
   */
  readonly upsells: readonly CompletenessItem[];
};

/** Where Pro upsells send free users. */
export const PRICING_HREF = "/pricing";

/** Opens the editor on /profile. */
export const PROFILE_EDIT_HREF = "/profile?edit=1";

const MIN_SUMMARY = 40;
const MIN_SKILLS = 3;

/**
 * A skill still on the default every new skill gets (intermediate, no years)
 * hasn't been rated by the user yet.
 */
export function isUnratedSkill(skill: { level: string; years?: number }): boolean {
  return skill.level === "intermediate" && skill.years === undefined;
}

/**
 * Scores a profile. `pro` says whether the user can open the Pro pages: without
 * it, the resume and cover-letter voice items don't count toward the
 * percentage (a free user can still reach 100%) and aren't prompted; the
 * missing ones come back in `upsells` instead.
 */
export function profileCompleteness(profile: CompletenessInput, { pro = true } = {}): Completeness {
  const all: CompletenessItem[] = [
    {
      id: "basics",
      label: "Headline and location",
      prompt: "Add a headline and where you're based",
      href: PROFILE_EDIT_HREF,
      weight: 10,
      done: profile.headline.trim().length > 0 && profile.location.trim().length > 0,
      pro: false,
    },
    {
      id: "targetRoles",
      label: "Roles you want",
      prompt: "Name the roles you want",
      href: PROFILE_EDIT_HREF,
      weight: 10,
      done: profile.targetRoles.length > 0,
      pro: false,
    },
    {
      id: "skills",
      label: `${MIN_SKILLS}+ skills`,
      prompt: `List at least ${MIN_SKILLS} skills`,
      href: PROFILE_EDIT_HREF,
      weight: 10,
      done: profile.skills.length >= MIN_SKILLS,
      pro: false,
    },
    {
      id: "skillLevels",
      label: "Skill levels",
      prompt: "Set levels for your skills",
      href: PROFILE_EDIT_HREF,
      weight: 15,
      done: profile.skills.length > 0 && !profile.skills.some(isUnratedSkill),
      pro: false,
    },
    {
      id: "summary",
      label: "Summary",
      prompt: "Add a summary",
      href: PROFILE_EDIT_HREF,
      weight: 15,
      done: profile.summary.trim().length >= MIN_SUMMARY,
      pro: false,
    },
    {
      id: "resume",
      label: "Resume",
      prompt: "Upload or build your resume",
      href: "/resume/edit",
      weight: 15,
      done: profile.hasResume,
      pro: true,
      benefit: "Your resume lets the agent tailor each application to the role.",
    },
    {
      id: "salary",
      label: "Salary expectation",
      prompt: "Add a salary expectation",
      href: PROFILE_EDIT_HREF,
      weight: 10,
      done: Boolean(profile.salaryExpectation),
      pro: false,
    },
    {
      id: "voice",
      label: "Cover letter voice",
      prompt: "Set your cover letter voice",
      href: "/letters",
      weight: 10,
      done: Boolean(profile.letterVoice),
      pro: true,
      benefit: "Cover letters come out sounding like you, not a template.",
    },
    {
      id: "locations",
      label: "Preferred locations",
      prompt: "Add the places you'd work",
      href: PROFILE_EDIT_HREF,
      weight: 5,
      done: profile.preferredLocations.length > 0,
      pro: false,
    },
  ];

  const items = all.filter((item) => pro || !item.pro);
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  const earned = items.reduce((sum, item) => sum + (item.done ? item.weight : 0), 0);
  const byWeight = (a: CompletenessItem, b: CompletenessItem) => b.weight - a.weight;
  const missing = items.filter((item) => !item.done).sort(byWeight);
  const upsells = pro ? [] : all.filter((item) => item.pro && !item.done).sort(byWeight);

  return { percent: total ? Math.round((earned / total) * 100) : 0, items, missing, upsells };
}
