import { auth } from "@clerk/nextjs/server";
import { io } from "next/cache";

/**
 * Options for `fetchQuery` / `fetchAction` from a Server Component: the
 * signed-in user's Clerk token for Convex.
 *
 * Awaits `io()` first: Convex's HTTP client calls `Math.random()` when it is
 * created, which Cache Components rejects during prerendering. After `io()`
 * the Convex call only ever runs at request time.
 */
export async function convexAuth(): Promise<{ token?: string }> {
  await io();
  const token = await (await auth()).getToken();
  return { token: token ?? undefined };
}
