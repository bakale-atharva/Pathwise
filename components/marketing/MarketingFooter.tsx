import Link from "next/link";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PathwiseLogo />
          <p className="mt-2 text-xs text-muted-foreground">
            A demo of an AI career agent. Job listings shown are sample data.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
          <a href="#features" className="transition-colors hover:text-foreground">Features</a>
          <Link href="/pricing" className="transition-colors hover:text-foreground">Pricing</Link>
          <Link href="/sign-in" className="transition-colors hover:text-foreground">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
