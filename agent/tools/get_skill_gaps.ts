import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { asCaller, callAgentApi } from "../lib/pathwise";

export default defineTool({
  description:
    "The candidate's skill gaps: skills their top 20 job matches and the open roles matching their target roles ask for that they don't have (`missing`) or have below the level the role's seniority implies (`below`: intern/junior = beginner, mid = intermediate, senior = advanced, lead = expert). Biggest gap first. Each gap has `roleCount` (roles asking for it), `unlocks` (roles where it is the only gap), `relatedYouHave` (skills they already have that those roles pair with it) and example roles. Use it when they ask what to learn, why they don't fit a role, or how to close a gap. Then give a short, practical plan for the top one to three gaps: what to learn first, building on `relatedYouHave`, a small project that proves the skill, and how to show it on their profile and resume. Suggest free resources (official docs, free courses) and don't invent links. Their skills page at /skills shows the full list.",
  inputSchema: z.object({}),
  execute: (_input, ctx) =>
    asCaller(ctx, async (caller) => {
      const report = await callAgentApi(api.agentApi.skillGaps, { ...caller });
      return {
        ...report,
        gaps: report.gaps.map((g) => ({
          ...g,
          examples: g.examples.map((e) => `${e.title}${e.company ? ` at ${e.company}` : ""}`),
        })),
      };
    }),
});
