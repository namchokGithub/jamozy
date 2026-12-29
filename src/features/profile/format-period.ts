/** '2026-10-12' reads as 'Oct 12, 2026'; '2026-10' as 'Oct 2026'. */
export function formatPeriod(period: string): string {
  const hasDay = period.length > 'YYYY-MM'.length
  // A date-only string parses as UTC, so format in UTC to keep the same day.
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    ...(hasDay ? { day: 'numeric' } : {}),
  }).format(new Date(period))
}
