# AGENTS.md

Instructions for AI coding agents working in the Jamozy repository. Applies to any agent/tool (Claude Code, Codex, Cursor, etc.). Claude Code additionally reads `CLAUDE.md`.

## Project Summary

Jamozy is a web-based Korean typing learning app (Hangul + Korean keyboard practice). Read `README.md` first for product scope, MVP checklist, and theme direction. Use the document map below for detailed rules; do not duplicate those specifications here.

Status: the core MVP is complete and post-MVP work is in progress; see `docs/PROGRESS.md`. Guests persist to IndexedDB. Signed-in learners (Email/password or Google) persist to Firestore. Firebase Anonymous Auth is retired for learners (only the `seed` script still uses it); do not reintroduce it.

## Tech Stack (quick reference)

React 19 + TypeScript + Vite, Tailwind CSS 4, React Router, Zustand, Firebase, Zod, Motion, Lucide React, Vitest + React Testing Library, ESLint + Prettier, pnpm, Cloudflare Pages.

## Commands

```bash
pnpm install
pnpm dev
pnpm build                          # exports Home content from live Firestore, then tsc -b && vite build
pnpm vitest run <files>             # focused tests; plain `pnpm test` starts watch mode
pnpm test:rules                     # Firestore Rules suite on the local emulator
pnpm exec tsc -b                    # type check only
pnpm exec eslint <files>
pnpm exec prettier --write <files>  # `pnpm format` rewrites the whole repo; do not run it
```

Check `package.json` before assuming any other script name.

**Scripts that can change the real Firebase project:** `seed`, `admin:grant`, `content:migrate-status`, and `content:backfill-counts`. Never run them without explicit approval for that run.

**Jamo SVG tooling (`jamo-svg:*`):** read "Commands and safety rules" in `docs/research/JAMO_SVG_TAGGER_DESIGN.md` before running any of these scripts or changing review data. Never run `pnpm jamo-svg:seed` on existing data: it re-initializes the review manifest.

## Architecture Rules

Jamozy follows a layered/clean architecture. Respect the direction of dependency:

```
UI / Pages
   ↓
Application / Use Cases
   ↓
Repository Interfaces
   ↓
Local Guest Repositories (IndexedDB) | Firebase Repositories (Firestore)
```

Folder layout (see `README.md` for the full tree):

```
src/
├── app/             # router, route errors, repository wiring (guest or signed-in)
├── domain/          # models, repository interfaces, pure rules; no Firebase imports
├── application/     # use cases, orchestrate domain + repositories
├── infrastructure/  # firebase/, local/ (IndexedDB), static/ (Home export), audio/, jamo-svg/
├── features/        # UI: admin, auth, course, home, lesson, profile, review, settings, typing, dev tools
├── components/ui/   # shared presentation components
└── test/            # fakes, fixtures, and setup
```

Hard rules:

- Keep persistence access out of React UI components. Components call application use cases, never Firestore or IndexedDB directly.
- Access persisted data only through repository interfaces (`domain/repositories`), never through `infrastructure/firebase` or `infrastructure/local` directly from `features/`.
- Keep typing-session state (current keystroke, in-progress lesson) in client state (Zustand), not Firestore.
- Never write persisted learner state per keystroke. Persist submitted results only at meaningful checkpoints (lesson complete, session end, or a completed Home exercise per DEC-043).
- Keep learning content separate from learner state — do not merge them in a single document/model. The target collection paths and field schemas live in `docs/DOMAIN-MODEL.md`.
- Prefer small, focused features over speculative gamification or abstractions. No multiplayer/leaderboard/social code — out of MVP scope.

## Environment

Firebase config lives in `.env.local` (see `README.md` for required `VITE_FIREBASE_*` keys). Never commit `.env.local` or any file containing real Firebase project credentials.

## Working Conventions

- **Approval:** Before changing files, executing a plan, or taking an external action, present the proposed scope and wait for explicit approval, even for small or cosmetic changes. A clear instruction to make a specific change is approval for that scope; do not ask again. Ask first when the scope grows or is ambiguous, or when an action is destructive or irreversible, adds dependencies, changes external services, or affects data outside the workspace.
- If work cannot be completed safely or clearly—because requirements, authority, access, consequences, or a technical constraint are unclear—ask first. Do not force a workaround that changes scope or assumptions.
- Ask for help, request clarification, or use available collaboration when it would improve confidence; do not carry uncertainty alone.
- State the relevant fact and ask the next useful question rather than repeatedly apologizing. Confirmation is more useful than an apology.
- Don't add features, refactors, or abstractions beyond what's asked. This project favors small, focused, calm implementations (see README "Development Principles").
- When adding a new domain concept, add the model to `domain/models`, the interface to `domain/repositories`, the required persistence adapter(s), and an `application/` use case — don't skip layers. Target learner-state behavior must work through either Guest-local or authenticated-Firebase adapters.
- **Testing policy:** Do not create or update automated tests for UI-only work (visual styling, layout, presentation components, or page appearance); the user performs that verification manually. Add automated tests for domain, application, repository, persistence, security-rule, migration, and other non-visual logic. Only change a UI test when the user explicitly asks for it or a UI change also changes non-visual behavior.
- **UI-only changes — verification checklist:**
  1. Do not write or update tests.
  2. Do not run `pnpm test` (full or focused), `pnpm build`, or `tsc -b`.
  3. Do not start the dev server or drive a browser (Playwright, Chrome automation) unless the user asks.
  4. Run only Prettier and ESLint on the touched files, e.g. `pnpm exec prettier --write <files>` and `pnpm exec eslint <files>`.
  5. Hand off: tell the user what to check by eye (pages, widths such as 360px and 1280px, states), and name any existing test that may break because visible text or markup changed.
- For logic, persistence, or security changes, run the focused test command(s) that cover the changed behavior. Do not run the full `pnpm test` suite by default; remind the user to run `pnpm test` locally instead.
- **Build verification:** Do not run `pnpm build` by default; tell the user they can build locally. Never run it for UI-only changes. Run it when the user asks or the change's risk warrants it, and at most once, during final verification of a multi-step plan.
- Record non-obvious architectural choices in `docs/DECISIONS.md`, not as scattered code comments. Update the authoritative topic document when a decision changes its model or policy.
- Track detailed implementation status in `docs/PROGRESS.md`. Read its
  **Open work index** (every item not `Done`) first and open only the section
  you need; when a status changes, update the item's row and keep the index in
  sync. `README.md` carries the high-level MVP/post-MVP overview; keep its
  summary and roadmap aligned with material status changes.
- Log completed non-UI units of work by appending a short entry to the current month's file, `docs/log/YYYY-MM.md` (rules in `docs/COMPLETE-LOG.md`). Do not update the completion log for UI-only visual, layout, or presentation changes. Do not read earlier months to add an entry.

## Document Map

- `README.md` — product overview, scope, theme, architecture overview, and MVP checklist.
- `docs/PROGRESS.md` — current implementation status, blockers, and next work; starts with an Open work index of every item not `Done`; mirrors README's checklist.
- `docs/DOMAIN-MODEL.md` — authoritative target field-level schemas, identities, collection paths, and model constraints.
- `docs/LEARNING-MODES.md` — boundaries and shared-state rules for Learning Path, Review, Practice, and Daily Quest.
- `docs/AUTH-AND-PERSISTENCE.md` — Guest/authenticated session model, adapter selection, retention, and Guest-to-account merge policy.
- `docs/SESSION-AND-HISTORY.md` — `LearningSession` semantics, history versus learner state, retry identity, and aggregation boundary.
- `docs/DECISIONS.md` — accepted, superseded, and rejected architectural/product decisions; check this before reopening a settled choice. Read its index first and open only the entries you need.
- `docs/LEVELING.md` — EXP rewards, Level curve, and Rebirth rules.
- `docs/REQUIREMENT-V1.md` — source requirements for the original MVP; a later accepted decision takes precedence if they conflict.
- `docs/CREDITS.md` — content-source registry and attribution requirements.
- `docs/COMPLETE-LOG.md` — index of the monthly completion logs in `docs/log/`.
- `docs/research/JAMO_SVG_TAGGER_DESIGN.md` — Jamo SVG commands and safety rules, plus the Tagger design: review records, split recipes, blockers, runtime-data boundary.
- `docs/research/HANGUL_SVG_ANALYSIS.md` — glyph-outline measurements behind the Tagger.
- `docs/information/korean_words.txt` — Korean 5800 frequency list that feeds the Tagger queue.
- `docs/information/korean-inflection-sample.md` — inflection/particle syllables the dictionary-form list lacks.
- `docs/releases/README.md` — release-notes format and tag/GitHub pre-release handoff workflow.
- `docs/superpowers/plans/` — implementation plans for completed and in-flight work.
- `CLAUDE.md` — Claude Code-specific workflow additions.

## Data Fetching

- Use React Router loaders for route-owned persisted data.
- Route loaders must call application/use-case functions, not Firebase directly.
- Do not mirror loader data into Zustand.
- Use Zustand only for transient interactive session state such as typing input,
  current exercise, mistakes, timers, and in-progress accuracy.

## Git Releases

- Follow `docs/releases/README.md` when creating release notes or handing off a tag and GitHub pre-release.
- Do not create commits, tags, pushes, or GitHub Releases unless the user explicitly requests the action.

## Git Commit Message

- After completing code changes:
  - Summarize what changed.
  - List important files changed.
  - Mention any remaining concerns or follow-up work.
  - Suggest a concise Git commit message based on the actual changes.
  - Use Conventional Commits format when appropriate.
  - Never run `git commit` unless explicitly requested.
- Never add AI/agent attribution to commits, tags, pull requests, or release notes (for example `Co-Authored-By: Claude …` or "Generated with …"). GitHub counts co-author trailers as repository contributors, and a pushed trailer cannot be removed without rewriting history.
- Never run `git push` (branches, tags, or `--force`) or create a GitHub Release. Prepare the commit or tag locally, then hand the user the exact push/release command to run.

When asked for a commit message:

- Base it only on the diff. If staged changes exist, use only those; otherwise use the unstaged diff. Never mix the two.
- Format: `<type>(<scope>): <summary>`, with a subject of at most 100 characters. Include the scope when it is identifiable, such as `auth`, `home`, or `profile`.
- Describe the effect on the product, not the syntax. Ignore whitespace-only and formatting-only changes.
- If Jira keys appear in the diff, put them after the scope.

Example: `fix(auth): close sign-in modal and avoid duplicate guest migration`
