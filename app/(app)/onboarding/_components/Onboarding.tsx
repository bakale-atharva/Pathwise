"use client";

import { CreateOrganization, useSession } from "@clerk/nextjs";
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, Compass, Loader2 } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { inputClassName, textareaClassName } from "@/components/ui/field";
import {
  completeCandidateOnboarding,
  completeEmployerOnboarding,
  type OnboardingResult,
} from "../_actions";

type Step = "role" | "profile" | "organization" | "done";

const EASE = [0.22, 1, 0.36, 1] as const;

const TITLE = "text-3xl font-semibold tracking-tight";
const LEAD = "mt-3 text-sm leading-6 text-muted-foreground";

const slide = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
  transition: { duration: 0.35, ease: EASE },
} as const;

export function Onboarding({ firstName }: { readonly firstName: string | null }) {
  const router = useRouter();
  const { session } = useSession();
  const [step, setStep] = useState<Step>("role");
  const [role, setRole] = useState<"candidate" | "employer" | null>(null);
  const [hasAgent, setHasAgent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const steps: Step[] = role === "employer" ? ["role", "organization", "done"] : ["role", "profile", "done"];
  const index = steps.indexOf(step);

  async function finish(result: OnboardingResult, next: Step) {
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setHasAgent(result.hasAgent);
    // Mint a fresh session token so the proxy sees the new `metadata` claim
    // (onboarding done) before any navigation.
    await session?.reload();
    await session?.getToken({ skipCache: true });
    setStep(next);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-xl px-6 py-14">
        {/* Progress along the path */}
        <div className="mb-10 flex items-center gap-2" aria-label={`Step ${index + 1} of ${steps.length}`}>
          {steps.map((s, i) => (
            <div key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full bg-primary"
                initial={false}
                animate={{ width: i <= index ? "100%" : "0%" }}
                transition={{ duration: 0.5, ease: EASE }}
              />
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === "role" ? (
            <motion.section key="role" {...slide}>
              <h1 className={TITLE}>
                Welcome{firstName ? `, ${firstName}` : ""}. What brings you here?
              </h1>
              <p className={LEAD}>This shapes what Pathwise sets up for you. You can change it later.</p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <RoleCard
                  icon={Compass}
                  title="Find a job"
                  body="Get matched with roles, tailor your resume and track applications. No organization needed."
                  onClick={() => {
                    setRole("candidate");
                    setStep("profile");
                  }}
                />
                <RoleCard
                  icon={BriefcaseBusiness}
                  title="Hire"
                  body="Set up an optional organization to bring your team in. You can skip it."
                  disabled={pending}
                  onClick={() => {
                    setRole("employer");
                    startTransition(async () => finish(await completeEmployerOnboarding(), "organization"));
                  }}
                />
              </div>
              {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
            </motion.section>
          ) : null}

          {step === "profile" ? (
            <motion.section key="profile" {...slide}>
              <Button type="button" variant="ghost" size="sm" className="-ml-3 mb-6" onClick={() => setStep("role")}>
                <ArrowLeft /> Back
              </Button>
              <h1 className={TITLE}>Tell us where you&apos;re headed.</h1>
              <p className={LEAD}>The agent uses this to rank roles and tailor your applications.</p>

              <form
                className="mt-8 space-y-5 rounded-2xl border border-border bg-card p-6"
                action={(form) =>
                  startTransition(async () => finish(await completeCandidateOnboarding(form), "done"))
                }
              >
                <Field label="Headline" name="headline" placeholder="Frontend engineer focused on design systems" required />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Based in" name="location" placeholder="Pune, India" required />
                  <Field label="Years of experience" name="yearsExperience" type="number" min={0} max={60} defaultValue="2" required />
                </div>
                <Field label="Skills" name="skills" placeholder="React, TypeScript, Node.js" hint="Comma separated" required />
                <Field label="Roles you want" name="targetRoles" placeholder="Frontend Engineer, Full-stack Engineer" hint="Comma separated" required />
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Preferred locations" name="preferredLocations" placeholder="Bangalore, Remote" hint="Optional" />
                  <label className="block text-sm">
                    <span className="font-medium">Work style</span>
                    <select
                      name="remotePreference"
                      defaultValue="any"
                      className={inputClassName}
                    >
                      <option value="any">Open to anything</option>
                      <option value="remote">Remote</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="onsite">On-site</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm">
                  <span className="font-medium">About you</span>{" "}
                  <span className="text-muted-foreground">(optional)</span>
                  <textarea
                    name="summary"
                    rows={3}
                    maxLength={1000}
                    placeholder="A sentence or two about what you've done and what you want next."
                    className={textareaClassName}
                  />
                </label>

                {error ? <p className="text-sm text-destructive">{error}</p> : null}

                <Button type="submit" disabled={pending}>
                  {pending ? <Loader2 className="animate-spin" /> : null}
                  Save and continue <ArrowRight />
                </Button>
              </form>
            </motion.section>
          ) : null}

          {step === "organization" ? (
            <motion.section key="organization" {...slide}>
              <h1 className={TITLE}>Bring your team? (optional)</h1>
              <p className={LEAD}>
                An organization lets you invite teammates. You don&apos;t need one to use Pathwise, and you can
                create it later from the header.
              </p>
              <div className="mt-8">
                <CreateOrganization
                  skipInvitationScreen
                  afterCreateOrganizationUrl={hasAgent ? "/chat" : "/pricing"}
                />
              </div>
              <Button type="button" variant="ghost" size="sm" className="mt-6 -ml-3" onClick={() => setStep("done")}>
                Skip for now <ArrowRight />
              </Button>
            </motion.section>
          ) : null}

          {step === "done" ? (
            <motion.section key="done" {...slide} className="text-center">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent"
              >
                <Check className="size-7 text-accent-foreground" />
              </motion.div>
              <h1 className={`mt-6 ${TITLE}`}>You&apos;re on the path.</h1>
              <p className={`mx-auto max-w-md ${LEAD}`}>
                {hasAgent
                  ? "Your agent is ready. Ask it for your best matches to start."
                  : "Pro unlocks the AI agent that ranks matches, rewrites your resume and drafts cover letters."}
              </p>
              <Button
                type="button"
                className="mt-8"
                onClick={() => router.replace(hasAgent ? "/chat" : "/pricing")}
              >
                {hasAgent ? "Open the agent" : "See Pro"} <ArrowRight />
              </Button>
            </motion.section>
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

function RoleCard({
  icon: Icon,
  title,
  body,
  onClick,
  disabled,
}: {
  readonly icon: typeof Compass;
  readonly title: string;
  readonly body: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      className="group rounded-2xl border border-border bg-card p-6 text-left transition-colors hover:border-primary/50 hover:shadow-[0_0_0_4px_var(--accent)] disabled:opacity-60"
    >
      <div className="grid size-9 place-items-center rounded-xl bg-accent">
        <Icon className="size-4 text-accent-foreground" />
      </div>
      <p className="mt-5 text-sm font-semibold tracking-tight">{title}</p>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p>
    </motion.button>
  );
}

function Field({
  label,
  hint,
  ...input
}: { readonly label: string; readonly hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {hint ? <span className="text-muted-foreground"> ({hint.toLowerCase()})</span> : null}
      <input {...input} className={inputClassName} />
    </label>
  );
}
