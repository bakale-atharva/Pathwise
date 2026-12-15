"use client";

import { useEveAgent } from "eve/react";
import Link from "next/link";
import { ChatMarkdown } from "./ChatMarkdown";
import { MATCH_TOOL, MatchResults, parseMatchOutput } from "./MatchResults";

/**
 * Chat with the Pathwise eve agent.
 * Without a sessionId it starts a new conversation and, once eve creates the
 * session, moves the address to /chat/{sessionId} without the Next.js router
 * (the router would remount the page and cut off the reply).
 */
export function Chat({ sessionId }: { readonly sessionId?: string }) {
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
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pt-8 pb-6">
      <div className="flex flex-1 flex-col gap-3">
        {agent.messages.length === 0 && !isResuming ? (
          <p className="mt-16 text-center text-zinc-500">
            Ask the Pathwise assistant anything to get started.
          </p>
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
          <article
            key={message.id}
            className={
              message.role === "user"
                ? "ml-auto max-w-[85%] rounded-2xl bg-foreground px-4 py-2 text-background"
                : "mr-auto max-w-[85%] rounded-2xl bg-zinc-100 px-4 py-2 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
            }
          >
            {message.parts.map((part, index) => {
              if (part.type === "text") {
                // The user's own words stay plain text; agent replies are markdown.
                return message.role === "user" ? (
                  <p key={part.id ?? index} className="whitespace-pre-wrap">
                    {part.text}
                  </p>
                ) : (
                  <ChatMarkdown key={part.id ?? index} text={part.text} />
                );
              }
              if (part.type === "tool" && part.name === MATCH_TOOL && part.state === "completed") {
                const cards = parseMatchOutput(part.output);
                if (cards) return <MatchResults key={part.callId} cards={cards} />;
              }
              if (part.type === "tool" && part.kind !== "control") {
                return (
                  <p key={part.callId} className="text-xs text-zinc-500">
                    {part.label} · {part.state}
                  </p>
                );
              }
              return null;
            })}
          </article>
        ))}

        {isBusy ? <p className="text-sm text-zinc-500">Thinking…</p> : null}
        {agent.error ? (
          /401|403|unauthori[sz]ed|forbidden/i.test(agent.error.message) ? (
            // The agent turns away anyone without the Pro `agent` feature,
            // e.g. when a subscription ends mid-conversation.
            <p className="text-sm text-trail">
              The agent is part of Pro.{" "}
              <Link href="/pricing" className="font-medium underline">
                Upgrade to keep chatting
              </Link>
              .
            </p>
          ) : /rate limit|free-models-per-day|429|too many requests|request too large|tokens per minute|upgrade|billing|credits/i.test(
              agent.error.message,
            ) ? (
            // Every free model is out of requests for now. Don't show the
            // provider's own text: it suggests buying credits.
            <p className="text-sm text-trail">
              The assistant has used up its free requests for now. Try again in a little while.
            </p>
          ) : (
            <p className="text-sm text-red-600">Something went wrong: {agent.error.message}</p>
          )
        ) : null}
      </div>

      <form
        className="sticky bottom-4 flex gap-2"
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
          disabled={isResuming}
          autoComplete="off"
          placeholder={isResuming ? "Loading conversation…" : "Message the assistant"}
          className="h-11 flex-1 rounded-full border border-black/10 bg-white px-4 outline-none focus:border-black/30 dark:border-white/15 dark:bg-black"
        />
        <button
          type="submit"
          disabled={isResuming}
          className="h-11 rounded-full bg-foreground px-5 text-sm font-medium text-background disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}
