import type { AuthFn } from "eve/channels/auth";

/**
 * Accepts browser requests from users signed in with Clerk who are on Pro.
 *
 * The chat runs on the app's own domain, so the browser sends Clerk's session
 * cookie with each /eve/v1/* request. This verifies it with Clerk's backend SDK.
 * Needs CLERK_SECRET_KEY (and NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) in the agent's
 * environment; withEve passes the app's env to the agent in development.
 */
export function clerkSession(): AuthFn<Request> {
  return async (request) => {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) return null;

    const { createClerkClient } = await import("@clerk/backend");
    const clerk = createClerkClient({
      secretKey,
      publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
    });

    // Optional: comma-separated origins allowed to send session tokens,
    // e.g. "https://pathwise.example.com". Recommended in production.
    const authorizedParties = process.env.CLERK_AUTHORIZED_PARTIES?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean);

    const state = await clerk.authenticateRequest(request, {
      ...(authorizedParties?.length ? { authorizedParties } : {}),
    });
    if (!state.isAuthenticated) return null;

    const auth = state.toAuth();
    // Only Pro users get the agent. `agent` is the Clerk Billing feature on
    // the `pro` plan; a signed-in free user is turned away here too, so the
    // agent can't be reached by calling /eve/v1/* directly.
    if (!auth.has({ feature: "agent" })) return null;

    const { userId, sessionId } = auth;
    return {
      authenticator: "clerk",
      principalId: userId,
      principalType: "user",
      attributes: { sessionId },
    };
  };
}
