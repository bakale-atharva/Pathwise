/**
 * The `next` value carried through `/pricing?next=...` so a user goes back to
 * the page they were blocked from. Only same-site paths pass: it must start
 * with a single `/` (not `//`, which browsers read as another host), and may
 * not contain backslashes (`/\evil.com` is also read as another host), control
 * characters or a scheme. Anything else is dropped, never "fixed".
 *
 * Shared by server and client code; read the value only through this helper.
 */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.length === 0 || value.length > 2048) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  // Control characters (tabs and newlines are stripped by URL parsers, so
  // "/\t/evil.com" would become "//evil.com").
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  // A scheme anywhere before the path proper ("/javascript:..." is harmless
  // as a path, but nothing legitimate here needs one, so refuse it).
  if (/^\/*[a-z][a-z0-9+.-]*:/i.test(value) || value.includes("://")) return null;
  return value;
}

/** Builds the pricing URL for a blocked page, keeping only a safe `next`. */
export function pricingUrl(upgrade: string, next?: string | null): string {
  const params = new URLSearchParams({ upgrade });
  const safe = safeReturnPath(next);
  if (safe) params.set("next", safe);
  return `/pricing?${params.toString()}`;
}
