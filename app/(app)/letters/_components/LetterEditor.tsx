"use client";

import { Check, Copy, FileDown, FileText, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { textareaClassName } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { deleteLetter, updateLetter } from "../_actions";

type Status = "draft" | "final";
type Note = { tone: "error" | "success" | "info"; text: string } | null;

export function LetterEditor({
  letterId,
  jobId,
  initialContent,
  initialStatus,
}: {
  readonly letterId: string;
  readonly jobId: string;
  readonly initialContent: string;
  readonly initialStatus: Status;
}) {
  const router = useRouter();
  const [content, setContent] = useState(initialContent);
  const [status, setStatus] = useState<Status>(initialStatus);
  const [saved, setSaved] = useState({ content: initialContent, status: initialStatus });
  const [note, setNote] = useState<Note>(null);
  const [redrafting, setRedrafting] = useState(false);

  // A redraft (or an edit made elsewhere) arrives as new props: take the new
  // text. After our own save the props match what we saved, so nothing resets.
  const [server, setServer] = useState({ content: initialContent, status: initialStatus });
  if (server.content !== initialContent || server.status !== initialStatus) {
    setServer({ content: initialContent, status: initialStatus });
    setContent(initialContent);
    setStatus(initialStatus);
    setSaved({ content: initialContent, status: initialStatus });
    if (redrafting) {
      setRedrafting(false);
      setNote({ tone: "success", text: "New draft ready. Read it through before you send it." });
    }
  }
  const [saving, startSave] = useTransition();
  const [deleting, startDelete] = useTransition();

  const dirty = content !== saved.content || status !== saved.status;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const busy = saving || redrafting || deleting;

  function save(nextStatus = status) {
    startSave(async () => {
      const result = await updateLetter(letterId, content, nextStatus);
      if (!result.ok) return setNote({ tone: "error", text: result.message });
      const text = content.trim();
      setStatus(nextStatus);
      setContent(text);
      setSaved({ content: text, status: nextStatus });
      setServer({ content: text, status: nextStatus });
      setNote({ tone: "success", text: nextStatus === "final" ? "Saved and marked final." : "Saved." });
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setNote({ tone: "success", text: "Copied to your clipboard." });
    } catch {
      setNote({ tone: "error", text: "Your browser blocked copying. Select the text and copy it instead." });
    }
  }

  async function redraft() {
    if (!window.confirm("Write a new draft? It replaces the current text, including your edits.")) return;
    setRedrafting(true);
    setNote({ tone: "info", text: "Writing a new draft. This takes about 15 seconds." });
    try {
      const res = await fetch("/api/letters/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "We couldn't write a new draft.");
      // The page re-renders with the new text, which the props sync above picks up.
      router.refresh();
    } catch (error) {
      setNote({ tone: "error", text: error instanceof Error ? error.message : "We couldn't write a new draft." });
      setRedrafting(false);
    }
  }

  function remove() {
    if (!window.confirm("Delete this cover letter? This can't be undone.")) return;
    startDelete(async () => {
      const result = await deleteLetter(letterId);
      if (!result.ok) return setNote({ tone: "error", text: result.message });
      router.push("/letters");
    });
  }

  return (
    <div className="mt-8 space-y-4">
      <Card className="p-0">
        <textarea
          aria-label="Cover letter"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={22}
          maxLength={10_000}
          disabled={redrafting}
          className={cn(textareaClassName, "mt-0 min-h-[32rem] resize-y border-0 px-6 py-5 text-[15px] leading-7 focus-visible:ring-0")}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-3 text-xs text-muted-foreground">
          <span>
            {words} words{dirty ? " · unsaved changes" : ""}
          </span>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={status === "final"}
              onChange={(e) => setStatus(e.target.checked ? "final" : "draft")}
              className="size-4 accent-[var(--primary)]"
            />
            Final: ready to send
          </label>
        </div>
      </Card>

      {note ? (
        <p
          role={note.tone === "error" ? "alert" : "status"}
          className={cn(
            "text-sm",
            note.tone === "error" ? "text-destructive" : note.tone === "success" ? "text-success" : "text-muted-foreground",
          )}
        >
          {note.text}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={() => save()} disabled={busy || !dirty}>
          {saving ? <Loader2 className="animate-spin" /> : <Check />}
          Save
        </Button>
        <Button type="button" variant="secondary" onClick={copy} disabled={!content.trim()}>
          <Copy /> Copy
        </Button>
        <Button asChild variant="secondary">
          <a
            href={`/letters/${letterId}/pdf`}
            download
            aria-disabled={dirty}
            onClick={(e) => {
              if (dirty) {
                e.preventDefault();
                setNote({ tone: "info", text: "Save your changes first, so the download includes them." });
              }
            }}
          >
            <FileDown /> PDF
          </a>
        </Button>
        <Button asChild variant="secondary">
          <a
            href={`/letters/${letterId}/txt`}
            download
            onClick={(e) => {
              if (dirty) {
                e.preventDefault();
                setNote({ tone: "info", text: "Save your changes first, so the download includes them." });
              }
            }}
          >
            <FileText /> Text
          </a>
        </Button>
        <span className="flex-1" />
        <Button type="button" variant="ghost" onClick={redraft} disabled={busy}>
          {redrafting ? <Loader2 className="animate-spin" /> : <RefreshCw />}
          Redraft
        </Button>
        <Button type="button" variant="ghost" onClick={remove} disabled={busy}>
          {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
          Delete
        </Button>
      </div>
    </div>
  );
}
