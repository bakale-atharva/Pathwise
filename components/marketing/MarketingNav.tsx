"use client";

import { SignInButton, useAuth } from "@clerk/nextjs";
import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";
import { useIsHydrated } from "./useIsHydrated";

export function MarketingNav() {
  const hydrated = useIsHydrated();
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = hydrated && isLoaded && isSignedIn;

  // The bar picks up a backdrop once you scroll past the hero's top edge.
  const { scrollY } = useScroll();
  const backdrop = useTransform(scrollY, [0, 80], [0, 1]);

  return (
    <header className="sticky top-0 z-40">
      <motion.div
        aria-hidden
        style={{ opacity: backdrop }}
        className="absolute inset-0 border-b border-line bg-background/85 backdrop-blur"
      />
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <PathwiseLogo />
        <nav className="flex items-center gap-6 text-sm font-medium">
          <a href="#how" className="hidden text-muted hover:text-foreground sm:inline">
            How it works
          </a>
          <a href="#features" className="hidden text-muted hover:text-foreground sm:inline">
            Features
          </a>
          <Link href="/pricing" className="text-muted hover:text-foreground">
            Pricing
          </Link>
          {signedIn ? (
            <Link
              href="/chat"
              className="rounded-full bg-ink px-4 py-2 text-background transition-transform hover:-translate-y-px"
            >
              Open Pathwise
            </Link>
          ) : (
            <>
              <SignInButton>
                <button className="text-muted hover:text-foreground">Sign in</button>
              </SignInButton>
              <Link
                href="/sign-up"
                className="rounded-full bg-ink px-4 py-2 text-background transition-transform hover:-translate-y-px"
              >
                Start free
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
