import { cn } from "@/lib/utils";

/** The title block every app page opens with: violet eyebrow, title, muted lead, actions. */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  centered = false,
  className,
}: {
  readonly eyebrow?: React.ReactNode;
  readonly title: React.ReactNode;
  readonly description?: React.ReactNode;
  readonly actions?: React.ReactNode;
  readonly centered?: boolean;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-4",
        centered && "flex-col items-center text-center",
        className,
      )}
    >
      <div className={cn("min-w-0", centered && "max-w-xl")}>
        {eyebrow ? <p className="text-sm font-medium text-primary">{eyebrow}</p> : null}
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
        {description ? (
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions}
    </div>
  );
}

/** Dashed-outline placeholder for empty lists, with an optional call to action. */
export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  readonly title: string;
  readonly body: string;
  readonly action?: React.ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-10 flex flex-col items-center rounded-2xl border border-dashed border-border-strong p-10 text-center",
        className,
      )}
    >
      <p className="text-sm font-semibold tracking-tight">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
