import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { Doc } from "@/convex/_generated/dataModel";

const dates = (start?: string, end?: string) =>
  [start, end ?? (start ? "Present" : undefined)].filter(Boolean).join(" – ");

/** A resume laid out by section, read-only. */
export function ResumeView({ resume }: { readonly resume: Doc<"resumes"> }) {
  return (
    <Card className="space-y-8">
      {resume.summary ? (
        <Block title="Summary">
          <p className="text-sm leading-6 text-muted-foreground">{resume.summary}</p>
        </Block>
      ) : null}

      {resume.experience.length > 0 ? (
        <Block title="Experience">
          <div className="space-y-5">
            {resume.experience.map((job, i) => (
              <div key={i}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="text-sm font-semibold">
                    {job.title} <span className="font-normal text-muted-foreground">· {job.company}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[dates(job.startDate, job.endDate), job.location].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {job.bullets.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
                    {job.bullets.map((b, j) => (
                      <li key={j}>{b}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </Block>
      ) : null}

      {resume.projects.length > 0 ? (
        <Block title="Projects">
          <div className="space-y-4">
            {resume.projects.map((p, i) => (
              <div key={i}>
                <p className="text-sm font-semibold">{p.name}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{p.description}</p>
                {p.tech.length > 0 ? <p className="mt-1 text-xs text-muted-foreground">{p.tech.join(" · ")}</p> : null}
              </div>
            ))}
          </div>
        </Block>
      ) : null}

      {resume.education.length > 0 ? (
        <Block title="Education">
          <div className="space-y-3">
            {resume.education.map((e, i) => (
              <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className="text-sm">
                  <span className="font-semibold">{e.school}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {[e.degree, e.field].filter(Boolean).join(", ")}
                    {e.gpa ? ` · GPA ${e.gpa}` : ""}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">{dates(e.startDate, e.endDate)}</p>
              </div>
            ))}
          </div>
        </Block>
      ) : null}

      {resume.skills.length > 0 ? (
        <Block title="Skills">
          <div className="flex flex-wrap gap-1">
            {resume.skills.map((s) => (
              <Badge key={s} variant="secondary" shape="chip" className="text-xs">
                {s}
              </Badge>
            ))}
          </div>
        </Block>
      ) : null}

      {resume.certifications && resume.certifications.length > 0 ? (
        <Block title="Certifications">
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {resume.certifications.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </Block>
      ) : null}
    </Card>
  );
}

function Block({ title, children }: { readonly title: string; readonly children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h2>
      {children}
    </section>
  );
}
