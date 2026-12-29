# Cozy Korean Studio 2.0 UI/UX Enhancement Plan

**Status:** Approved. U1 to U3 are committed. U1 to U10 are committed. U11 is implemented and uncommitted. All units are built; the final review in section 5 is left.

**Changes from the plan while building U1 to U3:**

- Focus moves to the typing area on the first typed letter, not when a lesson is chosen. This also covers unit tabs and course links.
- Keyboard sounds and the pressed-key animation follow the same rule as typing, so they stay quiet while a field or dialog is in use.
- `muted` and `lavender-600` also got slightly darker in Light, and dark `muted` and `glyph-pending` slightly lighter, to pass on every surface.
- Radius uses Tailwind's existing 24px and 16px steps. The 10px keycap radius moves to U6, the shadow merge to U4, and `glyph-wrong` to U5, where each is first used.
- The font rules load after the first paint, because they are 78 KB gzipped against 13 KB for the app's own CSS.
- Clock, pressed-key, and feedback state moved below the player: one correct key now renders the lesson list once, down from 5.

**Goal:** Turn Home into a modular learning workspace where Hangul is the focus, the lesson list and the full practice area fit one desktop screen, and every learner page shares one visual system. Typing engine, EXP rules, persistence, and content stay as they are.

**Principle:** Cozy outside, precise inside.

**Scope:** Learner pages: Home, Course Map, Lesson, Review, Weak Jamo, Profile, Settings, and the auth modal. Admin and `/dev/*` pages only inherit token changes.

**Changes from the plan while building U4:**

- Every lesson row shows its count, such as `5 / 5`, because [[DEC-043]] requires it.
- The review reminder stays below the banner. It loads late, and above the banner it would push the page down.
- `localStorage` holds only the lesson-list choice so far; U7 adds the other two.
- The page still scrolls to reach the finger guide at 1280×720. The height target needs U5 to U7.

**Changes from the plan while building U5 and U6:**

- The stage reserves its height by laying out every word shape of the lesson unseen, instead of using a fixed height. Wrapping depends on the screen width, so a fixed height would be wrong on phones.
- The incorrect state comes from the session's own mistakes, not the keyboard feedback, so it needs no extra state. It shows on the underline of the active syllable; the jamo keep their colors.
- Lesson and Review use the same tile sizes as Home.
- The finger guide also points to one Shift finger, so it matches the keyboard.

**Changes from the plan while building U8:**

- Learner pages stop using the bordered `Card`, which stays unchanged because Admin and `/dev/*` share it.
- The auth modal needed no change; it already uses the shared modal, buttons, and field style.

**Changes from the plan while building U9:**

- The outbox reports the learner's EXP position after a save, not the EXP gained. The later position wins, so retries and late page data cannot count twice or step back.
- If a save succeeds but its answer is lost, the header stays behind until the next saved session or page load.
- The header shows level and bar without EXP numbers, at the user's request; they get long at high levels and are on Profile.
- Below 640px Home shows the logo without the name, and a Guest opens Profile from the level, so the header fits.

**Changes from the plan while building U10:**

- Pages and sheets animate in but not out. Typing is ignored while a sheet is open, so a closing animation would swallow the first keys, and a page exit would delay navigation.
- The header stays still between pages; only the content below it moves.
- `Modal` and the notices are shared with Admin, so Admin gets their entrance too.

**Changes from the plan while building U11:**

- The Home level-up notice has no mascot, because it appears while the next lesson is being typed. The lesson result has it.
- The mascot is a 22 KB WebP at 432px. `jamozy-mascot.png` stays as its source and is no longer served.
- Not found and error pages use the same small image instead of a 930 KB one.

## 1. What the review found

Evidence labels: **measured** (computed or run), **read** (from the code), **estimate** (added up from Tailwind classes, not a browser).

| #   | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                      | Evidence                                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| F1  | **Bug: Home swallows letters typed into inputs.** With the player mounted, typing `rose1` in a text field leaves `"1"` and changes the typing session (3 mistakes, 1 accepted key). The same input without the player gets `rose1`. The global `keydown` listener in `HomePlayer.tsx` calls `preventDefault()` for every jamo key whatever has focus. The display-name field and the sign-in email and password fields sit on the same page. | Measured, temporary Vitest probe, since removed |
| F2  | Space does not activate a focused button while the player is mounted (0 clicks; 1 without it). A sidebar would inherit this.                                                                                                                                                                                                                                                                                                                 | Measured, same probe                            |
| F3  | `bg-page-soft` is used in learner UI, but no `--color-page-soft` token exists, so the typing stage, keyboard, and finger guide have no surface of their own.                                                                                                                                                                                                                                                                                 | Read, `src/index.css`                           |
| F4  | Hangul states are too faint in Light. Against the card: pending 1.73:1, correct 2.48:1. Correct against pending: 1.44:1. Dark pending is 1.94:1.                                                                                                                                                                                                                                                                                             | Measured, WCAG formula on tokens                |
| F5  | The target has no incorrect state. A wrong key shows only on the keyboard.                                                                                                                                                                                                                                                                                                                                                                   | Read, `JamoSvgHangulTarget.tsx`                 |
| F6  | The next key barely stands out: its fill is 1.03:1 against a normal key, so only the border and the pulse mark it. English key labels are 1.36:1. Its color also takes 200 ms to change.                                                                                                                                                                                                                                                     | Measured and read, `VirtualKey.tsx`             |
| F7  | Small text fails 4.5:1 in Light: `faint` 2.53, `subtle` 3.59, `lavender-500` 2.97, `ghost` 1.27. Live stats use 10px text.                                                                                                                                                                                                                                                                                                                   | Measured and read                               |
| F8  | On desktop the unit chips start about 1,050px down the page, below the practice area. Choosing a lesson and typing needs a scroll on most laptops.                                                                                                                                                                                                                                                                                           | Estimate                                        |
| F9  | Target tiles change size by text length (166px, 120px, 104px), so the keyboard jumps between exercises. This affects 5 of 45 Home lessons.                                                                                                                                                                                                                                                                                                   | Measured on exported `home.json`                |
| F10 | Twelve unit chips, then a grid of cards with a border, badge, bar, count, and pill each.                                                                                                                                                                                                                                                                                                                                                     | Read                                            |
| F11 | The stage, stats, combo, key listener, keyboard, and guide wiring is repeated across `HomePlayer`, `OnePageLearningPlayer`, `LessonTypingSession`, and `ReviewTypingSession`. Any redesign would be done four times and drift.                                                                                                                                                                                                               | Read                                            |
| F12 | One correct key commits the whole `HomePlayer` tree 5 times, lesson cards included.                                                                                                                                                                                                                                                                                                                                                          | Measured in jsdom; a count, not a latency       |
| F13 | Only `VirtualKey` and the Profile rank mascot respect reduced motion. Combo, the finger guide, and CSS transitions do not.                                                                                                                                                                                                                                                                                                                   | Read                                            |
| F14 | Home shows no level or EXP. The profile it already fetches contains both.                                                                                                                                                                                                                                                                                                                                                                    | Read, `CourseListPage.loader.ts`                |
| F15 | No UI font is set, so keycaps and Hangul text vary by operating system. `@fontsource/noto-sans-kr` is installed but not imported.                                                                                                                                                                                                                                                                                                            | Read                                            |

### Design guidance used

The `ui-ux-pro-max` design-system match (indigo palette, testimonial landing page, Comic Neue) does not fit Jamozy and is rejected. Its general checks are kept: 4.5:1 text contrast, reserved space, full keyboard navigation, visible focus, reduced motion, and memoizing only where a cost was measured.

## 2. Target design

### Desktop, 1024px and up

```text
┌ Jamozy ───────────── Lv 12 ▓▓▓▓░░ 340/620 ── Review · Focus · Settings · Profile ┐
├─────────────────┬───────────────────────────────────────────────────────────────┤
│ Cozy Practice   │  Food · 3/7            WPM 42   ACC 96%   Combo 12              │
│ 12/45 lessons   │                                                               │
│                 │                       한  국  어                              │
│ ✓ Consonants    │                      ━━━━━━━━──────                           │
│ ▾ Daily Life    │                  meaning · romanization                       │
│   ✓ Food        ├───────────────────────────────────────────────────────────────┤
│   ● Drinks 3/7  │  keyboard                                                     │
│   ○ Clothing    ├───────────────────────────────────────────────────────────────┤
│ ▸ People & Body │  ✋ Left    Next: Right index    Right 🤚    hint · hide       │
└─────────────────┴───────────────────────────────────────────────────────────────┘
  below: review reminder, compact welcome banner with mascot, Learning Path, footer
```

The hand symbols above stand for the existing SVG hands. The UI uses SVG and Lucide icons, never emoji.

- Content width grows from `max-w-5xl` to `max-w-7xl`. The sidebar is 272px, scrolls inside itself without a visible scrollbar. Collapsed, it disappears, the practice area takes the full width, and the button to reopen it sits beside the lesson title.
- Height budget at 1280×720: 16 padding + 56 header + 16 gap + 264 stage + 12 gap + 244 keyboard + 8 gap + 56 hand strip = 672px. The practice area fits without scrolling.
- One surface level: the page, then flat modules on it. No card inside a card. Borders stay only on inputs, focus, and selected states.

### Below 1024px

- One column. The sidebar becomes a "Daily Life · Drinks" button above the stage that opens the same lesson list in a sheet.
- Below 640px the phone-style keyboard stays and the hand strip stays hidden, as today.

### Focus Mode

Hides the header, sidebar, banner, Learning Path, and footer. Stage, keyboard, and hand strip stay. A visible Exit button and Esc both leave it; an open dialog takes Esc first. Entering or leaving never restarts the session.

### Character and key states

Color is never the only signal.

| State     | Hangul target                                 | Keyboard                                      |
| --------- | --------------------------------------------- | --------------------------------------------- |
| Pending   | Neutral glyph, at least 3:1                   | Neutral keycap                                |
| Active    | Rose glyph on a raised tile with an underline | Mint-filled keycap, strong border, slow pulse |
| Correct   | Deep mint glyph on a flat tile                | Short press and color change                  |
| Incorrect | Coral underline and a 3px nudge, under 250 ms | Coral keycap with the existing shake          |

### Token changes

Palette hues stay. These candidates were checked against card, sand, and page. The lowest ratio of the three is shown.

| Token               | Light     | Lowest | Dark             | Lowest |
| ------------------- | --------- | ------ | ---------------- | ------ |
| `glyph-pending`     | `#8a8378` | 3.37   | `#6f7987`        | 3.23   |
| `glyph-current`     | `#b83c71` | 4.81   | `#e19ab7` (same) | 6.44   |
| `glyph-correct`     | `#2f7a62` | 4.62   | `#74bda4` (same) | 6.48   |
| `glyph-wrong` (new) | `#a3403a` | 5.63   | `#e7857e`        | 5.46   |
| `subtle`            | `#646f80` | 4.57   | `#9aa4b2`        | 5.64   |
| `key-label` (new)   | `#6b6259` | 5.37   | `#a3adba`        | 6.26   |

- `page-soft` gets a real value in both themes.
- Readable text stops using `faint`, `ghost`, and `lavender-500`. Those stay for decoration.
- The target key uses `mint-200` with `mint-900` text (6.81:1 Light, 6.67:1 Dark) and a `mint-600` border.
- Radius has three steps: 24px modules, 16px controls and tiles, 10px keycaps. Shadows have two levels plus the keycap edge.
- Learner text is at least 12px.

### Motion

| Where                 | Motion                  | Limit                                                   |
| --------------------- | ----------------------- | ------------------------------------------------------- |
| Key press             | 2px down, edge shrinks  | Starts on the same frame; at most 80 ms down, 120 ms up |
| Next key              | Color changes at once   | No fade-in                                              |
| Correct or incorrect  | Color, underline, nudge | At most 250 ms; never delays input                      |
| Progress              | `scaleX`                | 150 to 200 ms                                           |
| Page and sheet        | Fade and 8px slide      | 200 ms in, 140 ms out                                   |
| Result, EXP, level up | Reveal once, count up   | At most 900 ms; skippable; only outside active typing   |

With reduced motion, movement and pulses stop. Color and text still change. No gradients, blur panels, or particles are added to the typing area.

## 3. Constraints

- No change to `src/domain/korean/**`, EXP rules, repositories, Firestore Rules, schemas, or Home content.
- The player owns its session; loader data never restarts it ([[DEC-042]], [[DEC-043]]). Typing never waits on persistence.
- No new dependency. Reuse `motion`, `lucide-react`, `Modal`, `Button`, and `PageSurface`.
- UI copy stays English. Accessible names and `data-state` values used by tests stay.
- UI-only units run Prettier and ESLint on touched files, then the user checks by eye. Units marked **logic** also get focused tests. The user runs the full `pnpm test`, and `pnpm build` when wanted, because it reads live Firestore.
- No commit, push, or PR unless the user asks.

## 4. Delivery order

```text
U1 input fix
U2 tokens ──► U3 shared typing parts ──► U4 workspace + sidebar ──► U7 hand strip + Focus Mode
                      │                          ├──► U8 other pages
                      ├──► U5 typing stage       └──► U9 header EXP ──► U10 motion ──► U11 mascot
                      └──► U6 keyboard
```

U1 is a bug fix and can ship alone today. After U3, U5 and U6 touch different files and can run in parallel. U8 and U9 can run in parallel after U4. U4, U5, U6, U7, and U10 change interaction or feel, so each waits for the user's visual review.

### U1: Stop the player from taking input meant for other controls (bug, logic)

- [x] Create `src/features/typing/useTypingKeydown.ts` and a test. It replaces the four copied `keydown` listeners.
- [x] Ignore the event when focus is in an input, textarea, select, or editable element, or when a dialog or menu is open.
- [x] Let Space activate a focused control outside the typing area. Letters still type there. Inside the typing area, Space always types.
- [x] Move focus to the typing area on the first typed letter, so Space types again.
- [x] **Check:** `rose1` reaches an input unchanged and the session does not move; Space clicks an outside button; Space and `Shift+/` still type; modifier shortcuts are still ignored. Run the Home, Lesson, Review, and One Page player tests.

### U2: Tokens and contrast (P0)

- [x] Edit `src/index.css` with the token, radius, and shadow changes from section 2.
- [x] Replace low-contrast text classes in learner components, and `Card`, `Button`, and `PageSurface` surfaces.
- [x] Import Noto Sans KR 400, 500, and 700 for UI text and keycaps. The Pretendard glyph renderer is untouched.
- [x] Add a small token test that computes contrast for the pairs above in both themes, so they cannot regress.
- [x] **Check:** the token test passes; font files load by `unicode-range`, not all at once.

### U3: Shared typing parts, no visual change (P0)

- [x] Create in `src/features/typing/`: `TypingStage.tsx`, `TypingStats.tsx`, `TypingKeyboardPanel.tsx`, and `live-typing-stats.ts` (WPM, accuracy, and combo look).
- [x] Move all four sessions onto them and delete the copies in the same unit.
- [x] Keep the pressed-key, feedback, and clock state below the player so the lesson list can stay still while typing.
- [x] **Check:** existing tests pass unedited; `live-typing-stats` has its own test with today's formulas.

### U4: Workspace, sidebar, and mobile sheet (P0 and P1)

- [x] Create `src/features/home/LessonNavigator.tsx`: units as disclosures with completed/total, the current unit open, lessons as rows.
- [x] Each row shows one status icon with text for screen readers, the title, and `3/7` only while in progress. The active row has a mint fill and `aria-current`.
- [x] Rebuild the `HomePlayer.tsx` layout as sidebar plus practice area. Add the collapse button and the sheet below 1024px.
- [x] Update `CourseListPage.tsx`: wide layout, compact banner below the workspace, then the Learning Path. Keep both headings.
- [x] Update `HomePlayerSkeleton.tsx` to the same dimensions. The fallback `OnePageLearningPlayer` uses the same practice area without the sidebar.
- [x] Create `src/features/typing/workspace-preferences.ts` (logic, with a test). It stores sidebar, hand strip, and Focus Mode on the device.
- [x] **Check:** choosing a lesson opens it without a scroll; collapsing keeps the session; Tab, Enter, and Space work through the list; one keystroke causes 0 `LessonNavigator` commits unless progress changed (repeat the F12 probe).

### U5: Typing stage (P0)

- [x] Pick tile size once per lesson from its longest target, not per exercise. Add a smaller size for targets over 8 characters.
- [x] Reserve the stage height for that size, and fixed slots for stats, steps, meaning, and romanization. Stats use tabular numbers and Combo never changes width.
- [x] Replace flashcard tiles with an open row: only the active syllable has a raised tile.
- [x] Apply the four character states. Pass the existing keyboard feedback to the target for the incorrect state.
- [x] Give the SVG and Canvas renderers the same tile look.
- [x] **Check:** the layout test covers 1, 5, 8, 9, and 24 characters.
- [ ] **Check in a browser:** the keyboard's top edge stays in place across a whole mixed-length lesson.

### U6: Keyboard (P1)

- [x] Keycaps get a flat top, a 3px lower edge, and one soft shadow, in a quiet tray.
- [x] The jamo becomes the main label at 18 to 20px, with a clear shifted jamo and English label. F and J keep their markers.
- [x] The next key uses the filled style. When Shift is needed, highlight only the opposite-hand Shift; either Shift is still accepted.
- [x] Remove the 200 ms color transition for new targets and the sparkles. Animate `transform` and `opacity` only.
- [x] **Check:** all `VirtualKeyboard` tests pass, plus one for the Shift highlight; key codes, rows, virtual Shift, sound, and touch behavior are unchanged.

### U7: Hand strip and Focus Mode (P1)

- [x] Turn `FingerPlacementGuide.tsx` from about 190px into a 56px strip: two small hands, the next finger in words, the hint, and a hide button. Highlight the finger with color and a lifted shape.
- [x] When hidden, a small "Show hand guide" button remains. The choice stays on the device.
- [x] Make the finger chart open on click as well as hover, and close with Esc.
- [x] Add Focus Mode to Home, Lesson, Review, and Weak Jamo.
- [x] **Check:** tests for hide, show, and Esc order; the finger mapping table is unchanged.

### U8: Same system on the other learner pages (P1)

- [x] Create `src/components/ui/AppHeader.tsx` and use it on Home and in place of `PageNav`, keeping each page's back link.
- [x] Course Map: units as a connected path with completed/total and one "Continue" button on the current lesson. Locked lessons keep today's behavior.
- [x] Lesson and Review: same practice area. The preview and result lose nested cards.
- [x] Profile, Settings, and the auth modal: shared surfaces, radius, and type scale only.
- [x] **Check:** page tests pass; every route keeps one `h1` and visible focus.

### U9: Level and EXP in the header (P2, logic)

- [x] Add level progress to the Home page data with the existing `progressionOf` and `levelProgress`. This uses the profile already fetched, so it adds no read.
- [x] Show level, bar, and `340 / 620 EXP`, linking to Profile. Below 640px show the level only.
- [x] Let `HomeOutbox` report each confirmed session result so the header updates after the save. Never show EXP before it is confirmed.
- [x] **Check:** tests for a new learner, a legacy profile, a rebirth learner, a level crossing, and a retried job that must not count twice.

### U10: Motion (P2)

- [x] Add `MotionConfig reducedMotion="user"` in `main.tsx`, plus a CSS rule for reduced motion.
- [x] Add the page, sheet, progress, result, EXP, and level-up motion from the table.
- [x] On Home, a level up shows as a short non-blocking notice, because the next lesson starts at once.
- [x] **Check:** motion does not delay input; keystrokes during any animation still count.

### U11: Mascot (P3)

- [x] Use the existing mascot in the banner, empty states, results, and level up. It never appears beside active typing.
- [x] Serve a resized image. The current mascot file is 760 KB and is shown at 224px at most.
- [x] **Check:** the mascot is decorative for screen readers and still with reduced motion.

## 5. Final review by the user

- 360, 768, 1024, 1280×720, and 1440px wide; Light and Dark; Guest and signed in.
- Keyboard only, touch, 200% zoom, and reduced motion.
- Compare typing latency before and after U6 with a browser performance recording. No latency has been measured yet.

## 6. Decisions to confirm

Work follows the recommendation unless the user says otherwise.

1. **Device-only layout preferences (recommended).** Sidebar, hand strip, and Focus Mode go in `localStorage`, as the theme cache does. Syncing them through `UserSettings` would touch saved user data. Record as a new DEC in U4.
2. **Noto Sans KR for UI text (recommended).** It makes keycaps look the same everywhere at the cost of extra font files. The alternative is to keep system fonts.
3. **Highlight one Shift key (recommended).** It teaches the correct hand. Today both light up.
4. **The welcome banner moves below the workspace and gets shorter (recommended).** Practice stays first.

## 7. Out of scope

New learning modes, Daily Quest, achievements, new settings fields, the paused keyboard-opacity setting, Admin redesign, and new mascot art.
