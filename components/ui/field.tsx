import { cn } from "@/lib/utils";

const control =
  "mt-2 w-full border border-border bg-card text-sm outline-none transition-colors placeholder:text-muted-foreground hover:border-border-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent disabled:opacity-60";

/** Pill-shaped text input / select, h-11. */
export const inputClassName = cn(control, "h-11 rounded-full px-4");

/** Multi-line input: same outline, rounded-2xl. */
export const textareaClassName = cn(control, "rounded-2xl px-4 py-3 leading-6");

/** Label wrapper: medium-weight label, optional muted hint, then the control. */
export function Field({
  label,
  hint,
  className,
  children,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly className?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <label className={cn("block text-sm", className)}>
      <span className="font-medium">{label}</span>
      {hint ? <span className="text-muted-foreground"> ({hint})</span> : null}
      {children}
    </label>
  );
}
