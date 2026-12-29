// Placeholder for the Learning Path player, the only Home player that waits
// on Firestore. Blocks follow its layout: title, course tabs, stage, keyboard.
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
      <div className="mt-4 h-64 animate-pulse rounded-3xl bg-card" />
      <div className="mt-4 h-72 animate-pulse rounded-3xl bg-sand" />
    </section>
  )
}
