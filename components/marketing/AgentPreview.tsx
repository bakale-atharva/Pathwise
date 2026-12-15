"use client";

import { Check, FileText, Search, Sparkles } from "lucide-react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/**
 * A scripted, looping demo of the agent at work. Static data, no backend:
 * the visitor asks for roles, the agent searches, match cards land with their
 * fit scores filling in, then a resume tweak is suggested.
 */

const PROMPT = "Find me remote frontend roles that fit my React + TypeScript background.";

const MATCHES = [
  { company: "Northwind Labs", role: "Senior Frontend Engineer", place: "Remote · EU", score: 92, skills: ["React", "TypeScript", "Design systems"] },
  { company: "Halcyon Health", role: "Product Engineer, Web", place: "Remote · Global", score: 86, skills: ["Next.js", "Testing"] },
  { company: "Ledgerline", role: "Frontend Engineer II", place: "Hybrid · Berlin", score: 78, skills: ["React", "GraphQL"] },
];

// Beats of the script, in ms from the start of each loop.
const BEATS = { typing: 0, searching: 2200, matches: 3400, suggestion: 6400, end: 11000 };
type Beat = keyof typeof BEATS;

/** Current beat, plus a loop counter so per-loop animations restart cleanly. */
function useScript(): { beat: Beat; loop: number } {
  const [state, setState] = useState<{ beat: Beat; loop: number }>({ beat: "typing", loop: 0 });
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = () => {
      timers.forEach(clearTimeout);
      timers = (Object.keys(BEATS) as Beat[])
        .filter((name) => name !== "typing")
        .map((name) =>
          setTimeout(() => {
            if (name === "end") {
              setState((s) => ({ beat: "typing", loop: s.loop + 1 }));
              schedule();
            } else {
              setState((s) => ({ ...s, beat: name }));
            }
          }, BEATS[name]),
        );
    };
    schedule();
    return () => timers.forEach(clearTimeout);
  }, []);
  return state;
}

function TypedText({ text }: { readonly text: string }) {
  const reduced = useReducedMotion();
  const [count, setCount] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (reduced) return;
    const controls = animate(0, text.length, {
      duration: 1.6,
      ease: "linear",
      onUpdate: (v) => setCount(Math.round(v)),
    });
    return () => controls.stop();
  }, [text, reduced]);
  return (
    <>
      {text.slice(0, count)}
      {count < text.length ? <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-current" /> : null}
    </>
  );
}

function ScoreRing({ score, delay }: { readonly score: number; readonly delay: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const controls = animate(0, score, {
      duration: 1.1,
      delay,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [score, delay]);

  const r = 16;
  return (
    <div className="relative grid size-11 shrink-0 place-items-center">
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} stroke="var(--muted)" strokeWidth="4" fill="none" />
        <motion.circle
          cx="20"
          cy="20"
          r={r}
          stroke="var(--success)"
          strokeWidth="4"
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: score / 100 }}
          transition={{ duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <span className="text-[11px] font-semibold tabular-nums">{shown}%</span>
    </div>
  );
}

export function AgentPreview() {
  const { beat, loop } = useScript();
  const after = (b: Beat) => BEATS[beat] >= BEATS[b];

  return (
    <div className="relative">
      {/* Soft violet glow behind the window */}
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-primary/20 via-transparent to-primary/10 blur-2xl" />

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_30px_80px_-30px_rgba(76,29,149,0.35)]">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            Pathwise agent
          </div>
          <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">
            Pro
          </span>
        </div>

        <div className="flex min-h-[25rem] flex-col gap-3 p-5 text-sm">
          {/* The visitor's request */}
          <div className="ml-auto max-w-[85%] rounded-2xl bg-primary px-4 py-2.5 leading-6 text-primary-foreground">
            <TypedText key={loop} text={PROMPT} />
          </div>

          <AnimatePresence>
            {after("searching") ? (
              <motion.div
                key="tool"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex w-fit items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground"
              >
                {after("matches") ? <Check className="size-3.5 text-success" /> : <Search className="size-3.5 animate-pulse" />}
                {after("matches") ? "Searched 1,240 open roles" : "Searching roles that match your profile…"}
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {after("matches")
                ? MATCHES.map((m, i) => (
                    <motion.div
                      key={m.company}
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.25, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-sm"
                    >
                      <ScoreRing score={m.score} delay={0.2 + i * 0.25} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold leading-5">{m.role}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {m.company} · {m.place}
                        </p>
                      </div>
                      <div className="hidden gap-1 sm:flex">
                        {m.skills.slice(0, 2).map((s) => (
                          <span key={s} className="rounded-md bg-success-soft px-1.5 py-0.5 text-[11px] font-medium text-success">
                            {s}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  ))
                : null}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {after("suggestion") ? (
              <motion.div
                key="suggest"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="mr-auto max-w-[92%] rounded-2xl bg-muted p-3"
              >
                <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-primary">
                  <Sparkles className="size-3.5" /> Resume tweak for Northwind Labs
                </p>
                <p className="flex gap-2 text-xs leading-5">
                  <FileText className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  <span>
                    <span className="text-muted-foreground line-through decoration-destructive/60">Built UI components.</span>{" "}
                    <span className="rounded bg-success-soft px-1 text-success">
                      Led a 40-component React design system adopted by 6 product teams.
                    </span>
                  </span>
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
