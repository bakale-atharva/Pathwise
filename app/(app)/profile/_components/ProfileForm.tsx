"use client";

import { Check, Loader2, PenLine, Plus, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClassName as input, textareaClassName } from "@/components/ui/field";
import { SKILL_LEVEL_LABELS } from "@/lib/match-format";
import { isUnratedSkill } from "@/lib/profile-completeness";
import { CURRENCIES, SKILL_LEVELS } from "@/lib/profile-schema";
import { cn } from "@/lib/utils";
import { saveProfile, type SaveProfileState } from "../_actions";

type SkillLevel = (typeof SKILL_LEVELS)[number];
type Skill = { name: string; level: SkillLevel; years?: number };

type Profile = {
  name: string;
  email: string | null;
  headline: string;
  location: string;
  yearsExperience: number;
  summary: string;
  skills: Skill[];
  targetRoles: string[];
  preferredLocations: string[];
  remotePreference: "remote" | "hybrid" | "onsite" | "any";
  salaryExpectation: { min: number; max: number; currency: string } | null;
  openToWork: boolean;
};

const WORK_STYLE: Record<Profile["remotePreference"], string> = {
  any: "Open to anything",
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

/** Skill chips go from muted to violet as the level rises. */
const LEVEL_TONE: Record<SkillLevel, "secondary" | "outline" | "accent" | "default"> = {
  beginner: "outline",
  intermediate: "secondary",
  advanced: "accent",
  expert: "default",
};

export function ProfileForm({
  profile,
  startEditing = false,
}: {
  readonly profile: Profile;
  readonly startEditing?: boolean;
}) {
  const [editing, setEditing] = useState(startEditing);
  const [state, action, pending] = useActionState<SaveProfileState, FormData>(
    async (prev, form) => {
      const result = await saveProfile(prev, form);
      // Back to the read view once a save lands; the page re-renders with new data.
      if (result.status === "saved") setEditing(false);
      return result;
    },
    { status: "idle" },
  );
  const salary = profile.salaryExpectation;

  return (
    <div className="mt-6">
      <AnimatePresence mode="wait">
        {editing ? (
          <motion.form
            key="edit"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            action={action}
          >
            <Card className="space-y-5">
              <Field label="Headline">
                <input name="headline" defaultValue={profile.headline} required maxLength={120} className={input} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Based in">
                  <input name="location" defaultValue={profile.location} required maxLength={80} className={input} />
                </Field>
                <Field label="Years of experience">
                  <input
                    name="yearsExperience"
                    type="number"
                    min={0}
                    max={60}
                    defaultValue={profile.yearsExperience}
                    required
                    className={input}
                  />
                </Field>
              </div>
              <SkillsEditor initial={profile.skills} />
              <Field label="Roles you want" hint="comma separated">
                <input name="targetRoles" defaultValue={profile.targetRoles.join(", ")} required className={input} />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Preferred locations" hint="optional">
                  <input name="preferredLocations" defaultValue={profile.preferredLocations.join(", ")} className={input} />
                </Field>
                <Field label="Work style">
                  <select name="remotePreference" defaultValue={profile.remotePreference} className={input}>
                    {Object.entries(WORK_STYLE).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <SalaryFields initial={salary} />
              <Field label="About you" hint="optional">
                <textarea
                  name="summary"
                  rows={4}
                  maxLength={1000}
                  defaultValue={profile.summary}
                  placeholder="A few sentences on what you've done and what you want next."
                  className={textareaClassName}
                />
              </Field>
              <label className="flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  name="openToWork"
                  defaultChecked={profile.openToWork}
                  className="size-4 accent-[var(--primary)]"
                />
                Open to work: show me new matches
              </label>

              {state.status === "error" ? (
                <p role="alert" className="text-sm text-destructive">
                  {state.message}
                </p>
              ) : null}
            </Card>

            <div className="mt-6 flex gap-3">
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : <Check />}
                Save changes
              </Button>
              <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
                <X /> Cancel
              </Button>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <Card>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-base font-semibold tracking-tight">{profile.name}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{profile.headline}</p>
                </div>
                <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
                  <PenLine /> Edit
                </Button>
              </div>

              {state.status === "saved" ? (
                <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-success">
                  <Check className="size-4" /> {state.message}
                </p>
              ) : null}

              <dl className="mt-6 grid gap-5 border-t border-border pt-6 text-sm sm:grid-cols-2">
                <Item label="Based in">{profile.location}</Item>
                <Item label="Experience">
                  {profile.yearsExperience} {profile.yearsExperience === 1 ? "year" : "years"}
                </Item>
                <Item label="Work style">{WORK_STYLE[profile.remotePreference]}</Item>
                <Item label="Status">
                  {profile.openToWork ? (
                    <Badge variant="success">Open to work</Badge>
                  ) : (
                    "Not looking right now"
                  )}
                </Item>
                <Item label="Salary expectation">
                  {salary ? (
                    <>
                      {salaryRange(salary)}{" "}
                      <span className="font-normal text-muted-foreground">a year</span>
                    </>
                  ) : (
                    <span className="font-normal text-muted-foreground">Not set</span>
                  )}
                </Item>
                <Item label="Roles you want" wide>
                  <Chips items={profile.targetRoles} tone="accent" />
                </Item>
                <Item label="Skills" wide>
                  <SkillChips skills={profile.skills} />
                </Item>
                {profile.preferredLocations.length > 0 ? (
                  <Item label="Preferred locations" wide>
                    <Chips items={profile.preferredLocations} tone="secondary" />
                  </Item>
                ) : null}
                {profile.summary ? (
                  <Item label="About you" wide>
                    <p className="leading-6 text-muted-foreground">{profile.summary}</p>
                  </Item>
                ) : null}
              </dl>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** One row per skill: name, level, optional years. Rows post as parallel arrays. */
function SkillsEditor({ initial }: { readonly initial: Skill[] }) {
  const baseId = useId();
  const [rows, setRows] = useState(() =>
    (initial.length > 0 ? initial : [{ name: "", level: "intermediate" as const }]).map((skill, i) => ({
      key: `${baseId}-${i}`,
      ...skill,
    })),
  );
  const [nextKey, setNextKey] = useState(rows.length);

  const add = () => {
    setRows((r) => [...r, { key: `${baseId}-${nextKey}`, name: "", level: "intermediate" }]);
    setNextKey((k) => k + 1);
  };

  return (
    <fieldset>
      <legend className="text-sm font-medium">
        Skills <span className="font-normal text-muted-foreground">(level and years of use)</span>
      </legend>
      <div className="mt-2 hidden grid-cols-[1fr_9rem_5.5rem_2.25rem] gap-2 px-1 text-xs text-muted-foreground sm:grid">
        <span>Skill</span>
        <span>Level</span>
        <span>Years</span>
      </div>
      <ul className="space-y-2">
        {rows.map((row, i) => (
          <li key={row.key} className="grid grid-cols-[1fr_2.25rem] gap-2 sm:grid-cols-[1fr_9rem_5.5rem_2.25rem]">
            <input
              name="skillName"
              defaultValue={row.name}
              required={i === 0}
              maxLength={60}
              placeholder="TypeScript"
              aria-label={`Skill ${i + 1}`}
              className={cn(input, "mt-0 sm:mt-0")}
            />
            <RemoveButton
              className="sm:order-last"
              disabled={rows.length === 1}
              onClick={() => setRows((r) => r.filter((x) => x.key !== row.key))}
              label={`Remove skill ${i + 1}`}
            />
            <div className="col-span-2 grid grid-cols-[1fr_5.5rem] gap-2 sm:col-span-2 sm:col-start-2 sm:row-start-1">
              <select
                name="skillLevel"
                defaultValue={row.level}
                aria-label={`Level for skill ${i + 1}`}
                className={cn(input, "mt-0")}
              >
                {SKILL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {SKILL_LEVEL_LABELS[level]}
                  </option>
                ))}
              </select>
              <input
                name="skillYears"
                type="number"
                min={0}
                max={60}
                step={0.5}
                defaultValue={row.years ?? ""}
                placeholder="–"
                aria-label={`Years using skill ${i + 1}`}
                className={cn(input, "mt-0 px-3")}
              />
            </div>
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" size="sm" className="-ml-3 mt-2" onClick={add} disabled={rows.length >= 50}>
        <Plus /> Add skill
      </Button>
    </fieldset>
  );
}

function RemoveButton({
  onClick,
  disabled,
  label,
  className,
}: {
  readonly onClick: () => void;
  readonly disabled: boolean;
  readonly label: string;
  readonly className?: string;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn("size-11 rounded-full text-muted-foreground", className)}
    >
      <Trash2 />
    </Button>
  );
}

/** Optional yearly salary range: leave both amounts empty to clear it. */
function SalaryFields({ initial }: { readonly initial: Profile["salaryExpectation"] }) {
  const currency = initial?.currency ?? "INR";
  const options: readonly string[] = CURRENCIES.includes(currency as (typeof CURRENCIES)[number])
    ? CURRENCIES
    : [currency, ...CURRENCIES];

  return (
    <fieldset>
      <legend className="text-sm font-medium">
        Salary expectation <span className="font-normal text-muted-foreground">(optional, per year)</span>
      </legend>
      <div className="grid grid-cols-[6.5rem_1fr_1fr] gap-2">
        <select name="salaryCurrency" defaultValue={currency} aria-label="Currency" className={input}>
          {options.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
        <input
          name="salaryMin"
          type="number"
          min={0}
          step="any"
          defaultValue={initial?.min ?? ""}
          placeholder="Minimum"
          aria-label="Minimum salary"
          className={input}
        />
        <input
          name="salaryMax"
          type="number"
          min={0}
          step="any"
          defaultValue={initial?.max ?? ""}
          placeholder="Maximum"
          aria-label="Maximum salary"
          className={input}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">Used by the agent when it weighs offers.</p>
    </fieldset>
  );
}

function Item({ label, wide, children }: { readonly label: string; readonly wide?: boolean; readonly children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 font-medium">{children}</dd>
    </div>
  );
}

function Chips({ items, tone }: { readonly items: string[]; readonly tone: "accent" | "secondary" }) {
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((item) => (
        <Badge key={item} variant={tone} shape="chip" className="text-xs">
          {item}
        </Badge>
      ))}
    </div>
  );
}

/** Skills with their level and years; unrated ones (the default) show no level. */
function SkillChips({ skills }: { readonly skills: Skill[] }) {
  return (
    <ul className="flex flex-wrap gap-1">
      {skills.map((skill) => {
        const rated = !isUnratedSkill(skill);
        const detail = [
          rated ? SKILL_LEVEL_LABELS[skill.level] : null,
          skill.years !== undefined ? `${skill.years} ${skill.years === 1 ? "yr" : "yrs"}` : null,
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <li key={skill.name}>
            <Badge variant={rated ? LEVEL_TONE[skill.level] : "secondary"} shape="chip" className="text-xs">
              {skill.name}
              {detail ? <span className="font-normal opacity-80">· {detail}</span> : null}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}

/** "₹1,000,000 – ₹1,800,000", in full: these are the user's own numbers. */
function salaryRange({ min, max, currency }: NonNullable<Profile["salaryExpectation"]>) {
  const fmt = (n: number) => {
    try {
      return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
    } catch {
      return `${currency} ${n.toLocaleString("en")}`;
    }
  };
  return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;
}
