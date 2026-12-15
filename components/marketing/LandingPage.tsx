"use client";

import { useAuth } from "@clerk/nextjs";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  FileText,
  Gauge,
  MessageSquareText,
  PenLine,
  Route,
  UserRound,
} from "lucide-react";
import { MotionConfig, motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { AgentPreview } from "./AgentPreview";
import { MarketingFooter } from "./MarketingFooter";
import { MarketingNav } from "./MarketingNav";
import { useIsHydrated } from "./useIsHydrated";

const EASE = [0.22, 1, 0.36, 1] as const;

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.6, ease: EASE },
} as const;

export function LandingPage() {
  const hydrated = useIsHydrated();
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = hydrated && isLoaded && isSignedIn;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground">
        <MarketingNav />
        <main>
          <Hero signedIn={Boolean(signedIn)} />
          <HowItWorks />
          <Features />
          <PricingTeaser signedIn={Boolean(signedIn)} />
        </main>
        <MarketingFooter />
      </div>
    </MotionConfig>
  );
}

function Hero({ signedIn }: { readonly signedIn: boolean }) {
  const words = ["Find", "the", "work", "that", "fits", "you."];
  return (
    <section className="relative overflow-hidden">
      {/* Dotted trail drawn across the hero */}
      <svg aria-hidden viewBox="0 0 1200 600" className="pointer-events-none absolute inset-0 -z-0 h-full w-full text-line">
        <motion.path
          d="M -20 520 C 260 520, 300 300, 560 320 S 900 120, 1240 80"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeDasharray="2 12"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
        />
      </svg>

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-12 lg:pt-24">
        <div className="lg:col-span-6">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted"
          >
            <Route className="size-3.5 text-trail" /> Your AI career agent
          </motion.p>

          <h1 className="font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            {words.map((word, i) => (
              <motion.span
                key={word}
                initial={{ opacity: 0, y: 28, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.6, ease: EASE }}
                className={`mr-[0.22em] inline-block ${word === "fits" ? "italic text-trail" : ""}`}
              >
                {word}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6, ease: EASE }}
            className="mt-6 max-w-lg text-lg leading-relaxed text-muted"
          >
            Pathwise reads your profile, ranks open roles by how well they actually fit, rewrites
            your resume for each one and drafts the cover letter, so you only spend time on
            applications worth sending.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.6, ease: EASE }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              href={signedIn ? "/chat" : "/sign-up"}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-medium text-background transition-transform hover:-translate-y-0.5"
            >
              {signedIn ? "Open Pathwise" : "Start free"}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#how"
              className="inline-flex h-12 items-center rounded-full border border-line px-6 text-sm font-medium transition-colors hover:bg-surface"
            >
              See how it works
            </a>
          </motion.div>

          <motion.ul
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1, duration: 0.6 }}
            className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted"
          >
            {["No organization needed", "Free to start", "Cancel Pro anytime"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-moss" /> {t}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30, rotate: 1.5 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ delay: 0.35, duration: 0.9, ease: EASE }}
          className="lg:col-span-6"
        >
          <AgentPreview />
        </motion.div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    icon: UserRound,
    title: "Tell it where you're headed",
    body: "A two-minute onboarding captures your skills, experience, target roles and how you like to work.",
  },
  {
    icon: Gauge,
    title: "Get ranked matches",
    body: "Every open role is scored on meaning and on hard fit (skills, seniority, location), with the reasons shown.",
  },
  {
    icon: PenLine,
    title: "Apply with a tailored kit",
    body: "The agent rewrites resume lines for the role, drafts a cover letter and tracks where each application stands.",
  },
];

function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 80%", "end 60%"] });
  const progress = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section id="how" className="scroll-mt-20 border-y border-line bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="text-sm font-medium text-trail">How it works</p>
          <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Three stops from profile to offer.</h2>
        </motion.div>

        <div ref={ref} className="relative mt-14 grid gap-10 md:grid-cols-3">
          {/* The path filling in as you scroll */}
          <div aria-hidden className="absolute left-0 right-0 top-6 hidden h-0.5 bg-line md:block">
            <motion.div style={{ scaleX: progress }} className="h-full origin-left bg-trail" />
          </div>

          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              {...reveal}
              transition={{ ...reveal.transition, delay: i * 0.12 }}
              className="relative"
            >
              <div className="relative z-10 grid size-12 place-items-center rounded-full border border-line bg-background">
                <step.icon className="size-5 text-trail" />
              </div>
              <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Step {i + 1}</p>
              <h3 className="mt-1 text-xl font-semibold">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FEATURES = [
  { icon: Gauge, title: "Fit scores you can read", body: "A blended score from semantic similarity and explicit skill overlap, plus the skills you're missing." },
  { icon: FileText, title: "Resume suggestions per role", body: "Line-level rewrites you accept or reject, tied to the job that prompted them." },
  { icon: PenLine, title: "Cover letters in your voice", body: "Drafts grounded in your real experience, saved next to the job, editable before you send." },
  { icon: BriefcaseBusiness, title: "Application tracker", body: "Saved, applied, interviewing, offer: one list, updated just by telling the agent." },
  { icon: MessageSquareText, title: "Just ask", body: "\"What should I apply to this week?\" The agent answers with your data, not generic advice." },
  { icon: Route, title: "Built for job seekers", body: "No workspace or organization to set up. Hiring? Teams are there when you want them." },
];

function Features() {
  return (
    <section id="features" className="scroll-mt-20">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="text-sm font-medium text-trail">Features</p>
          <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
            Everything a good career coach would do, <span className="italic">on demand.</span>
          </h2>
        </motion.div>

        <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              {...reveal}
              transition={{ ...reveal.transition, delay: (i % 3) * 0.08 }}
              whileHover={{ y: -3 }}
              className="group bg-surface p-7"
            >
              <f.icon className="size-6 text-moss transition-colors group-hover:text-trail" />
              <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 leading-relaxed text-muted">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PricingTeaser({ signedIn }: { readonly signedIn: boolean }) {
  const free = ["Guided onboarding", "Your Pathwise career profile", "Optional team workspace if you're hiring"];
  const pro = ["Everything in Free", "The Pathwise AI agent", "Ranked matches with reasons", "Resume rewrites and cover letters"];

  return (
    <section id="pricing" className="scroll-mt-20 border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-trail">Pricing</p>
          <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">Start free. Bring in the agent when you&apos;re ready.</h2>
        </motion.div>

        <div className="mx-auto mt-14 grid max-w-4xl gap-6 md:grid-cols-2">
          <motion.div {...reveal} className="rounded-3xl border border-line bg-background p-8">
            <h3 className="text-lg font-semibold">Free</h3>
            <p className="mt-2 font-display text-5xl">$0</p>
            <ul className="mt-6 space-y-3 text-sm">
              {free.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-moss" /> {f}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            {...reveal}
            transition={{ ...reveal.transition, delay: 0.1 }}
            className="relative rounded-3xl border border-ink bg-ink p-8 text-background"
          >
            <span className="absolute right-6 top-6 rounded-full bg-trail px-2.5 py-0.5 text-xs font-semibold text-white">
              Unlocks the agent
            </span>
            <h3 className="text-lg font-semibold">Pro</h3>
            <p className="mt-2 font-display text-5xl">
              $12<span className="font-sans text-base opacity-70">/month</span>
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {pro.map((f) => (
                <li key={f} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-trail" /> {f}
                </li>
              ))}
            </ul>
            <Link
              href={signedIn ? "/pricing" : "/sign-up"}
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-background px-5 text-sm font-medium text-foreground transition-transform hover:-translate-y-0.5"
            >
              {signedIn ? "Upgrade to Pro" : "Start free, upgrade anytime"} <ArrowRight className="size-4" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
