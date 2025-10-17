# Repository Guidelines

## Project Structure & Module Organization

The component library lives in `src/`, grouped by intent: `components/` for composite widgets, `ui/` for Radix-driven primitives, `hooks/`, `lib/` utilities, `integrations/wagmi/` for wallet wiring, and shared assets under `assets/` and `img/`. Type definitions sit in `types/`, shared styling in `styles/`. Tests reside in `tests/` alongside `setup.ts`, and production bundles land in `dist/`. Use `playground/` and `admin/` (both Vite apps) for local verification surfaces.

## Build, Test, and Development Commands

Prefer `pnpm` (lockfile is committed). Typical workflow:

```bash
pnpm install         # install dependencies
pnpm dev             # watch-and-build library via tsdown
pnpm playground      # launch demo playground on Vite
pnpm admin           # run admin surface for configuration flows
pnpm build           # emit ESM/CJS bundles into dist/
pnpm typecheck       # strict TypeScript pass (no emit)
pnpm test            # Vitest suite with happy-dom
```

## Coding Style & Naming Conventions

Write React + TypeScript with strict compiler settings (`tsconfig.json`). Favor named exports from index barrels (see `src/index.ts`) and colocate component-specific helpers next to their component. Keep imports using double quotes, 2-space indentation, and Tailwind utility classes for styling. Reuse the `cn` helper for conditional classNames. Before committing, ensure `pnpm build && pnpm typecheck` succeed; format using your editor’s Prettier integration to avoid churn.

## Testing Guidelines

Tests belong in `tests/` with filename pattern `*.test.tsx`. The suite runs under Vitest with Testing Library and the `happy-dom` browser shim (`vitest.config.ts`). Mirror component names inside `describe` blocks and assert UI states rather than implementation. When adding new behavior, cover loading, empty, and error states. Use `tests/setup.ts` for shared providers or spies; avoid snapshot tests unless the markup is stable.

## Commit & Pull Request Guidelines

Git history follows Conventional Commits (`feat:`, `chore:`, `fix:`). Summaries should describe intent and scope; include breaking-change notes in the body when relevant. Pull requests require: a concise change synopsis, testing notes (commands run and outcomes), linked issue or ticket, and UI screenshots/GIFs for visible changes. Keep PRs small and focused; mention follow-up tasks explicitly rather than deferring silently.

## Local Demo Surfaces

Use `pnpm playground` to validate user-facing components in isolation and `pnpm admin` for end-to-end flows integrating wagmi configuration. Keep demo data lightweight and anonymized so resurfacing changes stays fast and reviewable.

## 需要注意的点（这个内容不要被覆盖）

1. 使用 tailwindcss 实现，尽量避免 style 标签的写法。
2. 一定要组件化，一个功能抽想化成一个模块来实现
