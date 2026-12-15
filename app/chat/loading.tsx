// Suspense boundary for the chat pages (they read auth, which is request-time data).
export default function Loading() {
  return <p className="mt-16 text-center text-zinc-500">Loading chat…</p>;
}
