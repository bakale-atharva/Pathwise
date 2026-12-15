// Suspense fallback for the chat pages (they read auth and the URL, which are
// request-time data).
export default function Loading() {
  return (
    <p role="status" className="mt-24 animate-pulse text-center text-sm text-muted-foreground">
      Loading chat…
    </p>
  );
}
