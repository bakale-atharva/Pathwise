import Link from "next/link";

/** A trail of three stops ending in violet: where you are → where you're going. */
export function PathwiseMark({ className = "size-7" }: { readonly className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <path
        d="M5 25 C 11 25, 11 16, 16 16 S 21 7, 27 7"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="0.1 4.2"
        opacity="0.45"
      />
      <circle cx="5" cy="25" r="2.6" fill="currentColor" />
      <circle cx="16" cy="16" r="2.6" fill="currentColor" opacity="0.6" />
      <circle cx="27" cy="7" r="3.4" fill="var(--primary)" />
    </svg>
  );
}

export function PathwiseLogo({ href = "/" }: { readonly href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-foreground">
      <PathwiseMark className="size-6" />
      <span className="text-base font-semibold tracking-tight">Pathwise</span>
    </Link>
  );
}
