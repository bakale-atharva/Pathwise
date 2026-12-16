import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { type Completeness, PRICING_HREF } from "@/lib/profile-completeness";

const MAX_PROMPTS = 4;

/**
 * The completeness ring and the few missing things that matter most. Free users
 * also see the Pro-only items apart, as upsells that don't count toward the ring.
 */
export function ProfileCompleteness({ completeness }: { readonly completeness: Completeness }) {
  const { percent, items, missing, upsells } = completeness;
  const doneCount = items.length - missing.length;

  return (
    <Card className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center" aria-label="Profile completeness">
      <ProgressRing value={percent} indicatorClassName={percent === 100 ? "stroke-success" : undefined} />

      <div className="min-w-0 flex-1">
        <CardTitle>{percent === 100 ? "Your profile is complete" : "Profile strength"}</CardTitle>
        <CardDescription className="mt-0.5">
          {percent === 100
            ? "The agent has everything it needs to rank roles and tailor applications."
            : `${doneCount} of ${items.length} done. A fuller profile gets you sharper matches.`}
        </CardDescription>

        {missing.length > 0 ? (
          <ul className="mt-3 space-y-1">
            {missing.slice(0, MAX_PROMPTS).map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  {item.prompt}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-success">
            <Check className="size-4" /> Nothing left to add.
          </p>
        )}

        {upsells.length > 0 ? (
          <section aria-label="More with Pro" className="mt-4 border-t border-border pt-4">
            <p className="text-xs font-medium text-muted-foreground">More with Pro, not counted above</p>
            <ul className="mt-2 space-y-2.5">
              {upsells.map((item) => (
                <li key={item.id}>
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {item.label}
                    <Badge variant="accent">Pro</Badge>
                  </p>
                  {item.benefit ? (
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">{item.benefit}</p>
                  ) : null}
                  <Link
                    href={PRICING_HREF}
                    className="group mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Upgrade to add it
                    <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </Card>
  );
}
