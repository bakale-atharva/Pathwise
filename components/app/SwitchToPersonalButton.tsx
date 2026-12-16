"use client";

import { useClerk } from "@clerk/nextjs";
import { Loader2, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

/** Leaves the active organization so `has()` reads the user's own (personal) plan again. */
export function SwitchToPersonalButton() {
  const { setActive } = useClerk();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setActive({ organization: null });
          router.refresh();
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : <UserRound aria-hidden />}
      Switch to your personal account
    </Button>
  );
}
