import { Suspense } from "react";
import { AppHeader } from "@/components/app/AppHeader";
import { PathwiseLogo } from "@/components/brand/PathwiseLogo";

/** Signed-in pages share the app header. The landing page has its own nav. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* AppHeader reads the URL (usePathname), which only exists at request
          time, so it streams in behind a same-height placeholder. */}
      <Suspense fallback={<HeaderFallback />}>
        <AppHeader />
      </Suspense>
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}

function HeaderFallback() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 max-w-6xl items-center px-6">
        <PathwiseLogo />
      </div>
    </header>
  );
}
