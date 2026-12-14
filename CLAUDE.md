# Cortex — working rules

Cortex is a macOS planner: Tauri 2 (Rust) + React 19, Zustand, Tailwind v4, framer-motion,
dnd-kit, date-fns, SQLite (tauri-plugin-sql). These rules apply to every change, new code
and edits alike. When code you touch breaks a rule, fix it in the same change if it's small;
otherwise leave it and say so.

## Before every commit

```sh
pnpm lint            # ESLint: 0 errors, 0 warnings (react-hooks rules are errors)
pnpm typecheck       # tsc --noEmit
pnpm test            # vitest (TZ=Europe/Berlin)
pnpm format:check    # Prettier
cd src-tauri && cargo clippy --all-targets -- -D warnings && cargo test
```

CI (`.github/workflows/ci.yml`) runs exactly these on every pull request. Don't silence a
rule with `eslint-disable`; fix the code (the React docs patterns: derive state, adjust state
during render, move ref access into effects/handlers).

A change that alters behaviour comes with a test when the logic is testable: anything in
`src/lib/`, stores, Rust parsing/mapping. Bug fixes get a test that fails without the fix.

## Where code goes

| Folder                   | Holds                                                                                                                                                                                                                                                                | Must not                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/lib/`               | Pure logic, each module with a `*.test.ts`: parsing, dates (`date.ts`), times (`time.ts`), formatting (`format.ts`), planning, timebox layout, stats, colours (`colors.ts`), layout constants (`layout.ts`), platform (`platform.ts`), DB migrations, the task repo. | Import React, components or stores. Exception: `actions.ts`, the bridge from UI entry points to stores. |
| `src/store/`             | Zustand stores: state + the operations that change it. Big stores are split into slices/modules (`store/tasks/`, `store/integrations/`) behind one unchanged public hook.                                                                                            | Render, format for display, or touch the DOM.                                                           |
| `src/hooks/`             | Hooks that wire stores/Tauri/DOM to components (shortcuts, app events, drag & drop, background jobs, local editing state).                                                                                                                                           | Hold business rules — put them in `lib/`.                                                               |
| `src/components/<area>/` | UI, grouped by area; sub-parts in a sub-folder (`brain-dump/item/`, `settings/sections/`). Shared primitives in `components/ui/` (Toolbar, IconButton, Tooltip, `icons.tsx`).                                                                                        | Export non-component helpers or constants — those belong in `lib/`.                                     |
| `src/test/`              | Test helpers: pinned clock, store reset with a fresh in-memory task repo.                                                                                                                                                                                            | Ship in the app.                                                                                        |
| `src-tauri/src/`         | One module per concern (`caldav`, `google`, `ical`, `secrets`, `desktop`, `quick`, `events`). Commands are thin; logic lives in plain functions with unit tests.                                                                                                     | `unwrap()`/`expect()` outside tests and startup.                                                        |

## Size and shape

- A component or function does one thing: aim for ≤ 150 lines per component, ≤ 60 per
  function, ≤ 300 per file. Past that, split (sub-components, hooks, `lib/` helpers).
  Known exceptions to shrink when next touched: `parseTask`, the `integrationStore`
  creator, `useBackground`, `useDragDrop`, and the Rust files `ical.rs`, `google.rs`, `caldav.rs`.
- No copy-paste: the second time a helper, icon, colour or constant appears, extract it
  (`lib/` for logic and values, `components/ui/` for UI, `components/ui/icons.tsx` for SVGs).
- Names say what something is or does. Comments explain _why_, not what, in the existing
  short style.

## Behaviour and data

- **Never swallow errors.** No empty `catch {}` / `.catch(() => {})`. Handle it (toast,
  fallback state, `console.error`) or write one line saying why ignoring it is safe.
- **Tasks are stored through `TaskRepo`** (`lib/taskRepo.ts`; SQLite in Tauri, in-memory in
  the browser and tests). Write failures are logged and shown once as a toast; the in-memory
  change still happens.
- **SQLite schema:** append a numbered migration to `lib/migrations.ts`; never edit or
  reorder a shipped one. Migrations must work on a fresh install _and_ on every existing
  user database (`PRAGMA user_version`).
- **Supabase schema:** append a migration to `supabase/migrations/` (applied with
  `supabase db push --remote`, and by the GitHub integration on merge to `main`). Every table
  enables row level security and grants its API access explicitly (`grant select … to
authenticated`): this project gives new tables no access by default. Never grant `anon`.
- **Persisted Zustand stores** have a `version`; when the saved shape changes, bump it and
  add a `migrate` with a test that old saved data loads correctly (see `store/persist.test.ts`).
- **Undo:** user-visible task changes go through `taskStore` operations so they can be undone;
  multi-step actions use `batch`, and every task a batch changes must be `record`ed.
- **Platform checks:** `isTauri` from `lib/platform.ts` only.
- **Components read state with selectors** (`useStore((s) => s.x)`, `useShallow` for derived
  arrays). `getState()` only in event handlers, actions and non-React code.
- **Dates/times:** use `lib/date.ts` (`toYmd`, `todayYmd`) and `lib/time.ts` / `lib/format.ts`;
  don't hand-roll `yyyy-MM-dd` or `padStart` formatting.

## Free and paid

Cortex is local-first. The free plan is the whole app on one device, with no account and no
network, forever. A paid plan (Pro) only adds features on top of that.

- **Free never breaks.** Nothing on the free path may need an account, a network call or our
  servers. Startup, tasks, labels, settings, integrations and backups work offline and logged
  out. Sync code runs only when the plan includes `sync`; without it, the change log just fills
  locally (it's an upsert per field, so it stays bounded).
- **A plan ending never costs data.** When Pro lapses, paid features stop (sync pauses); local
  data stays, fully editable. Never lock, hide or delete what the user made.
- **Every paid feature is registered** in `PAID_FEATURES` (`lib/plans.ts`) with its plan, a
  label and a one-line pitch (both i18n keys). Settings › Plan lists them from there.
- **Gate in one of three ways**, never with ad-hoc plan checks:
  - UI: `<PaidGate feature="…">` (shows `LockedFeature` with "See plans" otherwise), or
    `usePaidFeature('…')` when the control should stay visible but behave differently.
  - Entry points (shortcuts, palette, menus): `if (!requirePaid('…')) return;` from `lib/actions.ts`.
  - Non-React code: `canUseNow('…')` from `store/planStore.ts`.
- **The client check is only UX.** Anything a paid feature gets from our servers is enforced
  there (the server checks the plan); assume a patched client.
- **The plan is device-only state** (`planStore`, persisted as `cortex-plan`), set from what
  the account server returns. It's never in `SYNCED_SETTINGS` or the change log. A paid plan
  stays on `GRACE_DAYS` past `paidUntil`, so being offline at renewal doesn't switch it off.
- To try paid features, give your own account a Pro row in `entitlements` (SQL editor, as
  the service role); there's no client-side switch, so the server checks get tested too.

## UI

- Every user-facing string goes through `t('…')` (or `translate`) with a Turkish entry in
  `src/i18n/index.ts` — including `title`, `aria-label`, `placeholder` and toasts. Use `{n}`
  style placeholders and `.replace` for numbers.
- Colours, radii, shadows come from CSS tokens (`var(--…)`) in `src/index.css`. Fixed colours
  that have no token (priority, error, attention) live once in `lib/colors.ts`. The quadrant,
  label and keyword-highlight palettes are the only other palettes.
- New styling uses Tailwind classes (`text-(--ink)`, `bg-(--surface)`, `rounded-(--radius-sm)`);
  `style={{}}` only for runtime values and things framer-motion animates. An inline `color`
  or `background` overrides the element's own `hover:` class — put resting colours in classes
  when a hover state exists.
- Icon-only buttons use `IconButton` with a `title` (and `hint` when the action isn't
  obvious); tooltips come from `components/ui/Tooltip.tsx`.
- Animations: short (≤ 250 ms), no layout jumps, respect reduced motion (`MotionConfig`).
  Don't wrap a view swap in `AnimatePresence mode="wait"` — it waits for every exit inside.
  A component that animates out must sit directly under the `AnimatePresence` that removes
  it (no second `AnimatePresence` in between, e.g. inside a portal).
- UI changes are checked in the running app (`pnpm tauri dev`), light and dark theme.
- `pnpm tauri dev` runs **Cortex Dev** (`com.umut.cortex.dev`, see `scripts/tauri.mjs`): its own
  database, settings and sign-in, apart from the installed Cortex. Keep it that way; a dev build
  must never migrate or sync the user's real data.

## Releases

- Version lives in `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` —
  bump all three together (and `Cargo.lock` via `cargo update -p cortex`).
- Every release adds a `CHANGELOG.md` section in the existing format: `## vX.Y.Z — YYYY-MM-DD`,
  English (`### New / Improved / Changed / Fixed`, bold-lead bullets), a `---` line, then the
  same in Turkish (`### Yeni / İyileştirmeler / Değişiklikler / Düzeltmeler`). The landing page
  and the release workflow parse this exact structure; Prettier ignores the file on purpose.
- Pushing `main` to `stable` builds and publishes the release.

## Secrets

`.env` files stay git-ignored. Never print or commit Google client IDs/secrets or account
credentials.
