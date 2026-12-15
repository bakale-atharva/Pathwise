/** Loading screen for app pages: a title skeleton, a few card skeletons and a status line. */
export function PageLoading({ label, cards = 3 }: { readonly label: string; readonly cards?: number }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12" aria-busy>
      <div className="animate-pulse">
        <div className="h-4 w-20 rounded-full bg-muted" />
        <div className="mt-3 h-8 w-64 rounded-full bg-muted" />
        <div className="mt-4 h-4 w-80 max-w-full rounded-full bg-muted" />
        <div className="mt-10 space-y-3">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-border bg-muted/60" />
          ))}
        </div>
      </div>
      <p role="status" className="mt-6 text-center text-sm text-muted-foreground">
        {label}
      </p>
    </main>
  );
}
