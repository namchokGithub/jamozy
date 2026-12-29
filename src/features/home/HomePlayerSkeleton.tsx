// Placeholder for the Learning Path player, the only Home player that waits
// on Firestore. Blocks follow its layout: title, course tabs, workspace.
export default function HomePlayerSkeleton() {
  return (
    <section
      className="mt-4"
      aria-label="Loading your practice room"
      aria-busy="true"
    >
      <div className="h-7 w-56 animate-pulse rounded-full bg-lavender-100" />
      <div className="mt-4 flex gap-2">
        <div className="h-9 w-28 animate-pulse rounded-full bg-lavender-100" />
        <div className="h-9 w-28 animate-pulse rounded-full bg-lavender-100" />
      </div>
      <div className="mx-auto mt-4 max-w-5xl space-y-2 rounded-3xl bg-card p-3 shadow-card">
        <div className="h-11" />
        <div className="h-58 animate-pulse rounded-2xl bg-page-soft" />
        <div className="h-60 animate-pulse rounded-2xl bg-page-soft" />
      </div>
    </section>
  )
}
