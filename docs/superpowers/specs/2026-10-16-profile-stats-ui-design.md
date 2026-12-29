# Profile Stats UI — Design

## Goal and scope

The Profile answers one question for the learner: "Am I improving?" It shows
the Player Stats ([[DEC-049]]) and key-level jamo stats ([[DEC-050]]) that the
submit transaction already writes, plus lesson rankings that `lessonRankings()`
derives from `lessonProgress` on read. `dailyStats` and `monthlyStats` have no
reader yet; jamo stats are already read by the Review grid and Weak Jamo
practice, but the Profile shows none of this.

In scope:

- A read path for `dailyStats` and `monthlyStats` (Firestore and IndexedDB).
- `getProfileSummary` / `ProfilePage.loader.ts` extended with Player Stats,
  period stats, jamo rankings, and lesson rankings.
- New Profile sections: streak hero, period stats with tabs, records, jamo
  rankings, lesson rankings.

Out of scope:

- Word stats (blocked: `VocabularyEntry` does not exist in `src/`).
- Charts and trend lines.
- Streak Guard, achievements, History read model, History UI.
- Backfilling old data. All new stats start at zero on deploy ([[DEC-049]]).
- Any change to the write path, Firestore Rules, or IndexedDB version.

## Page order (top to bottom)

1. **Hero** (existing card): Level, rank, EXP bar, Rebirth. Add the current
   daily streak under the rank row (`5 day streak`, Lucide `Flame` icon), with
   `Longest 12` beside it. A streak of 0 reads `Start a streak today`.
2. **Period stats**: tabs `Lifetime | Today | Week | Month | Year`. Default tab
   is `Lifetime`. Every tab shows the same metric set (below).
3. **Records**: perfect streak (current / longest), active days, most-EXP day,
   most-EXP month, most-lessons day. Each dated record shows its value and
   period (`1.2K EXP · Oct 12, 2026`).
4. **Jamo rankings**: four cells — Most practiced, Most mistyped, Weakest,
   Strongest.
5. **Lesson rankings**: Best accuracy lesson, Most replayed lesson.
6. **Existing sections**: "Your gentle progress" (the six legacy `UserStats`
   metrics) stays, below the new sections.

The "Since tracking began" section is removed. Its EXP, Accuracy, and Speed
move into the period metric set, so nothing it shows today is lost. (Claude's
call.)

Visual language follows the existing Profile: `cardClass`, pastel `accents`,
`SectionHeader`, and `formatExp` (compact notation, e.g. `4.3M`). These are
private to `ProfilePage.tsx`; extract them to a sibling file in
`src/features/profile/` when new components need them. Light/dark tokens come
from the theme. `src/components/ui/` has no tabs component. UI copy stays in
English, like the rest of the Profile.

## Metric set (every period tab)

| Label            | Source field (`PeriodStats`)                                    |
| ---------------- | --------------------------------------------------------------- |
| EXP earned       | `expEarned` via `formatExp`                                     |
| Lessons played   | `lessonsCompleted`, which already includes replays; a sub-line `incl. N replays` from `lessonsReplayed` when > 0 (Claude's call) |
| Reviews          | `reviewsCompleted`                                              |
| Practices        | `practicesCompleted`                                            |
| Perfect lessons  | `perfectLessons`                                                |
| Accuracy         | `correctKeystrokes / (correct + incorrect)`, `—` when 0 attempts |
| Speed            | `correctKeystrokes / 5 / (learningSeconds / 60)` WPM, `—` when `learningSeconds` is 0 (Claude's call, revised 2026-12-29: the aggregate holds keystrokes older than `typingSeconds`, so typing time would inflate Lifetime) |
| Characters typed | `charactersTyped`                                               |
| Words            | `wordsPracticed`                                                |
| Sentences        | `sentencesPracticed`                                            |
| Typing time      | `typingSeconds` via `formatTypingTime`                          |
| Learning time    | `learningSeconds` via `formatTypingTime`                        |

A tab whose stats are all zero shows one empty-state line ("No practice yet
this week") and a `Start practicing` link instead of a grid of zeros.

## Period definitions

All periods use the learner's time zone: `UserProfile.timezone`, else
`deviceTimeZone()`, the same order the submit path uses to fix
`session.localDate`. "Today" is `localDateIn(now, timeZone)`. A learner who
travels can see a day shift; this is accepted. (Claude's call.)

| Tab      | Source                                                                          |
| -------- | ------------------------------------------------------------------------------- |
| Lifetime | `profile.sessionAggregate`, mapped to `PeriodStats` (see below)                  |
| Today    | `dailyStats/{today}`                                                            |
| Week     | Sum of `dailyStats` from Monday of the current week through today (calendar ISO week; Claude's call) |
| Month    | `monthlyStats/{YYYY-MM}` of today                                               |
| Year     | Sum of `monthlyStats` from `YYYY-01` through the current month                   |

Lifetime mixes sources so that no number on the page contradicts another
(user's decision, option 2 of the builder check):

| Field                        | Lifetime source                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------- |
| `expEarned`                  | `summary.exp` (`progression.totalExpEarned`), the same total the Hero uses       |
| `lessonsCompleted` (played)  | Σ `attempts` over `Progress` records with `status === 'completed'`              |
| `lessonsReplayed`            | Σ `max(attempts − 1, 0)` over the same records (matches `lessonRankings`)       |
| everything else              | `profile.sessionAggregate`: `acceptedKeystrokes → correctKeystrokes`, `rejectedKeystrokes → incorrectKeystrokes`, `totalTypingTimeSeconds → learningSeconds`, other fields by name; absent optional fields read as 0 |

So "Lessons played − replays" equals the "Lessons completed" count shown in
"Your gentle progress". The remaining aggregate counters (perfect lessons,
characters, words, sentences, reviews, practices, typing time) start at the
DEC-049 deploy and can read 0 for an older learner; this is accepted, with no
footnote in the UI. Today/Week/Month/Year use only the period docs.

A missing day or month document reads as `emptyPeriodStats()`. Summing uses a
pure `addPeriodStats` (every field is a sum).

## Streak display rule

`playerStats.streak.current` is only updated on submit, so a stored streak can
be stale. The display streak is:

- `current` if `lastActiveDate` is today or yesterday (in the learner's zone);
- `0` otherwise.

`longest` is shown as stored. No `playerStats` → streak 0, longest 0.

The same rule does not apply to `perfectStreak`; it is exercise-based, not
date-based, and is shown as stored.

## Jamo rankings

Use the existing `jamoRankings(stats)` over `JamoStatsRepository.getJamoStats`.

- Each cell shows the jamo large, plus the attempts (Most practiced),
  rejected count (Most mistyped), or recent accuracy `1 − mistakeRate`
  (Weakest, Strongest).
- `null` result: Most practiced / Most mistyped show "Not yet". Weakest /
  Strongest show "Practice more" with a hint that ranking starts at
  `MIN_RANKED_JAMO_ATTEMPTS` (20) attempts.
- The Weakest cell links to `/review/weak-jamo?jamo=<jamo>` only when its
  rounded recent accuracy is below 90% (the red/yellow rule of the DEC-051 grid).
  Otherwise it is not a link. The weak-jamo route already redirects to
  `/review` if the jamo appears in no Home exercise.

Guest→account migration does not carry jamo counts ([[DEC-050]]); the UI does
nothing special about it.

## Lesson rankings

Use the existing `lessonRankings(progress)` over the `getAllProgress` result
the loader already reads.

- Best accuracy: lesson title and `NN%`.
- Most replayed: lesson title and `N replays`.
- Title lookup, for at most two IDs in parallel (Claude's call):
  1. the static Home content (`homeContentRepo`, already cached, no
     Firestore read; [[DEC-043]]);
  2. else `lessonRepo.getLessonById(lessonId)` (Learning Path lessons).
  A missing lesson or a failed read shows "Unknown lesson"; it never fails
  the page.
- `null` result shows "Complete a lesson to see this" / "Replay a lesson to
  see this".

## Data access

New domain repository `PeriodStatsRepository`
(`src/domain/repositories/period-stats-repository.ts`):

```ts
export interface PeriodStatsRepository {
  /** Day docs by 'YYYY-MM-DD'; a missing doc is absent from the result. */
  getDailyStats(userId: string, dates: string[]): Promise<Record<string, PeriodStats>>
  /** Month docs by 'YYYY-MM'; a missing doc is absent from the result. */
  getMonthlyStats(userId: string, months: string[]): Promise<Record<string, PeriodStats>>
}
```

- Firestore adapter: parallel `getDoc` per ID at
  `users/{userId}/dailyStats/{date}` and `.../monthlyStats/{month}`. No query,
  so no index or Rules change. At most 7 + 12 = 19 reads per Profile view.
- IndexedDB adapter: `get` per key from stores `dailyStats` /
  `monthlyStats`, keys `${userId}:${date}` and `${userId}:${month}` (the keys
  the submit transaction writes in `guest-database.ts`).
- Learner switcher: add `periodStatsRepo` to `learner-repositories.ts`, same
  `choose(guest, authenticated)` pattern as `jamoStatsRepo`.
- Wire `periodStatsRepo`, `jamoStatsRepo`, `homeContentRepo`, and
  `lessonRepo` into the `/profile` loader in `router.ts`.

All reads happen once in the loader; switching tabs does not read again.

## Application layer

Pure domain helpers (new, in `src/domain/models/player-stats.ts` or a sibling
file):

- `addPeriodStats(a, b)`
- `lifetimePeriodStats({ aggregate, totalExp, progress })` (mapping above)
- `weekDates(today)` → Monday..today; `yearMonths(today)` → `YYYY-01`..current
- `displayStreak(playerStats, today)`

`getProfileSummary` gains `playerStats` (falls back to `emptyPlayerStats()`)
and `timeZone`. A new use case `get-profile-stats.ts` takes the repositories,
`userId`, `now`, the time zone, and `progress`, and returns:

```ts
interface ProfileStats {
  streak: { current: number; longest: number }
  periods: Record<'lifetime' | 'today' | 'week' | 'month' | 'year', PeriodStats>
  playerStats: PlayerStats
  jamo: ReturnType<typeof jamoRankings>
  lessons: {
    bestAccuracy: { lessonId: string; title: string; bestAccuracy: number } | null
    mostReplayed: { lessonId: string; title: string; replays: number } | null
  }
}
```

The loader returns `{ summary, stats }`. Reads stay pure: no use case writes.

## Failure behavior

A failed jamo or lesson-title read must not hide the rest of the page:
jamo read failure → jamo section shows "Not yet" cells; title failure →
"Unknown lesson". A failed profile or period-stats read fails the loader as
today (`RouteError`). (Claude's call.)

## Testing

Logic change, so tests are required (AGENTS.md testing policy):

- Domain: `addPeriodStats`, `lifetimePeriodStats`, `weekDates` (Monday
  edge, Sunday edge, month boundary), `yearMonths`, `displayStreak` (today,
  yesterday, older, null).
- Repository contract: both adapters return only existing docs, keyed by ID.
  IndexedDB via the existing fake-indexeddb setup; Firestore via the existing
  test doubles (no live Firestore).
- Use case `get-profile-stats`: period sums, empty profile, missing lesson
  title, jamo read failure.
- Loader test: returns `stats` alongside `summary`.
- Component test only for behavior: tab switch shows that period; Weakest
  link appears only under 90%. No snapshots.

Run only the focused test files. The user runs `pnpm test` and `pnpm build`.

## Docs upkeep on completion

- `docs/PROGRESS.md`: "Summary and analytics" → Done for Player Stats and jamo
  rankings; add a separate Not started row for word stats (needs
  `VocabularyEntry`). Resolve the duplicate "History, summaries, and
  analytics" row in Later.
- README MVP checklist, `docs/log/2026-10.md`.
- `docs/DOMAIN-MODEL.md`: note the read access pattern for day/month docs if
  it is not already there.
- No new DEC unless the builder deviates from this design.

## Left to the builder

- Exact component split inside `src/features/profile/`.
- Icons, spacing, and responsive grid columns.
- Tab component: build a small accessible tablist (`role="tablist"`,
  arrow keys) unless an equivalent exists in `src/components/ui/`.
- Number formatting helpers (reuse `formatExp` / `Intl.NumberFormat`).
