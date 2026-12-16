"use client";

import { useClerk } from "@clerk/nextjs";
import { Loader2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { safeReturnPath } from "@/lib/return-path";

/**
 * Leaves the active organization so `has()` reads the user's own (personal) plan again.
 * If that plan is Pro and `next` is a safe same-site path, go there (the page that
 * sent them to pricing); otherwise re-render where they are.
 */
export function SwitchToPersonalButton({
  next,
  size,
  children = "Switch to your personal account",
}: {
  readonly next?: string;
  readonly size?: React.ComponentProps<typeof Button>["size"];
  readonly children?: React.ReactNode;
}) {
  const clerk = useClerk();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size={size}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await clerk.setActive({ organization: null });
          const returnTo = safeReturnPath(next);
          // `agent` stands in for Pro (see lib/agent-access.ts); the session now holds the personal token.
          const isPro = Boolean(clerk.session?.checkAuthorization({ feature: "agent" }));
          if (returnTo && isPro) router.replace(returnTo);
          else router.refresh();
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <UserRound aria-hidden />}
      {children}
    </Button>
  );
}
