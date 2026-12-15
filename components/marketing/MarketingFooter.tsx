import Link from "next/link";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <PathwiseLogo />
          <p className="mt-2 text-sm text-muted">A demo of an AI career agent. Job listings shown are sample data.</p>
        </div>
        <nav className="flex gap-6 text-sm text-muted">
          <a href="#how" className="hover:text-foreground">How it works</a>
          <a href="#features" className="hover:text-foreground">Features</a>
          <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
          <Link href="/sign-in" className="hover:text-foreground">Sign in</Link>
        </nav>
      </div>
    </footer>
  );
}
