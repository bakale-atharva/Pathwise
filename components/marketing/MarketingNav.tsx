"use client";

import { SignInButton, useAuth } from "@clerk/nextjs";
import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";
import { Button } from "@/components/ui/button";
import { useIsHydrated } from "./useIsHydrated";

const LINK =
  "inline-flex h-9 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";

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
        className="absolute inset-0 border-b border-border bg-background/85 backdrop-blur"
      />
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-6">
          <PathwiseLogo />
          <nav className="hidden items-center gap-1 sm:flex">
            <a href="#how" className={LINK}>
              How it works
            </a>
            <a href="#features" className={LINK}>
              Features
            </a>
            <Link href="/pricing" className={LINK}>
              Pricing
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Button asChild size="sm">
              <Link href="/jobs">Open Pathwise</Link>
            </Button>
          ) : (
            <>
              <SignInButton>
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </SignInButton>
              <Button asChild size="sm">
                <Link href="/sign-up">Start free</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
