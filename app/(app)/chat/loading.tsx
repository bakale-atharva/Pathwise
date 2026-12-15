// Suspense boundary for the chat pages (they read auth, which is request-time data).
export default function Loading() {
  return (
    <p role="status" className="mt-24 animate-pulse text-center text-sm text-muted-foreground">
      Loading chat…
    </p>
  );
}
