"use client";

import { Check, Loader2, PenLine, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useActionState, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClassName as input, textareaClassName } from "@/components/ui/field";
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

              {state.status === "error" ? <p className="text-sm text-destructive">{state.message}</p> : null}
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
                <Item label="Roles you want" wide>
                  <Chips items={profile.targetRoles} tone="accent" />
                </Item>
                <Item label="Skills" wide>
                  <Chips items={profile.skills} tone="secondary" />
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
