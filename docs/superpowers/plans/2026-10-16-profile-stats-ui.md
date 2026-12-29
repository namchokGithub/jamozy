# Profile Stats UI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show Player Stats (streak, Lifetime/Today/Week/Month/Year totals, records), jamo rankings, and lesson rankings on `/profile`.

**Architecture:** Pure domain helpers build period views from `PeriodStats`. A new `PeriodStatsRepository` (Firestore + IndexedDB, switched per learner like `jamoStatsRepo`) reads day/month docs. A read-only use case `getProfileStats` assembles everything; `ProfilePage.loader.ts` returns `{ summary, stats }`; new presentation components render it.

**Tech Stack:** React 19, React Router data loaders, TypeScript, Vitest + React Testing Library, Firebase Firestore (modular SDK), IndexedDB via `GuestDatabase`.

**Spec:** `docs/superpowers/specs/2026-10-16-profile-stats-ui-design.md`

## Global Constraints

- No write-path change, no Firestore Rules change, no IndexedDB version bump, no backfill.
- No use case writes; every new function is a read.
- UI copy in English. EXP numbers use `formatExp` (compact, `maximumFractionDigits: 1`).
- Time zone: `UserProfile.timezone`, else `deviceTimeZone()`.
- Week = ISO week, Monday through today. Year = `YYYY-01` through the current month.
- Jamo ranking threshold `MIN_RANKED_JAMO_ATTEMPTS` (20); Weakest links only when the rounded recent accuracy is < 90%.
- Word stats are out of scope (no `VocabularyEntry`).
- **Commits:** AGENTS.md forbids `git commit` unless the user asks. Each task ends with a suggested commit message for the user, not a commit. Never add AI attribution trailers. Never push.
- Run only the focused test files listed per task; the user runs `pnpm test` and `pnpm build`.

## Revision 2026-12-29 (code and UX review)

Changes made to the first draft before implementation:

- Speed divides by `learningSeconds` in every tab. `sessionAggregate` counts keystrokes from before [[DEC-049]] but `typingSeconds` only from after it, so a Lifetime speed over `typingSeconds` would be inflated for older learners.
- The Weakest link compares the rounded percent, like `jamoCell` in the Review grid, so a jamo shown as 90% is never a link.
- `addPeriodStats` is the existing private `addPeriod` in `player-stats.ts`, exported, not a second copy.
- A failed Home content read falls back to `lessonRepo` before `Unknown lesson`.
- Shared class constants live in `profile-styles.ts`; exporting them beside a component breaks `react-refresh/only-export-components`.
- UX: a Lucide `Flame` icon replaces the emoji; tabs get a `tabpanel`, roving `tabIndex`, Home/End keys, and 44px targets; the 12 metrics become one compact card with four headline numbers; empty periods link to practice; record dates are readable (`Oct 12, 2026`).

**Workstreams:** the shared types come first. Then A (Tasks 1–5: domain, infrastructure, application, loader, router) and B (Task 6: `src/features/profile/` UI) run in parallel on disjoint files. Integration checks and Task 7 follow.

**Status (2026-12-29):** Tasks 1–7 are implemented and uncommitted. The full `pnpm test`, `pnpm build`, and the check by eye on `/profile` remain for the user.

## Review Focus

1. Stale streak: `lastActiveDate` two or more days before today → display 0, not the stored `current`. (Task 1)
2. Week across a month/year boundary: today `2026-01-01` (Thursday) → `2025-12-29`..`2026-01-01`. (Task 1)
3. Brand-new learner: no `playerStats`, no day/month docs, no jamo stats, no progress → page renders zeros and empty-state lines, no crash. (Tasks 4, 6)
4. Jamo stats or lesson-title read throws → rest of the Profile still renders. (Task 4)
5. Weakest jamo whose rounded recent accuracy is 90% (for example 89.6%) → not a link. (Task 6)
6. Learner with keystrokes from before DEC-049 → Lifetime speed is not inflated. (Task 6)

---

## File Structure

| File | Responsibility |
| ---- | -------------- |
| Create `src/domain/models/profile-periods.ts` (+ `.test.ts`) | `lifetimePeriodStats`, `weekDates`, `yearMonths`, `displayStreak` |
| Modify `src/domain/models/player-stats.ts` | export `addPeriod` as `addPeriodStats`, export `dayAfter` |
| Create `src/domain/repositories/period-stats-repository.ts` | `PeriodStatsRepository` interface |
| Modify `src/infrastructure/local/local-repositories.ts` (+ new `local-period-stats-repository.test.ts`) | `LocalPeriodStatsRepository` |
| Create `src/infrastructure/firebase/repositories/firestore-period-stats.ts` (+ `.test.ts`) | `FirebasePeriodStatsRepository` |
| Modify `src/test/fakes.ts` | `FakePeriodStatsRepository` |
| Modify `src/app/learner-repositories.ts` (+ test) | `periodStatsRepo` switcher |
| Modify `src/application/get-profile-summary.ts` (+ test) | add `playerStats`, `timeZone` |
| Create `src/application/get-profile-stats.ts` (+ `.test.ts`) | assemble `ProfileStats` |
| Modify `src/features/profile/ProfilePage.loader.ts` (+ test), `src/app/router.ts` | wire deps, return `stats` |
| Create `src/features/profile/profile-styles.ts`, `SectionHeader.tsx`, `format-exp.ts`, `format-period.ts` | shared `cardClass`, `accents`; `SectionHeader`; `formatExp`; record dates |
| Create `src/features/profile/ProfileStatsSections.tsx` | streak badge, period tabs, records, jamo + lesson rankings |
| Modify `src/features/profile/ProfilePage.tsx` (+ test) | compose sections, remove "Since tracking began" |
| Modify docs | PROGRESS, README, log, DOMAIN-MODEL |

---

### Task 1: Period domain helpers

**Files:**
- Create: `src/domain/models/profile-periods.ts`
- Test: `src/domain/models/profile-periods.test.ts`

**Interfaces:**
- Consumes: `PeriodStats`, `emptyPeriodStats`, `PlayerStats` from `./player-stats`; `SessionAggregate` from `./session-aggregate`; `Progress` from `./progress`.
- Produces:
  - `addPeriodStats(current: PeriodStats | null, next: PeriodStats): PeriodStats` — the renamed, exported `addPeriod` in `player-stats.ts`; test it there
  - `lifetimePeriodStats(input: { aggregate: SessionAggregate; totalExp: number; progress: Progress[] }): PeriodStats`
  - `weekDates(today: string): string[]` — `'YYYY-MM-DD'` Monday..today, ascending
  - `yearMonths(today: string): string[]` — `'YYYY-01'`..`'YYYY-MM'`, ascending
  - `displayStreak(player: PlayerStats | undefined, today: string): { current: number; longest: number }`

- [x] **Step 1: Write the failing tests**

```ts
describe('addPeriodStats', () => {
  it('sums every field', () => {
    const a = { ...emptyPeriodStats(), expEarned: 10, typingSeconds: 5 }
    const b = { ...emptyPeriodStats(), expEarned: 3, lessonsCompleted: 1 }
    expect(addPeriodStats(a, b)).toEqual({ ...emptyPeriodStats(), expEarned: 13, typingSeconds: 5, lessonsCompleted: 1 })
  })
})

describe('lifetimePeriodStats', () => {
  it('takes EXP from totalExp and lessons from completed progress attempts', () => {
    const aggregate = { ...emptySessionAggregate(), exp: 50, acceptedKeystrokes: 90, rejectedKeystrokes: 10, totalTypingTimeSeconds: 600, typingSeconds: 300, reviewsCompleted: 2 }
    const progress = [
      progressOf({ lessonId: 'a', status: 'completed', attempts: 3 }),
      progressOf({ lessonId: 'b', status: 'completed', attempts: 1 }),
      progressOf({ lessonId: 'c', status: 'unlocked', attempts: 4 }),
    ]
    expect(lifetimePeriodStats({ aggregate, totalExp: 9000, progress })).toMatchObject({
      expEarned: 9000, lessonsCompleted: 4, lessonsReplayed: 2,
      correctKeystrokes: 90, incorrectKeystrokes: 10,
      learningSeconds: 600, typingSeconds: 300, reviewsCompleted: 2,
    })
  })
  it('reads absent optional aggregate fields as 0', () => {
    const legacy = { exp: 5, exercisesAttempted: 1, acceptedKeystrokes: 1, rejectedKeystrokes: 0, totalTypingTimeSeconds: 1, bestAccuracy: 100 }
    expect(lifetimePeriodStats({ aggregate: legacy, totalExp: 5, progress: [] }).charactersTyped).toBe(0)
  })
})

describe('weekDates', () => {
  it('returns only today on a Monday', () => expect(weekDates('2026-10-12')).toEqual(['2026-10-12']))
  it('returns Monday..Sunday on a Sunday', () => expect(weekDates('2026-10-18')).toHaveLength(7))
  it('crosses a year boundary', () =>
    expect(weekDates('2026-01-01')).toEqual(['2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01']))
})

describe('yearMonths', () => {
  it('lists January through the current month', () =>
    expect(yearMonths('2026-03-15')).toEqual(['2026-01', '2026-02', '2026-03']))
})

describe('displayStreak', () => {
  const player = (lastActiveDate: string | null) => ({ ...emptyPlayerStats(), streak: { current: 5, longest: 12, lastActiveDate } })
  it('keeps the streak when last active today', () => expect(displayStreak(player('2026-10-16'), '2026-10-16')).toEqual({ current: 5, longest: 12 }))
  it('keeps the streak when last active yesterday, across a month', () => expect(displayStreak(player('2026-09-30'), '2026-10-01').current).toBe(5))
  it('shows 0 when older than yesterday', () => expect(displayStreak(player('2026-10-14'), '2026-10-16')).toEqual({ current: 0, longest: 12 }))
  it('shows zeros without player stats', () => expect(displayStreak(undefined, '2026-10-16')).toEqual({ current: 0, longest: 0 }))
})
```

`progressOf` is a local test helper filling the remaining `Progress` fields with zero/null.

- [x] **Step 2: Run to verify it fails**

Run: `pnpm vitest run src/domain/models/profile-periods.test.ts`
Expected: FAIL — module `./profile-periods` not found.

- [x] **Step 3: Export `addPeriodStats` and `dayAfter` from `player-stats.ts`; implement the other four functions in `src/domain/models/profile-periods.ts`**

Date math works on the `'YYYY-MM-DD'` string as a UTC date (`Date.UTC`, `getUTCDay`) so the host zone never shifts it; Monday offset is `(getUTCDay() + 6) % 7`. `displayStreak` reuses `dayAfter`. Lifetime fields not in the spec table map by name from the aggregate (`?? 0`).

- [x] **Step 4: Run to verify it passes**

Run: `pnpm vitest run src/domain/models/profile-periods.test.ts src/domain/models/player-stats.test.ts`
Expected: PASS

- [x] **Step 5: Suggest commit** — `feat(stats): add profile period helpers`

---

### Task 2: PeriodStatsRepository and adapters

**Files:**
- Create: `src/domain/repositories/period-stats-repository.ts`
- Modify: `src/infrastructure/local/local-repositories.ts` (add class next to `LocalJamoStatsRepository`)
- Create: `src/infrastructure/firebase/repositories/firestore-period-stats.ts`
- Modify: `src/test/fakes.ts`, `src/app/learner-repositories.ts`, `src/app/router.ts:105-131` (pass adapters; destructure `periodStatsRepo`)
- Test: `src/infrastructure/local/local-period-stats-repository.test.ts`, `src/infrastructure/firebase/repositories/firestore-period-stats.test.ts`, `src/app/learner-repositories.test.ts`

**Interfaces:**
- Produces:

```ts
export interface PeriodStatsRepository {
  /** Day docs by 'YYYY-MM-DD'; a missing doc is absent from the result. */
  getDailyStats(userId: string, dates: string[]): Promise<Record<string, PeriodStats>>
  /** Month docs by 'YYYY-MM'; a missing doc is absent from the result. */
  getMonthlyStats(userId: string, months: string[]): Promise<Record<string, PeriodStats>>
}
```

- `LocalPeriodStatsRepository(db: GuestDatabase = guestDatabase)` — stores `dailyStats` / `monthlyStats`, keys `${userId}:${id}`.
- `FirebasePeriodStatsRepository(firestore: Firestore = db)` — `getDoc(doc(firestore, 'users', userId, 'dailyStats' | 'monthlyStats', id))` in parallel.
- `FakePeriodStatsRepository(daily: Record<string, Record<string, PeriodStats>> = {}, monthly = {})` keyed by userId then id. Failure tests in Task 4 use inline rejecting stubs, not the fake.
- `createLearnerRepositories` `guest`/`authenticated` gain `periodStatsRepo`; the result gains `periodStatsRepo` via `choose`.

- [x] **Step 1: Write the failing tests**

Local (same style as `local-jamo-stats-repository.test.ts`, a `db` stub with `get`):

```ts
it('returns only existing day docs keyed by date', async () => {
  const records = new Map([['dailyStats|u1:2026-10-15', { ...emptyPeriodStats(), expEarned: 7 }]])
  const repo = new LocalPeriodStatsRepository({ get: async (s: string, k: string) => records.get(`${s}|${k}`) ?? null } as never)
  expect(await repo.getDailyStats('u1', ['2026-10-15', '2026-10-16'])).toEqual({ '2026-10-15': { ...emptyPeriodStats(), expEarned: 7 } })
})
it('reads month docs from monthlyStats', /* same shape with 'monthlyStats|u1:2026-10' */)
```

Firestore (`vi.mock('firebase/firestore')` for `doc`/`getDoc`, `vi.mock('../firebase', () => ({ db: {} }))`):

```ts
it('reads users/{uid}/dailyStats/{date} and omits missing docs', async () => {
  // doc mock returns the path joined by '/'; getDoc resolves exists() only for 'users/u1/dailyStats/2026-10-15'
  expect(await repo.getDailyStats('u1', ['2026-10-15', '2026-10-16'])).toEqual({ '2026-10-15': stats })
  expect(doc).toHaveBeenCalledWith(firestore, 'users', 'u1', 'dailyStats', '2026-10-16')
})
it('reads users/{uid}/monthlyStats/{month}', /* same */)
```

Learner switcher: extend the existing guest/authenticated case so `app.periodStatsRepo.getDailyStats('guest-id', [...])` hits the guest fake.

- [x] **Step 2: Run to verify they fail**

Run: `pnpm vitest run src/infrastructure/local/local-period-stats-repository.test.ts src/infrastructure/firebase/repositories/firestore-period-stats.test.ts src/app/learner-repositories.test.ts`
Expected: FAIL — missing exports / `periodStatsRepo` undefined.

- [x] **Step 3: Implement interface, both adapters, fake, switcher, router wiring**

- [x] **Step 4: Run to verify they pass** (same command) — Expected: PASS

- [x] **Step 5: Suggest commit** — `feat(stats): read daily and monthly player stats`

---

### Task 3: Profile summary exposes playerStats and timeZone

**Files:**
- Modify: `src/application/get-profile-summary.ts`
- Test: `src/application/get-profile-summary.test.ts`

**Interfaces:**
- Produces: `ProfileSummary` gains `playerStats: PlayerStats` (stored, else `emptyPlayerStats()`) and `timeZone: string` (`profile.timezone ?? deviceTimeZone()`).

- [x] **Step 1: Failing tests** — `returns stored playerStats and timezone`; `falls back to emptyPlayerStats and the device zone for a new user` (stub `deviceTimeZone` with `vi.spyOn` on the module, or assert `toBe(deviceTimeZone())`).
- [x] **Step 2: Run** `pnpm vitest run src/application/get-profile-summary.test.ts` — Expected: FAIL
- [x] **Step 3: Implement** — add the two fields; no other behavior changes.
- [x] **Step 4: Run** same — Expected: PASS
- [x] **Step 5: Suggest commit** — `feat(profile): include player stats in profile summary`

---

### Task 4: getProfileStats use case

**Files:**
- Create: `src/application/get-profile-stats.ts`
- Test: `src/application/get-profile-stats.test.ts`

**Interfaces:**
- Consumes: Task 1 helpers; `PeriodStatsRepository` (Task 2); `JamoStatsRepository`; `HomeContentRepository`; `LessonRepository`; `jamoRankings`; `lessonRankings`; `localDateIn`.
- Produces:

```ts
export type PeriodKey = 'lifetime' | 'today' | 'week' | 'month' | 'year'

export interface ProfileStats {
  streak: { current: number; longest: number }
  periods: Record<PeriodKey, PeriodStats>
  playerStats: PlayerStats
  jamo: ReturnType<typeof jamoRankings>
  lessons: {
    bestAccuracy: { lessonId: string; title: string; bestAccuracy: number } | null
    mostReplayed: { lessonId: string; title: string; replays: number } | null
  }
}

export interface ProfileStatsDeps {
  periodStatsRepo: PeriodStatsRepository
  jamoStatsRepo: JamoStatsRepository
  homeContentRepo: HomeContentRepository
  lessonRepo: LessonRepository
}

export async function getProfileStats(
  deps: ProfileStatsDeps,
  input: { userId: string; now: Date; summary: ProfileSummary; progress: Progress[] },
): Promise<ProfileStats>
```

Behavior: `today = localDateIn(now, summary.timeZone)`. Read `weekDates(today)` days and `yearMonths(today)` months in parallel with jamo stats and titles. Today = day doc of `today`; Week = sum of week day docs; Month = month doc of `today.slice(0, 7)`; Year = sum of year months; missing → `emptyPeriodStats()`. Lifetime = `lifetimePeriodStats({ aggregate: summary.sessionAggregate, totalExp: summary.exp, progress })`. Jamo read throws → `jamoRankings({})`. Title: Home content lesson `title` by id, else `lessonRepo.getLessonById(id)?.title`, else `'Unknown lesson'`. A Home content read that throws counts as no Home content; a `lessonRepo` read that throws gives `'Unknown lesson'`. Look up nothing when both rankings are null. Period-stats read throws → reject.

- [x] **Step 1: Failing tests** (fakes from `src/test/fakes.ts`; `now = new Date('2026-10-16T05:00:00Z')`, `timeZone: 'Asia/Bangkok'`):
  - `sums week days Monday..today and year months` — day docs `2026-10-12` (exp 1) and `2026-10-16` (exp 2) and `2026-10-11` (exp 100, previous week); months `2026-01` (exp 5) and `2026-10` (exp 7) → `week.expEarned === 3`, `today.expEarned === 2`, `month.expEarned === 7`, `year.expEarned === 12`.
  - `returns zeros and null rankings for a brand-new learner` — every period `toEqual(emptyPeriodStats())` except lifetime with `expEarned: 0`; `jamo` all null; `lessons` both null; `streak` `{ current: 0, longest: 0 }`.
  - `keeps the page data when jamo stats fail` — jamo repo rejects → `jamo.weakest === null`, periods still filled.
  - `titles lessons from Home content first, then lessonRepo, else Unknown lesson` — three cases, plus Home content rejecting → `lessonRepo` title.
  - `rejects when period stats fail`.
- [x] **Step 2: Run** `pnpm vitest run src/application/get-profile-stats.test.ts` — Expected: FAIL
- [x] **Step 3: Implement `getProfileStats`**
- [x] **Step 4: Run** same — Expected: PASS
- [x] **Step 5: Suggest commit** — `feat(profile): assemble profile period stats and rankings`

---

### Task 5: Loader and router wiring

**Files:**
- Modify: `src/features/profile/ProfilePage.loader.ts`, `src/app/router.ts:367-374`
- Test: `src/features/profile/ProfilePage.loader.test.ts`

**Interfaces:**
- Consumes: `getProfileStats`, `ProfileStatsDeps` (Task 4); `ProfileSummary` with `playerStats`/`timeZone` (Task 3).
- Produces: `ProfileLoaderData = { summary: ProfileSummary; stats: ProfileStats }`; `createProfileLoader(deps: { userProfileRepo; progressRepo; ensureUser } & ProfileStatsDeps)`.

- [x] **Step 1: Failing test** — `returns stats alongside summary`: brand-new user → `data.stats.periods.today` equals `emptyPeriodStats()`. Update existing tests to pass a shared `statsDeps()` helper (fakes + `{ getHomeContent: async () => null }` + a lessonRepo stub returning `null`).
- [x] **Step 2: Run** `pnpm vitest run src/features/profile/ProfilePage.loader.test.ts` — Expected: FAIL
- [x] **Step 3: Implement** — after the existing `Promise.all`, call `getProfileStats(deps, { userId, now: new Date(), summary, progress })` with the summary that already has the derived `lessonsCompleted`. Router passes `periodStatsRepo`, `jamoStatsRepo`, `homeContentRepo`, `lessonRepo`.
- [x] **Step 4: Run** same — Expected: PASS
- [x] **Step 5: Suggest commit** — `feat(profile): load player stats on the profile route`

---

### Task 6: Profile UI sections

**Files:**
- Create: `src/features/profile/format-exp.ts` (move `formatExp`, unchanged behavior)
- Create: `src/features/profile/profile-styles.ts` (`cardClass`, `accents`) and `SectionHeader.tsx`, moved out of `ProfilePage.tsx`
- Create: `src/features/profile/format-period.ts` (`'2026-10-12'` → `Oct 12, 2026`, `'2026-10'` → `Oct 2026`, formatted in UTC)
- Create: `src/features/profile/ProfileStatsSections.tsx`
- Modify: `src/features/profile/ProfilePage.tsx`
- Test: `src/features/profile/ProfilePage.test.tsx`

**Interfaces:**
- Consumes: `ProfileLoaderData` (Task 5), `formatTypingTime`.
- Produces (named exports of `ProfileStatsSections.tsx`): `StreakBadge({ streak })`, `PeriodStatsSection({ periods })`, `RecordsSection({ playerStats })`, `JamoRankingsSection({ jamo })`, `LessonRankingsSection({ lessons })`.

Fixed copy and rules (from the spec):
- Streak: Lucide `Flame` (`aria-hidden`), `{current} day streak`, beside it `Longest {longest}`; current 0 → `Start a streak today`. Placed in the hero under the rank row, clear of the mascot at 360px.
- Tabs: `Lifetime | Today | Week | Month | Year`, default `Lifetime`, `role="tablist"` with an `aria-label`, `role="tab"` with `aria-selected`, `aria-controls`, and roving `tabIndex`; one `role="tabpanel"` with `aria-labelledby`. Left/Right (wrapping), Home, and End move focus and selection. All five fit one row at 360px, at least 44px high, with a visible focus ring; the selected tab differs by fill and weight, not only hue.
- Metrics per tab in one card. Four large headline metrics: EXP earned (`formatExp`), Lessons played (+ `incl. N replays` when > 0), Accuracy (`NN%` or `—`), Speed (`NN WPM` over `learningSeconds`, or `—`; sub-line `incl. pauses`). Then smaller: Reviews, Practices, Perfect lessons, Characters typed, Words, Sentences, Typing time, Learning time. Two columns on mobile, four from `sm`. Counts use thousands separators.
- All-zero period → single line `No practice yet today` / `this week` / `this month` / `this year` / `No practice yet` (Lifetime), with a `Start practicing` link to `/`.
- Records: Perfect streak `{current} / best {longest}`, Active days, Most EXP in a day, Most EXP in a month, Most lessons in a day — dated as `{value} · {period}`, `—` when null.
- Jamo: Most practiced (`N attempts`), Most mistyped (`N mistakes`), Weakest / Strongest (`NN% recent accuracy`); null → `Not yet` (first two) or `Practice more` + hint `Ranks start at 20 attempts` (last two). Weakest is a `<Link to={`/review/weak-jamo?jamo=${encodeURIComponent(jamo)}`}>` only when `Math.round((1 − mistakeRate) * 100) < 90`, with visible `Practice` text and an accessible name that includes the jamo.
- Lessons: Best accuracy (`title`, `NN%`), Most replayed (`title`, `N replays`); null → `Complete a lesson to see this` / `Replay a lesson to see this`.
- Page order: hero (with streak) → periods → records → jamo → lessons → "Your gentle progress". Delete the "Since tracking began" section and its `aggregateStats`.

- [x] **Step 1: Failing tests** in `ProfilePage.test.tsx` (extend `renderPage` to also return a `makeStats()` fixture):
  - `shows Lifetime by default and switches to Week on tab click` — Lifetime EXP `9K`, week EXP `3`; click tab `Week` → `aria-selected="true"` and text `3` in the EXP card.
  - `shows the empty-state line for a period with no practice` — Today all zero → `No practice yet today`.
  - `links the weakest jamo only under 90% recent accuracy` — `mistakeRate: 0.2` → link with `href="/review/weak-jamo?jamo=%E3%84%B1"`; `mistakeRate: 0.104` (shown as 90%) → no link.
  - `moves between tabs with the arrow keys` — ArrowRight from Lifetime selects and focuses Today; ArrowLeft from Lifetime wraps to Year.
  - `computes speed over learning time` — 500 correct keystrokes, `learningSeconds: 300`, `typingSeconds: 10` → `20 WPM`.
  - `no longer renders Since tracking began`.
  - Existing tests keep passing with `stats` added to the loader fixture.
- [x] **Step 2: Run** `pnpm vitest run src/features/profile/ProfilePage.test.tsx` — Expected: FAIL
- [x] **Step 3: Implement** the extraction and sections. Reuse `cardClass`, `accents`, `SectionHeader`; icons from `lucide-react`.
- [x] **Step 4: Run** same — Expected: PASS
- [x] **Step 5: Lint/format** `pnpm exec prettier --check src/features/profile && pnpm exec eslint src/features/profile` — Expected: clean
- [x] **Step 6: Suggest commit** — `feat(profile): show player stats, records, and rankings`

---

### Task 7: Documentation upkeep

**Files:**
- Modify: `docs/PROGRESS.md`, `README.md`, `docs/log/2026-12.md` (new month file) and its row in `docs/COMPLETE-LOG.md`, `docs/DOMAIN-MODEL.md` (only if the day/month read pattern is missing)

- [x] **Step 1:** PROGRESS — "Summary and analytics" → Done (Player Stats + jamo/lesson rankings on Profile); add Not started row "Word stats" (needs `VocabularyEntry`) to the section and the Open work index; update the Later "History, summaries, and analytics" row so it names only History UI; refresh "Current Focus" next steps.
- [x] **Step 2:** README MVP checklist — tick the matching item if one exists.
- [x] **Step 3:** Log — 3–5 bullets: date 2026-12-29, what shipped, commit placeholder, link to this plan and the spec.
- [x] **Step 4:** Remind the user to run `pnpm test` and `pnpm build`, and to check `/profile` by hand as Guest and as a signed-in learner.
- [x] **Step 5: Suggest commit** — `docs: record profile stats UI`
