import { auth, currentUser } from "@clerk/nextjs/server";
import { io } from "next/cache";
import { redirect } from "next/navigation";

/**
 * Server-side access check for the employer pages under /team/jobs.
 *
 * Convex can't see the caller's active Clerk organization in its token, so
 * the server reads it here with Clerk's `auth()` (verified from the session)
 * and passes it to convex/employerJobs.ts together with EMPLOYER_API_SECRET,
 * alongside the user's own Convex token. Never pass an org id that came from
 * the browser into `caller`.
 */

/** What every employerJobs function takes from the server. */
export type EmployerCaller = { secret: string; orgId: string; orgRole: string };

type EmployerAllowed = {
  readonly ok: true;
  readonly caller: EmployerCaller;
  readonly token: string;
  readonly isAdmin: boolean;
};
type EmployerDenied<Reason extends string> = { readonly ok: false; readonly reason: Reason };

export type EmployerAccess = EmployerAllowed | EmployerDenied<"signed_out" | "not_employer" | "no_org">;

/**
 * The signed-in employer's active organization and Convex token, or why they
 * can't manage listings: not signed in, not an employer, or no active
 * organization.
 */
export async function employerAccess(): Promise<EmployerAccess> {
  // Convex's HTTP client isn't allowed during prerendering (see convex-server.ts).
  await io();
  const { userId, orgId, orgRole, sessionClaims, getToken } = await auth();
  if (!userId) return { ok: false, reason: "signed_out" };

  // The session token's copy of the role can lag a fresh change; ask Clerk then.
  const role = sessionClaims?.metadata?.role ?? (await currentUser())?.publicMetadata?.role;
  if (role !== "employer") return { ok: false, reason: "not_employer" };
  if (!orgId || !orgRole) return { ok: false, reason: "no_org" };

  const secret = process.env.EMPLOYER_API_SECRET?.trim();
  if (!secret) throw new Error("EMPLOYER_API_SECRET is not set.");
  const token = await getToken();
  if (!token) return { ok: false, reason: "signed_out" };

  return { ok: true, caller: { secret, orgId, orgRole }, token, isAdmin: orgRole === "org:admin" };
}

/** For pages: sends signed-out visitors to sign in, then gives the same answer as `employerAccess`. */
export async function employerPageAccess(): Promise<EmployerAllowed | EmployerDenied<"not_employer" | "no_org">> {
  await auth.protect();
  const access = await employerAccess();
  if (access.ok) return access;
  if (access.reason === "signed_out") redirect("/sign-in");
  return { ok: false, reason: access.reason };
}
