import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

/*
 * No auth gates here. Every page, Server Action and the agent channel checks
 * the session (and the Pro plan with `has()`) itself, next to the data it
 * protects, as Clerk recommends since deprecating createRouteMatcher().
 *
 * The one thing left is a convenience redirect: signed-in users who haven't
 * finished onboarding are sent there first. The pages still do their own checks.
 */

// Reachable before onboarding: the landing page, pricing, auth screens and
// onboarding itself.
const PRE_ONBOARDING_PREFIXES = ["/pricing", "/sign-in", "/sign-up", "/onboarding"];

function isPreOnboardingPath(pathname: string) {
  return (
    pathname === "/" ||
    PRE_ONBOARDING_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

export default clerkMiddleware(async (auth, req) => {
  const { isAuthenticated, sessionClaims } = await auth();

  // `metadata` is the user's public metadata, added to the session token in
  // Clerk (session claims). Onboarding sets `onboardingComplete: true`.
  if (
    isAuthenticated &&
    !sessionClaims?.metadata?.onboardingComplete &&
    !isPreOnboardingPath(req.nextUrl.pathname)
  ) {
    return NextResponse.redirect(new URL("/onboarding", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Skip Next.js internals, static files, and eve's routes. eve's routes
    // (/eve/v1/*, and workflow webhooks under /.well-known/workflow/) are
    // guarded by eve's own channel auth in agent/channels/eve.ts, which checks
    // the Clerk session and the Pro `agent` feature itself; health and
    // callback routes must stay reachable.
    "/((?!_next|eve/|\\.well-known/workflow/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
