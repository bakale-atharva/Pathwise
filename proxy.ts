import { clerkMiddleware } from "@clerk/nextjs/server";

// Auth checks live in each page (auth.protect()), per Clerk's guidance.
export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals, static files, and eve's routes. eve's routes
    // (/eve/v1/*, and workflow webhooks under /.well-known/workflow/) are
    // guarded by eve's own channel auth in agent/channels/eve.ts, which checks
    // the Clerk session itself; health and callback routes must stay reachable.
    "/((?!_next|eve/|\\.well-known/workflow/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
