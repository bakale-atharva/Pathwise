import { ConvexHttpClient } from "convex/browser";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";

type AgentAction = FunctionReference<"action", "public">;

/** The parts of eve's tool context these helpers read. */
type ToolCtx = {
  readonly session: {
    readonly auth: {
      readonly current: {
        readonly authenticator: string;
        readonly principalId: string;
        readonly principalType: string;
      } | null;
    };
  };
};

let client: ConvexHttpClient | undefined;

function convex(): ConvexHttpClient {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) throw new Error("NEXT_PUBLIC_CONVEX_URL is not set.");
  client ??= new ConvexHttpClient(url);
  return client;
}

/**
 * The Clerk user id of the person on this turn, from eve's verified route auth
 * (never from model input). Off production, `PATHWISE_DEV_CLERK_USER_ID` stands
 * in for sessions without a Clerk user, such as the `eve dev` TUI.
 */
export function callerClerkId(ctx: ToolCtx): string | null {
  const caller = ctx.session.auth.current;
  if (caller?.authenticator === "clerk" && caller.principalType === "user") {
    return caller.principalId;
  }
  if (process.env.NODE_ENV !== "production") {
    return process.env.PATHWISE_DEV_CLERK_USER_ID || null;
  }
  return null;
}

/** Proof the agent may call agentApi: the shared secret. */
export type AgentAuth = { secret: string };
/** The shared secret plus the signed-in user, as every per-user agentApi call takes. */
export type Caller = AgentAuth & { clerkUserId: string };

function agentAuth(): AgentAuth {
  const secret = process.env.AGENT_API_SECRET;
  if (!secret) throw new Error("AGENT_API_SECRET is not set.");
  return { secret };
}

/** Calls a Convex agentApi action. `args` must include the secret (from `asCaller`/`safely`). */
export async function callAgentApi<F extends AgentAction>(
  fn: F,
  args: FunctionArgs<F>,
): Promise<FunctionReturnType<F>> {
  return await convex().action(fn, args);
}

export type ToolError = { error: string };

/**
 * Runs a tool body for the signed-in user. Returns `{ error }` instead of
 * throwing, so the model can tell the user what went wrong.
 */
export async function asCaller<T>(
  ctx: ToolCtx,
  run: (caller: Caller) => Promise<T>,
): Promise<T | ToolError> {
  const clerkUserId = callerClerkId(ctx);
  if (!clerkUserId) {
    return { error: "The user isn't signed in, so their Pathwise data isn't available." };
  }
  try {
    return await run({ ...agentAuth(), clerkUserId });
  } catch (err) {
    return { error: describeError(err) };
  }
}

/** Runs a tool body that doesn't need the caller's identity. */
export async function safely<T>(run: (auth: AgentAuth) => Promise<T>): Promise<T | ToolError> {
  try {
    return await run(agentAuth());
  } catch (err) {
    return { error: describeError(err) };
  }
}

function describeError(err: unknown): string {
  if (err instanceof ConvexError) return String(err.data);
  const message = err instanceof Error ? err.message : String(err);
  // Surface the readable part of a Convex server error, drop request ids and traces.
  const match = message.match(/Uncaught (?:Convex)?Error: ([^\n]+)/);
  return match ? match[1] : "Something went wrong while reading Pathwise data.";
}
