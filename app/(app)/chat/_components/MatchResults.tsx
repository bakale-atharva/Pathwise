import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { z } from "zod";
import { MatchCard, type MatchCardData } from "@/components/matches/MatchCard";
import { REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";

/** The agent tool whose results render as match cards. */
export const MATCH_TOOL = "find_matching_jobs";

const toolMatch = z.object({
  jobId: z.string(),
  title: z.string(),
  company: z.string().nullable(),
  location: z.string(),
  remoteType: z.enum(Object.keys(REMOTE_LABELS) as [keyof typeof REMOTE_LABELS]),
  seniority: z.enum(Object.keys(SENIORITY_LABELS) as [keyof typeof SENIORITY_LABELS]),
  salary: z.string().nullable(),
  score: z.number(),
  similarityPercent: z.number().nullable(),
  skillScore: z.number(),
  matchedSkills: z.array(z.string()),
  missingSkills: z.array(z.string()),
  reasons: z.array(z.string()),
});

const SHOWN = 5;

/**
 * Reads a `find_matching_jobs` result as card data, or null when the output
 * doesn't have the expected shape (the chat then shows its plain tool line).
 */
export function parseMatchOutput(output: unknown): MatchCardData[] | null {
  const parsed = z.array(toolMatch).safeParse(output);
  if (!parsed.success) return null;
  return parsed.data.map(({ similarityPercent, ...m }) => ({ ...m, semanticScore: similarityPercent }));
}

/** The agent's matches, as compact cards with a link to the full list. */
export function MatchResults({ cards }: { readonly cards: readonly MatchCardData[] }) {
  if (cards.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No matches yet: they appear once your profile is scored.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {cards.slice(0, SHOWN).map((card) => (
        <MatchCard key={card.jobId} match={card} compact />
      ))}
      <Link
        href="/matches"
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        {cards.length > SHOWN ? `See all ${cards.length} matches` : "Open your matches"}
        <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}
