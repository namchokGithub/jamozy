// Shown only until the Home loader knows the user (page data and the Home
// player stream in afterwards), so a refresh shows the page frame instead of
// a blank screen.
import { SiteFooter } from '../../components/ui/SiteFooter'

export default function CourseListPageFallback() {
  return (
    <main
      className="flex min-h-dvh flex-col overflow-hidden bg-page px-4 py-4 text-ink sm:px-6"
      aria-busy="true"
    >
      <div
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -left-24 top-12 h-72 w-72 rounded-full bg-blush/50 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-sage/50 blur-3xl" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/templates/jamozy-hanguk-180x180.png"
              alt=""
              className="h-11 w-11 object-contain"
            />
            <span className="hidden text-xl font-bold tracking-tight sm:inline">
              Jamozy
            </span>
          </div>
          <div className="flex gap-2" aria-hidden="true">
            <div className="h-10 w-16 animate-pulse rounded-full bg-lavender-100 sm:w-40 lg:w-48" />
            <div className="h-10 w-24 animate-pulse rounded-full bg-lavender-100" />
            <div className="h-10 w-10 animate-pulse rounded-full bg-lavender-100" />
          </div>
        </header>
        <SiteFooter />
      </div>
    </main>
  )
}
