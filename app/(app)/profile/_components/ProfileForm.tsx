"use client";

import { Check, Loader2, PenLine, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";
import { saveProfile, type SaveProfileState } from "../_actions";

type Profile = {
  name: string;
  email: string | null;
  headline: string;
  location: string;
  yearsExperience: number;
  summary: string;
  skills: string[];
  targetRoles: string[];
  preferredLocations: string[];
  remotePreference: "remote" | "hybrid" | "onsite" | "any";
  openToWork: boolean;
};

const WORK_STYLE: Record<Profile["remotePreference"], string> = {
  any: "Open to anything",
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "On-site",
};

const input = "mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-trail";

export function ProfileForm({ profile }: { readonly profile: Profile }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<SaveProfileState, FormData>(
    async (prev, form) => {
      const result = await saveProfile(prev, form);
      // Back to the read view once a save lands; the page re-renders with new data.
      if (result.status === "saved") setEditing(false);
      return result;
    },
    { status: "idle" },
  );

  return (
    <div className="mt-10">
      <AnimatePresence mode="wait">
        {editing ? (
          <motion.form
            key="edit"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            action={action}
            className="space-y-5"
          >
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
            <Field label="Skills" hint="comma separated">
              <input name="skills" defaultValue={profile.skills.join(", ")} required className={input} />
            </Field>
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
            <Field label="About you" hint="optional">
              <textarea
                name="summary"
                rows={4}
                maxLength={1000}
                defaultValue={profile.summary}
                className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 outline-none focus:border-trail"
              />
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" name="openToWork" defaultChecked={profile.openToWork} className="size-4 accent-[var(--trail)]" />
              Open to work: show me new matches
            </label>

            {state.status === "error" ? <p className="text-sm text-red-600">{state.message}</p> : null}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-background disabled:opacity-60"
              >
                {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                Save changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium"
              >
                <X className="size-4" /> Cancel
              </button>
            </div>
          </motion.form>
        ) : (
          <motion.div
            key="view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="rounded-3xl border border-line bg-surface p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xl font-semibold">{profile.name}</p>
                <p className="mt-1 text-muted">{profile.headline}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-medium hover:bg-background"
              >
                <PenLine className="size-4" /> Edit
              </button>
            </div>

            {state.status === "saved" ? (
              <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-moss">
                <Check className="size-4" /> {state.message}
              </p>
            ) : null}

            <dl className="mt-6 grid gap-5 text-sm sm:grid-cols-2">
              <Item label="Based in">{profile.location}</Item>
              <Item label="Experience">
                {profile.yearsExperience} {profile.yearsExperience === 1 ? "year" : "years"}
              </Item>
              <Item label="Work style">{WORK_STYLE[profile.remotePreference]}</Item>
              <Item label="Status">{profile.openToWork ? "Open to work" : "Not looking right now"}</Item>
              <Item label="Roles you want" wide>
                <Chips items={profile.targetRoles} />
              </Item>
              <Item label="Skills" wide>
                <Chips items={profile.skills} />
              </Item>
              {profile.preferredLocations.length > 0 ? (
                <Item label="Preferred locations" wide>
                  <Chips items={profile.preferredLocations} />
                </Item>
              ) : null}
              {profile.summary ? (
                <Item label="About you" wide>
                  <p className="leading-relaxed">{profile.summary}</p>
                </Item>
              ) : null}
            </dl>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, hint, children }: { readonly label: string; readonly hint?: string; readonly children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {hint ? <span className="text-muted"> ({hint})</span> : null}
      {children}
    </label>
  );
}

function Item({ label, wide, children }: { readonly label: string; readonly wide?: boolean; readonly children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</dt>
      <dd className="mt-1.5">{children}</dd>
    </div>
  );
}

function Chips({ items }: { readonly items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-moss-soft px-2.5 py-0.5 text-moss">
          {item}
        </span>
      ))}
    </div>
  );
}
