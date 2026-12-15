"use client";

import {
  OrganizationSwitcher,
  Show,
  SignInButton,
  useAuth,
  useClerk,
  UserButton,
  useSession,
  useUser,
} from "@clerk/nextjs";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";

/** Header for app pages (chat, pricing, account, profile, onboarding). */
export function AppHeader() {
  const { isLoaded, isSignedIn, has } = useAuth();
  const { user } = useUser();
  const isPro = isLoaded && Boolean(has?.({ feature: "agent" }));
  // Organizations are only for people hiring; job seekers never see them.
  const isEmployer = user?.publicMetadata?.role === "employer";

  usePersonalAccountForCandidates(Boolean(isLoaded && isSignedIn && user && !isEmployer));
  useFreshEntitlements(Boolean(isLoaded && isSignedIn), isPro);

  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b border-line px-6">
      <PathwiseLogo />
      <nav className="flex items-center gap-4 text-sm font-medium">
        <Show when="signed-out">
          <Link href="/pricing" className="text-muted hover:text-foreground">
            Pricing
          </Link>
          <SignInButton>
            <button className="rounded-full bg-ink px-4 py-2 text-background">Sign in</button>
          </SignInButton>
        </Show>
        <Show when="signed-in">
          {isLoaded && !isPro ? (
            <Link
              href="/pricing"
              className="rounded-full bg-trail px-3 py-1.5 text-white transition-opacity hover:opacity-90"
            >
              Upgrade to Pro
            </Link>
          ) : null}
          <Link href="/matches" className="text-muted hover:text-foreground">
            Matches
          </Link>
          <Link href="/chat" className="text-muted hover:text-foreground">
            Agent
          </Link>
          <Link href="/profile" className="text-muted hover:text-foreground">
            Profile
          </Link>
          <Link href="/account" className="text-muted hover:text-foreground">
            Account
          </Link>
          {isEmployer ? <OrganizationSwitcher hidePersonal={false} /> : null}
          <UserButton />
        </Show>
      </nav>
    </header>
  );
}

/**
 * Pro is billed to the user. While an organization is active, Clerk fills the
 * token's plan/feature claims from the organization instead, so `has()` stops
 * seeing the user's Pro plan. Job seekers never need an organization, so keep
 * them on their personal account.
 */
function usePersonalAccountForCandidates(isCandidate: boolean) {
  const { orgId } = useAuth();
  const { setActive } = useClerk();
  useEffect(() => {
    if (isCandidate && orgId) void setActive({ organization: null });
  }, [isCandidate, orgId, setActive]);
}

/**
 * Plans and features live in the session token, which isn't re-minted the
 * moment a checkout finishes. While the token says "not Pro", fetch a fresh one
 * on each page so a new subscription shows up right away, then re-run the
 * server's `has()` checks. Coming back to /pricing as a fresh Pro user means
 * the checkout just finished, so go on to the agent.
 */
function useFreshEntitlements(signedIn: boolean, isPro: boolean) {
  const { session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const checked = useRef<string | null>(null);
  const wasPro = useRef(isPro);

  useEffect(() => {
    if (!signedIn || isPro || !session || checked.current === pathname) return;
    checked.current = pathname;
    void session.getToken({ skipCache: true });
  }, [signedIn, isPro, session, pathname]);

  useEffect(() => {
    if (isPro && !wasPro.current) {
      if (pathname.startsWith("/pricing")) router.replace("/chat");
      else router.refresh();
    }
    wasPro.current = isPro;
  }, [isPro, pathname, router]);
}
