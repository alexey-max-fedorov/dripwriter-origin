# Clankwriter

Two targets: a Plasmo browser extension and a Next.js marketing website (`legacy/`, live on clankwriter.com).

## Version Bump
`./bump-version.sh <version>` — syncs version across all 4 version files at once.

## Extension Source (`src/`)
- `src/popup.tsx` — popup UI wrapper; imports `PopupView`
- `src/PopupView.tsx` — popup UI component
- `src/content.ts` — content script; handles all typing simulation
- `src/lib/frame-probe.ts` — popup-side frame targeting (which frame gets typed into)
- `src/lib/harness/` — one harness per editor: Google Docs, Word on the web, everything else
- `src/lib/cadence.ts` — typing rhythm, typos, false starts, breaks (pure, unit-tested)
- `src/types.ts` — shared types and `DEFAULT_SETTINGS`

Dev: `pnpm dev` | Build: `pnpm build` | Firefox: `pnpm build:firefox` | Package (zip): `pnpm package`
→ See `.claude/extension.md`

## Website Routes (Next.js App Router — `website/`, live on clankwriter.com)
- `/` → `src/app/page.tsx`
- `/api`, `/privacy`, `/license` → rendered from `meta/api/reference.md`, `meta/PRIVACY_POLICY.md` and `LICENSE`; edit those files, not the pages
- `/ai` → `src/app/ai/page.tsx`

The home page demo imports the extension's `src/lib/cadence.ts`, so typing changes show up there too.

Dev: `cd website && pnpm dev`

## Legacy Website Routes (Next.js App Router — `legacy/`)
- `/` → `src/app/page.tsx`
- `/get` → `src/app/get/page.tsx`
- `/privacy` → `src/app/privacy/page.tsx`
- `/license` → `src/app/license/page.tsx`

Dev: `cd legacy && pnpm dev`
→ See `.claude/legacy.md`
