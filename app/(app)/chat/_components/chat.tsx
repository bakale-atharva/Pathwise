"use client";

import { useEveAgent } from "eve/react";
import { ArrowUp, Check } from "lucide-react";
import Link from "next/link";
import { PathwiseMark } from "@/components/brand/PathwiseLogo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChatMarkdown } from "./ChatMarkdown";
import { MATCH_TOOL, MatchResults, parseMatchOutput } from "./MatchResults";

/**
 * Chat with the Pathwise eve agent.
 * Without a sessionId it starts a new conversation and, once eve creates the
 * session, moves the address to /chat/{sessionId} without the Next.js router
 * (the router would remount the page and cut off the reply).
 */
export function Chat({
  sessionId,
  initialMessage,
}: {
  readonly sessionId?: string;
  /** Pre-fills the message box, e.g. from "Ask the agent" links. Not sent automatically. */
  readonly initialMessage?: string;
}) {
  const agent = useEveAgent(
    sessionId
      ? { initialSession: { sessionId, streamIndex: 0 }, resume: true }
      : {
          onSessionChange(session) {
            if (!session?.sessionId) return;
            const path = `/chat/${encodeURIComponent(session.sessionId)}`;
            if (window.location.pathname !== path) {
              History.prototype.replaceState.call(window.history, window.history.state, "", path);
            }
          },
        },
  );

  const isResuming = agent.status === "resuming";
  const isBusy = agent.status === "busy";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-4 px-6 pt-8 pb-6">
        {agent.messages.length === 0 && !isResuming ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="grid size-12 place-items-center rounded-2xl bg-accent">
              <PathwiseMark className="size-6 text-accent-foreground" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight">Pathwise agent</h1>
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">
              Ask the Pathwise assistant anything to get started.
            </p>
          </div>
        ) : null}

        {agent.messages
          // An assistant message with no text or tool calls yet (only
          // internal parts) would render as an empty bubble.
          .filter((message) =>
            message.parts.some(
              (part) =>
                (part.type === "text" && part.text.trim() !== "") ||
                (part.type === "tool" && part.kind !== "control"),
            ),
          )
          .map((message) => (
          // Text sits in bubbles; tool results (match cards, status lines) sit
          // beside them at full width, outside any bubble.
          <article
            key={message.id}
            className={cn(
              "flex flex-col gap-2",
              message.role === "user" ? "items-end" : "items-start",
            )}
          >
            {message.parts.map((part, index) => {
              if (part.type === "text") {
                // The user's own words stay plain text; agent replies are markdown.
                return message.role === "user" ? (
                  <p
                    key={part.id ?? index}
                    className="max-w-[80%] whitespace-pre-wrap rounded-2xl bg-primary px-4 py-2.5 text-sm leading-6 text-primary-foreground"
                  >
                    {part.text}
                  </p>
                ) : (
                  <div
                    key={part.id ?? index}
                    className="max-w-[85%] rounded-2xl bg-muted px-4 py-2.5 text-sm"
                  >
                    <ChatMarkdown text={part.text} />
                  </div>
                );
              }
              if (part.type === "tool" && part.name === MATCH_TOOL && part.state === "completed") {
                const cards = parseMatchOutput(part.output);
                if (cards) {
                  return (
                    <div key={part.callId} className="w-full">
                      <MatchResults cards={cards} />
                    </div>
                  );
                }
              }
              if (part.type === "tool" && part.kind !== "control") {
                const running =
                  part.state === "requested" || part.state === "running" || part.state === "streaming";
                return (
                  <p
                    key={part.callId}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground",
                      running && "animate-pulse",
                    )}
                  >
                    {part.state === "completed" ? (
                      <Check className="size-3 text-success" aria-hidden />
                    ) : null}
                    {part.label} · {part.state}
                  </p>
                );
              }
              return null;
            })}
          </article>
        ))}

        {isBusy ? <p className="animate-pulse text-sm text-muted-foreground">Thinking…</p> : null}
        {agent.error ? (
          /401|403|unauthori[sz]ed|forbidden/i.test(agent.error.message) ? (
            // The agent turns away anyone without the Pro `agent` feature,
            // e.g. when a subscription ends mid-conversation.
            <p className="rounded-2xl bg-accent px-4 py-2.5 text-sm text-accent-foreground">
              The agent is part of Pro.{" "}
              <Link href="/pricing" className="font-medium underline underline-offset-4">
                Upgrade to keep chatting
              </Link>
              .
            </p>
          ) : /rate limit|free-models-per-day|429|too many requests|request too large|tokens per minute|upgrade|billing|credits/i.test(
              agent.error.message,
            ) ? (
            // Every free model is out of requests for now. Don't show the
            // provider's own text: it suggests buying credits.
            <p className="rounded-2xl bg-warning-soft px-4 py-2.5 text-sm text-warning">
              The assistant has used up its free requests for now. Try again in a little while.
            </p>
          ) : (
            <p className="rounded-2xl bg-destructive-soft px-4 py-2.5 text-sm text-destructive">
              Something went wrong: {agent.error.message}
            </p>
          )
        ) : null}
      </div>

      <form
        className="sticky bottom-0 flex items-center gap-2 border-t border-border bg-background/85 px-6 py-4 backdrop-blur"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const message = String(new FormData(form).get("message") ?? "").trim();
          if (message.length > 0 && !isResuming) {
            void agent.send(message);
            form.reset();
          }
        }}
      >
        <input
          name="message"
          defaultValue={initialMessage}
          autoFocus={Boolean(initialMessage)}
          disabled={isResuming}
          autoComplete="off"
          placeholder={isResuming ? "Loading conversation…" : "Message the assistant"}
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-card px-4 text-sm outline-none transition-colors placeholder:text-muted-foreground hover:border-border-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent disabled:opacity-60"
        />
        <Button type="submit" disabled={isResuming}>
          Send
          <ArrowUp aria-hidden />
        </Button>
      </form>
    </div>
  );
}
