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
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { SwitchToPersonalButton } from "@/components/app/SwitchToPersonalButton";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";
import { Button } from "@/components/ui/button";
import { safeReturnPath } from "@/lib/return-path";
import { cn } from "@/lib/utils";

/** Header for app pages (chat, pricing, account, profile, onboarding). */
export function AppHeader() {
  const { isLoaded, isSignedIn, has, orgId } = useAuth();
  const { user } = useUser();
  const isPro = isLoaded && Boolean(has?.({ feature: "agent" }));
  // Organizations are only for people hiring; job seekers never see them.
  const isEmployer = user?.publicMetadata?.role === "employer";
  const links = isEmployer ? [TEAM_LINK, ...APP_LINKS] : APP_LINKS;

  usePersonalAccountForCandidates(Boolean(isLoaded && isSignedIn && user && !isEmployer));
  useFreshEntitlements(Boolean(isLoaded && isSignedIn), isPro);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-6">
        <div className="flex items-center gap-6">
          <PathwiseLogo />
          <Show when="signed-in">
            <nav className="hidden items-center gap-1 sm:flex">
              {links.map((link) => (
                <NavLink key={link.href} href={link.href}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </Show>
        </div>
        <div className="flex items-center gap-2">
          <Show when="signed-out">
            <NavLink href="/pricing">Pricing</NavLink>
            <SignInButton>
              <Button size="sm">Sign in</Button>
            </SignInButton>
          </Show>
          <Show when="signed-in">
            {isLoaded && !isPro && orgId ? (
              // In a workspace, Clerk reads the org's (unbilled) plan, so even a Pro user
              // looks free here. Pro is on the personal account: switch, don't upsell.
              <SwitchToPersonalButton size="sm">Use Pro</SwitchToPersonalButton>
            ) : isLoaded && !isPro ? (
              <Button asChild size="sm">
                <Link href="/pricing">
                  <Sparkles aria-hidden />
                  Upgrade to Pro
                </Link>
              </Button>
            ) : null}
            {isEmployer ? <OrganizationSwitcher hidePersonal={false} /> : null}
            <UserButton />
          </Show>
        </div>
      </div>
      {/* Small screens: the app links scroll in a row under the bar. */}
      <Show when="signed-in">
        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 sm:hidden">
          {links.map((link) => (
            <NavLink key={link.href} href={link.href}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </Show>
    </header>
  );
}

const APP_LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/matches", label: "Matches" },
  { href: "/skills", label: "Skills" },
  { href: "/resume", label: "Resume" },
  { href: "/letters", label: "Letters" },
  { href: "/applications", label: "Applications" },
  { href: "/chat", label: "Agent" },
  { href: "/profile", label: "Profile" },
  { href: "/account", label: "Account" },
] as const;

/** The hiring workspace; only employers see it. */
const TEAM_LINK = { href: "/team", label: "Team" } as const;

/** Muted nav link; the current section gets a soft violet pill. */
function NavLink({ href, children }: { readonly href: string; readonly children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-full px-3 text-sm font-medium transition-colors",
        active
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </Link>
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
 * server's `has()` checks. Becoming Pro on /pricing means the checkout just
 * finished (or the user switched from a workspace to their personal account),
 * so go back to the page in `?next=` if there is a safe one, else the agent.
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
      if (pathname.startsWith("/pricing")) {
        // Read in the effect (not useSearchParams) so the header needs no Suspense boundary.
        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(safeReturnPath(next) ?? "/chat");
      }
      else router.refresh();
    }
    wasPro.current = isPro;
  }, [isPro, pathname, router]);
}
