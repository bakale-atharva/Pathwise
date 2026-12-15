import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AGENT_FEATURE } from "@/lib/agent-access";
import { signerName } from "@/lib/signer-name";

/** The signed-in Pro user's letter and profile, or a Response to return instead. */
export async function letterForExport(letterId: string) {
  const { isAuthenticated, has, getToken } = await auth();
  if (!isAuthenticated) return new Response("Sign in to download your letter.", { status: 401 });
  if (!has({ feature: AGENT_FEATURE })) return new Response("Cover letters are part of Pro.", { status: 403 });

  const opts = { token: (await getToken()) ?? undefined };
  const [data, user] = await Promise.all([
    fetchQuery(api.coverLetters.one, { coverLetterId: letterId as Id<"coverLetters"> }, opts).catch(() => null),
    fetchQuery(api.users.current, {}, opts),
  ]);
  if (!data || !user) return new Response("Cover letter not found.", { status: 404 });

  const name = await signerName(user.name);
  const filename =
    `${name} - Cover letter${data.company ? ` - ${data.company}` : ""}`.replace(/[^\w\- ]+/g, "").trim() ||
    "Cover letter";
  return { ...data, user: { ...user, name }, filename };
}
