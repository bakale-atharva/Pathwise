"use client";

import { Check, FileUp, Loader2, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, inputClassName as input, textareaClassName as textarea } from "@/components/ui/field";
import {
  emptyEducation,
  emptyExperience,
  emptyProject,
  type ResumeDraft,
} from "@/lib/resume-schema";
import { saveResume } from "../_actions";

type Status = { tone: "error" | "info" | "success"; text: string } | null;

export function ResumeEditor({ initial, isNew }: { readonly initial: ResumeDraft; readonly isNew: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  // Remounts the list inputs after an import so they pick up the new values.
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<Status>(null);
  const [importing, setImporting] = useState(false);
  const [saving, startSave] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof ResumeDraft>(key: K, value: ResumeDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const setAt = <K extends "experience" | "education" | "projects">(
    key: K,
    i: number,
    patch: Partial<ResumeDraft[K][number]>,
  ) => setDraft((d) => ({ ...d, [key]: d[key].map((item, j) => (j === i ? { ...item, ...patch } : item)) }));
  const removeAt = (key: "experience" | "education" | "projects", i: number) => {
    setDraft((d) => ({ ...d, [key]: d[key].filter((_, j) => j !== i) }));
    // Entries are keyed by position: remount so list inputs don't keep a removed entry's text.
    setVersion((v) => v + 1);
  };

  async function importPdf(file: File) {
    setImporting(true);
    setStatus({ tone: "info", text: "Reading your resume. This takes about 20 seconds." });
    try {
      const body = new FormData();
      body.set("file", file);
      const res = await fetch("/api/resume/parse", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { draft?: ResumeDraft; error?: string };
      if (!res.ok || !data.draft) throw new Error(data.error ?? "We couldn't read that PDF.");
      setDraft({ ...data.draft, title: draft.title });
      setVersion((v) => v + 1);
      setStatus({ tone: "success", text: "Imported. Check every section, fix anything that's off, then save." });
    } catch (error) {
      setStatus({ tone: "error", text: error instanceof Error ? error.message : "We couldn't read that PDF." });
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function save() {
    startSave(async () => {
      const result = await saveResume(draft);
      if (!result.ok) {
        setStatus({ tone: "error", text: result.message });
        return;
      }
      router.push("/resume");
    });
  }

  return (
    <div className="mt-10 space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight">
            {isNew ? "Have a resume already?" : "Start over from a PDF"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload a PDF and we&apos;ll fill in the form for you to check. Nothing is saved until you save.
          </p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importPdf(file);
          }}
        />
        <Button type="button" variant="secondary" disabled={importing} onClick={() => fileRef.current?.click()}>
          {importing ? <Loader2 className="animate-spin" /> : <FileUp />}
          {importing ? "Reading…" : "Upload PDF"}
        </Button>
      </Card>

      {status ? (
        <p
          role={status.tone === "error" ? "alert" : "status"}
          className={
            status.tone === "error"
              ? "text-sm text-destructive"
              : status.tone === "success"
                ? "text-sm text-success"
                : "text-sm text-muted-foreground"
          }
        >
          {status.text}
        </p>
      ) : null}

      <div key={version} className="space-y-6">
        <Card className="space-y-5">
          <Field label="Resume name" hint="only you see this">
            <input value={draft.title} onChange={(e) => set("title", e.target.value)} maxLength={120} className={input} />
          </Field>
          <Field label="Summary" hint="optional">
            <textarea
              rows={4}
              maxLength={2000}
              value={draft.summary}
              onChange={(e) => set("summary", e.target.value)}
              className={textarea}
            />
          </Field>
        </Card>

        <Section
          title="Experience"
          addLabel="Add a job"
          onAdd={() => set("experience", [...draft.experience, emptyExperience()])}
        >
          {draft.experience.map((job, i) => (
            <Card key={i} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Title">
                  <input value={job.title} onChange={(e) => setAt("experience", i, { title: e.target.value })} maxLength={120} className={input} />
                </Field>
                <Field label="Company">
                  <input value={job.company} onChange={(e) => setAt("experience", i, { company: e.target.value })} maxLength={120} className={input} />
                </Field>
                <Field label="Started" hint="e.g. Jan 2023">
                  <input value={job.startDate} onChange={(e) => setAt("experience", i, { startDate: e.target.value })} maxLength={40} className={input} />
                </Field>
                <Field label="Ended" hint="blank if current">
                  <input value={job.endDate} onChange={(e) => setAt("experience", i, { endDate: e.target.value })} maxLength={40} className={input} />
                </Field>
              </div>
              <Field label="Location" hint="optional">
                <input value={job.location} onChange={(e) => setAt("experience", i, { location: e.target.value })} maxLength={120} className={input} />
              </Field>
              <Field label="What you did" hint="one point per line">
                <textarea
                  rows={5}
                  value={job.bullets.join("\n")}
                  onChange={(e) => setAt("experience", i, { bullets: e.target.value.split("\n").slice(0, 20) })}
                  className={textarea}
                />
              </Field>
              <RemoveButton label="Remove job" onClick={() => removeAt("experience", i)} />
            </Card>
          ))}
        </Section>

        <Section
          title="Education"
          addLabel="Add a school"
          onAdd={() => set("education", [...draft.education, emptyEducation()])}
        >
          {draft.education.map((school, i) => (
            <Card key={i} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="School">
                  <input value={school.school} onChange={(e) => setAt("education", i, { school: e.target.value })} maxLength={160} className={input} />
                </Field>
                <Field label="Degree">
                  <input value={school.degree} onChange={(e) => setAt("education", i, { degree: e.target.value })} maxLength={160} className={input} />
                </Field>
                <Field label="Field of study" hint="optional">
                  <input value={school.field} onChange={(e) => setAt("education", i, { field: e.target.value })} maxLength={160} className={input} />
                </Field>
                <Field label="GPA" hint="optional">
                  <input value={school.gpa} onChange={(e) => setAt("education", i, { gpa: e.target.value })} maxLength={20} className={input} />
                </Field>
                <Field label="Started" hint="optional">
                  <input value={school.startDate} onChange={(e) => setAt("education", i, { startDate: e.target.value })} maxLength={40} className={input} />
                </Field>
                <Field label="Finished" hint="optional">
                  <input value={school.endDate} onChange={(e) => setAt("education", i, { endDate: e.target.value })} maxLength={40} className={input} />
                </Field>
              </div>
              <RemoveButton label="Remove school" onClick={() => removeAt("education", i)} />
            </Card>
          ))}
        </Section>

        <Section title="Projects" addLabel="Add a project" onAdd={() => set("projects", [...draft.projects, emptyProject()])}>
          {draft.projects.map((project, i) => (
            <Card key={i} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name">
                  <input value={project.name} onChange={(e) => setAt("projects", i, { name: e.target.value })} maxLength={120} className={input} />
                </Field>
                <Field label="Link" hint="optional">
                  <input value={project.url} onChange={(e) => setAt("projects", i, { url: e.target.value })} maxLength={300} className={input} />
                </Field>
              </div>
              <Field label="Description">
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={project.description}
                  onChange={(e) => setAt("projects", i, { description: e.target.value })}
                  className={textarea}
                />
              </Field>
              <ListField label="Built with" initial={project.tech} max={30} onChange={(tech) => setAt("projects", i, { tech })} />
              <RemoveButton label="Remove project" onClick={() => removeAt("projects", i)} />
            </Card>
          ))}
        </Section>

        <Card className="space-y-5">
          <ListField label="Skills" initial={draft.skills} max={80} onChange={(skills) => set("skills", skills)} />
          <ListField
            label="Certifications"
            hint="optional, comma separated"
            initial={draft.certifications}
            max={30}
            onChange={(certifications) => set("certifications", certifications)}
          />
        </Card>
      </div>

      <div className="flex gap-3">
        <Button type="button" onClick={save} disabled={saving || importing}>
          {saving ? <Loader2 className="animate-spin" /> : <Check />}
          Save resume
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.push("/resume")}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  addLabel,
  onAdd,
  children,
}: {
  readonly title: string;
  readonly addLabel: string;
  readonly onAdd: () => void;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <Button type="button" variant="ghost" size="sm" onClick={onAdd}>
          <Plus /> {addLabel}
        </Button>
      </div>
      {children}
    </section>
  );
}

function RemoveButton({ label, onClick }: { readonly label: string; readonly onClick: () => void }) {
  return (
    <div className="flex justify-end">
      <Button type="button" variant="ghost" size="sm" onClick={onClick}>
        <Trash2 /> {label}
      </Button>
    </div>
  );
}

/** A comma-separated list, kept as typed so trailing commas don't jump around. */
function ListField({
  label,
  hint = "comma separated",
  initial,
  max,
  onChange,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly initial: string[];
  readonly max: number;
  readonly onChange: (items: string[]) => void;
}) {
  const [text, setText] = useState(initial.join(", "));
  return (
    <Field label={label} hint={hint}>
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onChange(
            e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, max),
          );
        }}
        className={input}
      />
    </Field>
  );
}
