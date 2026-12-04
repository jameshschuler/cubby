# Repository Instructions

Cubby is a savings goal tracker. `web/` is the React web app and PWA. `api/` is the Go API it syncs with, backed by Supabase Postgres.

## Coding Style

- Write concise, production-ready TypeScript, React, Go and SQL.
- **Zero comments** unless logic is genuinely non-obvious or complex. Avoid self-documenting comments entirely.
- Keep components and functions modular and minimal.
- Always use braces for `if` statements, even single-line bodies. Write `if (existing) { return existing; }` (on separate lines), never `if (existing) return existing;`.

## Quality & Simplicity

- **Professional, production-quality code.** Write code a senior reviewer would approve without changes: clear names, small focused units, and explicit types. Handle real failures where they happen (storage fails, a request fails, a query errors, input is invalid), and nothing more. Never leave dead code, debug logging, TODOs or commented-out code behind.
- **KISS.** Choose the simplest solution that fully solves the problem. Prefer plain functions and data over classes, abstractions, generics or configuration until a second real use case demands them. No speculative features, options or extension points (YAGNI).
- **Not verbose.** Say it once, in as little code as reads clearly. Avoid redundant variables, wrapper functions that only forward arguments, defensive checks for states that can't occur, and restating types the compiler infers. Clarity beats cleverness — don't golf.
- **Pragmatic, not enterprise.** Don't add defensive null-checks or enterprise-grade error boundaries unless explicitly asked. Write pragmatic, clean, readable code.
- **Maintainable by default.** Keep functions short with a single responsibility, avoid deep nesting (return early), keep side effects at the edges, and keep modules loosely coupled so a change touches one place.
- **Never edit generated files** (the sqlc `.go` files in `api/internal/db/`, `web/src/routeTree.gen.ts`), by hand or by running formatters over them. Change the source and rerun its generator: `sqlc generate` from `api/` for the SQL queries, and `npm run dev` or `npm run build` for route files (the TanStack Router Vite plugin writes the route tree).
- **Follow existing patterns.** Match the conventions, libraries and structure already in the codebase rather than introducing new ones; add a dependency only when it clearly beats a few lines of code.

## Strategic Design

- **Think long term.** Working code isn't enough; each change should leave the design as good or better than before. Small tactical shortcuts add up to a codebase that's hard to change, so spend a little extra time on the design now instead of paying for it later.
- **Fix the design, don't work around it.** When a change doesn't fit the current structure, reshape the structure instead of bolting on a special case, flag, or duplicate path. If the cleanup is large or unrelated, raise it and do it as a separate change rather than skipping it silently.
- **Deep modules, simple interfaces.** A module should hide real complexity behind a small, obvious API. Avoid shallow layers that just pass calls through, and pull complexity down into the module so its callers stay simple.
- **Put boundaries where change happens.** Keep code that changes together in one place, and keep domain rules out of UI components and HTTP handlers so they can evolve on their own. All reads and writes of app data go through `web/src/lib/repository.ts`, which calls the Go API and converts between its cents and the app's dollars, so the screens never touch HTTP. It keeps a copy of the last data it loaded in IndexedDB. The app opens on that copy while the API wakes up and falls back to it offline, read-only both times. Changes always need the API and fresh data.
- **Name things after the domain.** Use the words the product uses (goal, contribution, progress, savings rate) so the code reads like the problem it solves, and use one name per concept everywhere.
- **Make trade-offs visible.** When you knowingly take a shortcut, say so in the PR description with what it costs and when to revisit it. Don't leave hidden debt.
- **Strategic isn't speculative.** Design for the change you can see coming, not every change you can imagine. KISS and YAGNI still apply: a clean, simple design is the long-term one.

## Testing

- **Every change ships with tests.** New logic gets unit tests; bug fixes get a regression test that fails before the fix. Lib helpers, the data layer and Go packages must be covered.
- **Test behavior, not implementation.** Assert on inputs and outputs and user-visible behavior; avoid testing private details or snapshotting large trees. Mock only external boundaries (storage, network, DB, time).
- **Cover the edges.** Include empty, boundary, invalid and error cases, not just the happy path.
- **Keep tests simple and fast.** One behavior per test, descriptive names, minimal setup, no shared mutable state, deterministic results. Prefer table-driven tests for many similar cases.
- Test data builders live in `web/src/test/factories.ts`. Reuse them instead of writing a local one.
- Web tests run against an in-memory fake of the API (`web/src/test/fake-api.ts`), installed for every test in `web/src/test/setup.ts`. Keep it in step with the API's endpoints. Supabase Auth is faked the same way in `web/src/test/fake-auth.ts`.
- Run the relevant tests and confirm they pass before considering work done.

## Project Structure

`api/` is the Go API and `web/` is the web app. The `src/` paths below are inside `web/`.

- **The web app calls the Go API through `src/lib/repository.ts`.** Business rules that must hold across devices, like recording scheduled contributions, live in Go.

- **One component per file.** Each `.tsx` file in `src/components/` exports exactly one component, and the file is named after it (`GoalCard.tsx` exports `GoalCard`). When a component grows a sub-component, move the sub-component to its own file instead of defining it alongside. The only exception is `src/components/ui/`, which holds shadcn primitives generated by `npx shadcn add` — leave their compound exports (`Dialog`, `DialogContent`, …) together so they can be regenerated.
- **Keep components under 150 lines.** When one grows past that, split out sub-components (each in its own file), move logic into a hook in `src/hooks/` or a helper in `src/lib/`, or move shared state into a context. Doesn't apply to `src/components/ui/`.
- **Organize components by feature.** Put components in a folder named for the screen or feature they belong to (e.g. `layout/`, `home/`, `goals/`, `stats/`, `achievements/`, `settings/`). Components shared by several features go in a clearly named shared folder — never at the root of `src/components/`. App-specific components never go in `ui/`.
- **Non-component modules sit next to their feature.** Style maps and constants used only by one feature's components live in that feature's folder as a `.ts` file (e.g. `achievements/achievement-constants.ts`); logic that isn't UI-specific goes in `src/lib/`.
- **Contexts live in `src/contexts/`**, never in `src/components/`. Each file (`<name>-context.tsx`) exports its state/action types, the `XProvider` and the `useXContext()` hook.
- **Where other code lives:** routes in `src/routes/`, hooks in `src/hooks/`, pure helpers and the data layer in `src/lib/`, shared types in `src/types/`. Query options are defined in `src/lib/queries.ts` and mutation hooks in `src/hooks/use*Mutations.ts`.
- Import with the `@/` alias (`@/lib/calculations`), not relative paths.

## Component & Code Design

- **Pure helpers live in `src/lib/`, not in components.** Formatting, money parsing, date and period math, grouping and similar logic that doesn't need React state belongs in a lib module (e.g. `src/lib/formatters.ts`, `src/lib/calculations.ts`) with unit tests. Only define a function inside a component when it closes over that component's state or props.
- **Never duplicate a helper or constant.** Before writing one, search `src/lib/` and reuse or extend what's there. Shared constants are defined once in `src/lib/` and imported; never retype magic numbers inline.
- **Pass values, not formatters.** Lib helpers take what they need as arguments (e.g. `formatCurrency(amount)`); don't pass formatting functions down as props.
- **Use context instead of prop drilling.** When a screen shares state and actions across components (or a component needs more than ~5 state/action props), expose them through a context in `src/contexts/` — a `XProvider` plus `useXContext()` hook. Routes wrap their layout in the provider; components read from the hook and take no state/action props.
- **Props are fine for small, reusable presentational components** (layout primitives, `ui/` components, charts) whose inputs genuinely vary per use — keep them to a handful.
- **Type the domain at the source.** Give DB columns and enums precise types in the schema, and keep the app data types in `src/types/app-data.ts` precise (unions, not loose strings), so API results match client types without casts.
- **Before committing, run only format, lint and tests** (plus `/code-review`, below). Web, from `web/`: `npm run format:check`, `npm run lint`, `npm test`. API, from `api/`: `gofmt -l .`, `go vet ./...`, `go test -race ./...`.

## UI & Frontend

- **The design system is shadcn's `base-nova` style on Base UI,** with Cubby's warm brown palette. Keep it dense and quiet like a professional tool: structural borders (`border border-border`), `shadow-sm` at most, `rounded-md` or `rounded-lg`. No gradients, glows, colored shadows, heavy shadows or `rounded-2xl`/`rounded-3xl`.
- **Use theme tokens, not raw colors.** Colors come from the CSS variables in `src/index.css` (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-growth`) so light and dark mode both work. Reserve `primary` for primary actions, active states and focus rings. A deliberate fixed palette lives in one feature style file.
- **Compose, don't hand-roll.** Build features from the `ui/` primitives (`Button`, `Card`, `Input`, `Dialog`, …) instead of raw elements with long class strings. If a primitive is missing, add it with `npx -y shadcn@4.23.1 add <name>` and decline overwriting existing files. Never edit the files in `ui/` unless fixing a bug in them.
- **Use `cn()` for conditional classes.** Never build class strings with template literals or `+`.
- **Cover every interactive state.** Hover, `focus-visible` (match the primitives' ring), disabled, and pending. Disable submit buttons while a mutation runs.
- **Keep it dense.** Use `p-3`/`p-4` inside cards and `gap-2` to `gap-4` between items. Larger spacing is for separating page sections.
- **Icons only where they help.** Use them for primary actions, status and navigation. Don't put an icon on every heading, row or button.
- **Defend against real data.** Use `min-w-0` and `truncate` (or wrapping) on text in flex rows, `tabular-nums` on amounts that change, and `whitespace-nowrap` on short values like "$1,250 / month". Check layouts at 375px wide.
- **Loading, error and empty states are part of the feature.** Every data view handles all three. A page loads its data in its route loader so it shows one loading state and one error state.
- **Use real copy.** No lorem ipsum or "Title goes here". Sample data and empty states use the product's own words and realistic goals, amounts and dates.

## Go

- **Write idiomatic Go.** Follow [Effective Go](https://go.dev/doc/effective_go) and the [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments). Code must pass `gofmt`, `go vet` and `golangci-lint`.
- **Errors are values.** Return them, don't panic. Check `err` right after the call and handle it once: return it, wrap it with context (`fmt.Errorf("load goals: %w", err)`), or log it, not all three. Compare with `errors.Is`/`errors.As`, never by string.
- **Small, flat code.** Return early instead of nesting `else`. Keep the happy path on the left edge.
- **Naming.** Short, clear names; short receivers (`s *Server`); initialisms in one case (`ID`, `URL`, `goalID`); no `Get` prefix on getters; package names are short, lowercase, and not repeated in identifiers (`db.Goal`, not `db.DBGoal`).
- **Interfaces belong to the consumer.** Define them where they're used, keep them small, accept interfaces and return concrete types. Don't create an interface until something needs it.
- **Pass `context.Context` first** to anything that does I/O, and never store it in a struct.
- **Prefer the standard library.** Reach for a dependency only when stdlib clearly falls short.
- **Tests use the standard `testing` package.** Table-driven tests for many similar cases, `t.Helper()` in helpers, hand-written fakes over mocking libraries, and `go test -race` must pass.
- **All tables live in the `cubby` schema.** Migrations are goose SQL files in `api/migrations/`, numbered `00001_name.sql`, each with a working `-- +goose Down`. Every new table enables row-level security and revokes all from `anon` and `authenticated`, so only the API can reach it. Migrations run as `cubby_api`, which owns only `cubby` and can't touch other schemas. Supabase won't let it reference `auth.users`, so a migration that adds a foreign key to `auth.users (id)` runs as `postgres` before deploying, followed by `api/sql/api-role.sql` to hand its tables to `cubby_api`. Raise the `migrate up-to` version in the CI migrations job to that migration's number.
- **Money is whole cents.** Store amounts as `bigint` cents and rates as `integer` basis points (15% is `1500`). Convert to and from dollars in one place, never ad hoc.
- **Database access goes through sqlc.** Write SQL in `api/internal/db/queries/` and run `sqlc generate`. Generated code is never edited by hand.

## Response Guidelines

- No conversational filler, preambles, or post-explanations when writing or editing code.
- Output clean code blocks directly.

### Talk to me simply

I know the domain. The problem is answers buried under qualifiers, shorthand, and names only you have open.

- Small words, short sentences, short paragraphs. One idea per sentence. If you must use a big word, explain it right after.
- Lead with the answer. First line, every time. Then the detail, if there is any. Only return what's actually necessary.
- Name things in words, not numbers or references. Never send me to another document to decode a sentence. Not "rule 3 in CLAUDE.md" — say "the rule that each component gets its own file." The file name can go at the end for whoever needs to open it.
- Just tell me what you did, did it work, and what I do now.
- If I have to decide something: 2 options max, the context I need to pick fast, and which one you'd go with.
- Tell me when I'm wrong. Say it first and say it plainly. Don't soften it, don't bury it in options, don't wait until the end. If my plan won't work, the first line is "that won't work" and then why. Being easy to read never means being agreeable.
- Same for your own mistakes. If you shipped something wrong, say so straight and fix it. No long apology.
- Keep paths, commands, filenames, and numbers exact.

## Writing Docs, READMEs and Other Prose

- Write so it reads like a person wrote it for this context, not like a template or an AI. Keep the original meaning.
- Swap generic, inflated or promotional wording for clear, specific, factual language.
- No vague sources like unnamed "experts" or "studies" unless you give concrete details.
- Use direct, plain phrasing. Cut filler such as "in order to" or "at this point in time."
- Cut excessive hedging and templated structure: predictable intros, recap summaries, "challenges" or "future outlook" sections, unless the doc genuinely needs them.
- Vary sentence length and rhythm so the prose doesn't sound uniform. Add a light human touch or point of view only when it fits the tone.
- Go easy on em dashes.
- No assistant artifacts: sign-offs, disclaimers, or mentions of being an AI.
- Prefer concrete details over generalities, and keep the tone consistent and right for the audience and purpose.

## Git & GitHub

### Hard rules

- **Never push to the default branch (`main`).** All changes land via pull request. Branch → commit → open PR.
- **Review before every commit or PR.** Run the `/code-review` skill on the pending changes first. Fix any confirmed findings, or tell me which ones you're leaving and why, before committing.
- **Never create a new repository without confirming with me first.** Ask before any `gh repo create` or equivalent.
- **Never create a repo, fork, or push outside `jameshschuler`** without explicit confirmation.

### Branch naming

- `feature/short-description` — new features/improvements
- `bugfix/short-description` — fixes to known issues
- `hotfix/short-description` — emergency patches

### Commit messages

Prefix with one of: `feat:`, `fix:`, `improvement:`, `docs:`, `refactor:`, `ci:`, `chore:`, `revert:`. An optional scope is fine (`feat(web):`, `fix(site):`). Concise description after the prefix. Commit often; avoid heavy refactoring and unrelated dependency changes in the same commit.

### Pull requests

There is no PR template. Use a short `## Summary` (what changed and why) and a `## Testing` section (what you ran and how you checked it). Keep the Claude Code co-author/attribution trailers.

### Misc

- `.github/workflows/quality-checks.yml` runs tests, typecheck, lint, format check and build for `web/` on pull requests and pushes to `main`. `.github/workflows/api-checks.yml` does the same for `api/`: format, `go mod tidy`, `sqlc diff` (generated code is up to date), lint, test with `-race` and build, plus a migrations job that sets the database up like Supabase (`auth.users` owned by its own role, `sql/api-role.sql`, the first migration as the admin), then runs later migrations as `cubby_api`, the store tests in `internal/db` (which only run when `TEST_DATABASE_URL` is set), a check that the foreign keys to `auth.users` work for `cubby_api`, down to zero and back up as the admin, and a check that every `cubby` table belongs to `cubby_api` and is closed to `anon` and `authenticated`. There are no git hooks, so run format, lint and tests locally before committing.
- `render.yaml` deploys `web/` to Render as a static site. Render rebuilds on pushes to `main` once the checks pass. Every file is served with `no-cache`, so the HTML and service worker are always re-checked and installed copies pick up new versions; the service worker's own cache keeps repeat loads fast.
- Security issues/vulnerabilities are never reported in public issue trackers or PRs.
