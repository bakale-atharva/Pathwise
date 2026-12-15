import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Reachable before onboarding: the landing page, pricing, auth screens and
// onboarding itself. Everything else waits until onboarding is done.
const isPreOnboardingRoute = createRouteMatcher([
  "/",
  "/pricing(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/onboarding(.*)",
]);

const isAppRoute = createRouteMatcher([
  "/chat(.*)",
  "/matches(.*)",
  "/jobs(.*)",
  "/account(.*)",
  "/profile(.*)",
  "/onboarding(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const { isAuthenticated, sessionClaims, redirectToSignIn } = await auth();

  if (!isAuthenticated) {
    if (isAppRoute(req)) return redirectToSignIn({ returnBackUrl: req.url });
    return NextResponse.next();
  }

  // `metadata` is the user's public metadata, added to the session token in
  // Clerk (session claims). Onboarding sets `onboardingComplete: true`.
  if (!sessionClaims?.metadata?.onboardingComplete && !isPreOnboardingRoute(req)) {
    return NextResponse.redirect(new URL("/onboarding", req.url));
  }

  // Plan checks (`has()`) live in the pages and the agent channel, next to
  // what they protect.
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
