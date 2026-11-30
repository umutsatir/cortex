# Cortex — working rules

Cortex is a macOS planner: Tauri 2 (Rust) + React 19, Zustand, Tailwind v4, framer-motion,
dnd-kit, date-fns, SQLite (tauri-plugin-sql). These rules apply to every change, new code
and edits alike. When existing code you touch breaks a rule, fix it in the same change if
it's small; otherwise leave it and mention it.

## Before every commit

```sh
pnpm lint          # ESLint, must have no errors
pnpm typecheck     # tsc --noEmit
pnpm test          # vitest (TZ=Europe/Berlin)
cd src-tauri && cargo clippy --all-targets -- -D warnings && cargo test
```

CI runs the same on every pull request. A change that alters behaviour comes with a test
when the logic is testable (anything in `src/lib/`, stores, Rust parsing/mapping).

## Where code goes

| Folder | Holds | Must not |
|---|---|---|
| `src/lib/` | Pure logic: parsing, dates/times, planning, formatting, stats. Each module has a `*.test.ts`. | Import React, components or stores (except `actions.ts`, the bridge from UI to stores). |
| `src/lib/actions.ts` | App-level actions used by several entry points (inputs, palette, shortcuts). | Hold UI. |
| `src/store/` | Zustand stores: state + the operations that change it. One concern per store/slice. | Render, format for display, or talk to the DOM. |
| `src/hooks/` | React hooks that wire stores/Tauri to components (effects, listeners). | Hold business rules (put them in `lib/`). |
| `src/components/<area>/` | UI, grouped by area. Shared primitives in `components/ui/`. | Export non-component helpers — those belong in `lib/`. |
| `src-tauri/src/` | One module per concern (`caldav`, `google`, `ical`, `secrets`, `desktop`, `quick`). Commands are thin; logic lives in plain functions with unit tests. | `unwrap()`/`expect()` outside tests and startup. |

## Size and shape

- A component or function does one thing. Aim for ≤ 150 lines per component, ≤ 60 per
  function; past that, split (sub-components, hooks, `lib/` helpers).
- A file ≤ ~300 lines. Big settings/detail panels get one file per section.
- No copy-paste: the second time a helper, icon or style appears, extract it
  (`lib/` for logic, `components/ui/` for UI, `components/ui/icons.tsx` for SVG icons).
- Names say what something is or does; no abbreviations beyond the usual (`id`, `ev`, `e`).
- Comments explain *why*, not what. Keep the existing short-comment style.

## Behaviour and data

- **Never swallow errors.** No empty `catch {}` / `.catch(() => {})`. Either handle it
  (toast, fallback state) or write one line saying why ignoring it is safe.
- **Persistence:** SQLite changes go through numbered migrations in `src/lib/db.ts`;
  persisted Zustand stores have a `version` and a `migrate` when their shape changes.
- **Undo:** user-visible task changes go through `taskStore` operations so they can be undone
  (`batch` for multi-step actions).
- **Platform checks:** use `isTauri` from `src/lib/platform.ts`, never re-declare it.
- **Components read state with selectors** (`useStore((s) => s.x)`, `useShallow` for
  derived arrays). `getState()` only in event handlers, actions and non-React code.

## UI

- Every user-facing string goes through `t('…')` (or `translate`) with a Turkish entry in
  `src/i18n/index.ts` — including `title`, `aria-label` and toasts.
- Colours, radii, shadows come from CSS tokens (`var(--…)`) in `src/index.css`; no raw hex
  in components (the quadrant/label palettes are the exceptions, defined once).
- New styling uses Tailwind classes; `style={{}}` only for values computed at runtime.
  Convert old inline styles in files you're already changing.
- Icon-only buttons use `IconButton` with a `title` (and `hint` when the action isn't
  obvious); tooltips come from `components/ui/Tooltip.tsx`.
- Animations: short (≤ 250 ms), no layout jumps, respect reduced motion (`MotionConfig`).
  Don't wrap a view swap in `AnimatePresence mode="wait"` — it waits for every exit inside.

## Releases

- Version lives in `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json` —
  bump all three together.
- Every release adds a `CHANGELOG.md` section in the existing format: `## vX.Y.Z — YYYY-MM-DD`,
  English (`### New / Improved / Changed / Fixed`, bold-lead bullets), a `---` line, then the
  same in Turkish (`### Yeni / İyileştirmeler / Değişiklikler / Düzeltmeler`). The landing page
  and the release workflow parse this exact structure.
- Pushing `main` to `stable` builds and publishes the release.

## Secrets

`.env` files stay git-ignored. Never print or commit Google client IDs/secrets or account
credentials.
