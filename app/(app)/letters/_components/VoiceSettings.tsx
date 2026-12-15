"use client";

import { Check, Loader2 } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, textareaClassName } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { DEFAULT_TONE, TONES, type Tone } from "@/lib/letters";
import { saveVoice } from "../_actions";

/** Tone picker plus a writing sample, used for every new draft. */
export function VoiceSettings({ voice }: { readonly voice: { tone: Tone; sample?: string } | null }) {
  const [state, action, pending] = useActionState(saveVoice, null);

  return (
    <Card>
      <h2 className="text-sm font-semibold tracking-tight">Your voice</h2>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">
        New letters are written in this tone, and in your style if you add a sample.
      </p>
      <form action={action} className="mt-5 space-y-5">
        <fieldset>
          <legend className="text-sm font-medium">Tone</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(Object.keys(TONES) as Tone[]).map((tone) => (
              <label
                key={tone}
                className={cn(
                  "cursor-pointer rounded-xl border border-border px-3 py-2 text-sm transition-colors hover:border-border-strong",
                  "has-[:checked]:border-primary has-[:checked]:bg-accent has-[:checked]:text-accent-foreground",
                  "has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-accent",
                )}
              >
                <input
                  type="radio"
                  name="tone"
                  value={tone}
                  defaultChecked={(voice?.tone ?? DEFAULT_TONE) === tone}
                  className="sr-only"
                />
                {TONES[tone].label}
                <span className="sr-only">: {TONES[tone].hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Writing sample" hint="optional">
          <textarea
            name="sample"
            rows={6}
            maxLength={4000}
            defaultValue={voice?.sample ?? ""}
            placeholder="Paste a few paragraphs you wrote: an email, a post, an old cover letter."
            className={cn(textareaClassName, "text-xs leading-5")}
          />
        </Field>
        {state ? (
          <p className={cn("text-xs", state.ok ? "text-success" : "text-destructive")} role={state.ok ? "status" : "alert"}>
            {state.message}
          </p>
        ) : null}
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Check />}
          Save voice
        </Button>
      </form>
    </Card>
  );
}
