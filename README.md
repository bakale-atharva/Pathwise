# Pathwise

Pathwise is an AI career assistant. Sign in to browse open jobs ranked by how well they fit you, track your applications, and keep a career profile. Pro adds the agent, which reviews your profile, suggests resume changes for a specific role and drafts cover letters grounded in your real experience. People hiring can create a team workspace and post their own job listings.

It runs entirely on free models: every model call goes to Groq's free plan or a free OpenRouter endpoint, and the code refuses anything that could be billed.

## How it works

```
Browser (/jobs, /chat, Clerk sign-in)
   │
   ▼
Next.js app ── withEve ──► eve agent (agent/)
                              │  tools call
                              ▼
                     Convex (convex/agentApi.ts, secret-gated)
                              │
                              ▼
          Database, vector index, keyword search, embeddings
                              │
                              ▼
                 OpenRouter free models (chat + embeddings)
```

- **Next.js** (`app/`) serves the landing page, Clerk sign-in/sign-up and the app: jobs, matches, skills, resumes, cover letters, applications, profile, the `/chat` agent and the `/team` workspace for employers.
- **eve** (`agent/`) runs the agent next to the app. `next.config.ts` wraps the app with `withEve`, which starts the agent and forwards `/eve/v1/*` to it.
- **Clerk** signs users in. The agent learns who the user is from the verified Clerk session, never from what the model sends.
- **Convex** (`convex/`) stores profiles, resumes, jobs, matches, applications, cover letters and resume suggestions, and does the matching.
- **Groq** (free plan) and **OpenRouter** (`:free` models) provide the chat models, with a fallback from one to the other; OpenRouter also provides the free embedding model.

### Job matching

Each open job gets a fit score from 0 to 100 for each candidate:

```
score = 0.6 × semantic similarity + 0.4 × skill score
```

- **Semantic similarity**: the profile (plus primary resume) and each job are embedded with `nvidia/nemotron-3.5-embed-1b:free`. A Convex vector index finds the jobs closest in meaning. The agent shows this as a similarity percentage.
- **Skill score**: rule-based fit on skills (weighted by level), years of experience and seniority, location and remote preference, and how close the title is to the candidate's target roles.

Matches are recomputed when the profile changes, and on demand with the `refresh_matches` tool.

## The agent's tools

| Tool | What it does |
|---|---|
| `get_profile` | The candidate's profile and list of resumes |
| `update_profile` | Changes profile fields (the agent confirms first), then recomputes matches |
| `get_resume` | Full content of a resume (the primary one by default) |
| `find_matching_jobs` | Best-fit jobs with score, similarity %, matched and missing skills |
| `find_similar_jobs` | Live semantic search, filterable by remote type and seniority |
| `search_jobs` | Keyword search over titles, skills, requirements and descriptions |
| `get_job` | Full job posting and company details |
| `refresh_matches` | Re-embeds and rescores everything for the candidate |
| `suggest_resume_change` | Saves a proposed resume edit as pending, for the user to accept |
| `list_resume_suggestions` | Pending suggestions for a resume |
| `save_cover_letter` | Saves a cover letter as a draft or final |
| `get_cover_letters` | Saved cover letters, for one job or all |
| `track_application` | Saves a job or updates where an application stands |
| `list_applications` | The candidate's applications, optionally by status |

The agent's behaviour (when to call what, never inventing experience, never showing raw ids) is in `agent/instructions.md`.

## Security

- The agent reaches Convex only through `convex/agentApi.ts`. Each action there checks a shared secret (`AGENT_API_SECRET`, compared in constant time) before doing anything.
- App pages call public Convex functions with the signed-in user's Clerk token. Each one reads the caller from that token and only touches their own data; none trusts a user id sent by the client.
- Employer listings (`convex/employerJobs.ts`) also need a second server-only secret, `EMPLOYER_API_SECRET`. The active organization comes from Clerk `auth()` on the server, never from the browser. Any member can post and edit; admins can open or close any listing, members only their own.
- Everything else in Convex is internal.
- The signed-in user comes from eve's Clerk route auth. Off production only, `PATHWISE_DEV_CLERK_USER_ID` can stand in for it when testing with the eve terminal UI.
- Secrets live in `.env.local` (git-ignored) and in Convex environment variables. Never commit them.

## No-billing guarantee

Two independent guards keep every model call free:

1. Every model id must end in `:free`, or the code throws before calling (`agent/lib/openrouter.ts`, `convex/embeddings.ts`).
2. Every request sends `provider.max_price = 0`, so OpenRouter refuses a request no free endpoint can serve instead of charging for it.

A free OpenRouter key allows 50 free requests a day (1,000 a day after a one-time $10 credit purchase). When the limit is reached, requests are refused until 00:00 UTC; nothing is charged.

## Getting started

### Prerequisites

- Node.js 26 and pnpm
- A [Convex](https://convex.dev) account
- A [Clerk](https://clerk.com) application
- A free [OpenRouter](https://openrouter.ai/settings/keys) key

### 1. Install

```bash
pnpm install
```

### 2. Environment

Copy `.env.example` to `.env.local` and fill it in. `pnpm run backend` fills in the Convex values the first time it runs.

Generate the agent secret and the employer secret, each a different random value, for example:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Convex functions don't read `.env.local`, so also set these on the Convex deployment:

```bash
pnpm exec convex env set CLERK_FRONTEND_API_URL <your Clerk Frontend API URL>
pnpm exec convex env set OPENROUTER_API_KEY <your OpenRouter key>
pnpm exec convex env set AGENT_API_SECRET <the same value as in .env.local>
pnpm exec convex env set EMPLOYER_API_SECRET <the same value as in .env.local>
```

Set both secrets before the first push: functions that read them refuse every call until they exist.

### 3. Run

Two terminals:

```bash
pnpm run backend    # convex dev: pushes functions and watches for changes
pnpm run frontend   # next dev: the app and the agent, on http://localhost:3000
```

Sign in and you land on `/jobs`. The agent is at `/chat` (Pro).

To talk to the agent in the terminal instead, run `pnpm run agent` (the eve dev UI). Set `PATHWISE_DEV_CLERK_USER_ID` in `.env.local` to your Clerk user id first, since the terminal UI has no Clerk session.

### 4. Seed demo data

The seed creates 8 fictional companies, 24 jobs and 3 candidates, and links the demo candidate to your Clerk user:

```bash
pnpm exec convex run seed:run '{"clerkUserId":"<your Clerk user id>"}'
```

Embeddings and match scores are computed right after. Add `"reset": true` to wipe and reseed. Running it again without `reset` does nothing.

To recompute embeddings by hand:

```bash
pnpm exec convex run embeddings:embedAll '{}'
```

## Scripts

| Script | Runs |
|---|---|
| `pnpm run frontend` | `next dev` (the app and the agent) |
| `pnpm run backend` | `convex dev` |
| `pnpm run agent` | `eve dev` terminal UI |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm lint` | ESLint |

## Project layout

```
app/                 Next.js routes: landing, sign-in/up, and the app under (app)/
                     (jobs, matches, skills, resume, letters, applications,
                     profile, chat, pricing, account, team)
agent/
  agent.ts           Model setup (free OpenRouter models only)
  instructions.md    The agent's behaviour
  channels/eve.ts    Route auth: Clerk session, Vercel OIDC, local dev
  tools/             One file per tool
  lib/               Convex client, caller identity, schemas, OpenRouter setup
convex/
  schema.ts          Tables and indexes
  agentApi.ts        Secret-gated actions the agent calls
  employerJobs.ts    Secret-gated job listings for employer workspaces
  embeddings.ts      Embedding, vector search and match computation
  lib/matching.ts    Rule-based skill score
  seed.ts, seedData.ts  Demo data
proxy.ts             Clerk middleware
```
