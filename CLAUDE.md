# Workout Coach

An iPhone app that reads workouts and recovery data from Apple Health, prompts the user after each strength workout to log what Health can't see (top sets, and optionally more), and coaches the next session. Read docs/PRODUCT.md for the why, docs/ROADMAP.md for what's next, and docs/DECISIONS.md before changing anything that's already been decided.

@AGENTS.md

## Stack

- Expo (React Native) with TypeScript, Expo Router with routes in `src/app/`.
- Runs in a desktop browser for UI work (`npm run web`) and on iPhone through a development build.
- Local storage is AsyncStorage (localStorage on web). No backend yet.

## Layout

- `src/app/` screens only. `(tabs)/` holds Today, Progress, History and Settings. `onboarding.tsx` is first-run setup (the tabs redirect there until `profile.onboarded`). `log.tsx` is the post-workout logging screen, `pr.tsx` the new-record screen, `share/[exerciseId].tsx` the progress share card, `entry/[id].tsx` the edit screen.
- `src/health/` is the only code allowed to touch health data. `index.ts` exports the active source, which `platform.ios.ts` (Apple Health, via `healthKit.ios.ts`) or `platform.ts` (demo data, `mockHealthSource.ts`) provides.
- `src/system/phone.ios.tsx` holds iPhone-only features: notifications and watching Apple Health for finished workouts. `phone.ts` is the web version that does nothing. Both must export the same names.
- `src/data/` holds user-entered data: types, the `AppData` context and the demo seed.
- `src/logic/` holds pure coaching functions: `progression.ts` (targets, recovery), `trend.ts` (personal trend and lift status), `records.ts` (PRs, weekly recap, plates). Keep them pure and free of React.
- `src/ui/` holds shared components, the dark theme (`theme.ts`, never hard-code colors), the share card and status pills.

## Rules

- Screens never import a specific health source. They use `useAppData()`, which reads from `@/health`.
- Coaching rules live in `src/logic/` and every rule change gets a line in docs/DECISIONS.md.
- Keep logging fast. The default flow for a top-set-only user should be a couple of taps after a workout.
- iPhone-only code goes in `.ios.ts(x)` files with a web twin, so `npm run web` keeps working. See DECISIONS.md.
- Never commit Apple Health exports or any real personal health data. They go in `local-data/`, which git ignores.
- Units are pounds for now.
- Market research and positioning live in docs/MARKET.md. Check new features against it: fast logging, coach don't score, no bloat.

## Working routine

1. Pick the first unchecked item in docs/ROADMAP.md unless told otherwise.
2. Build it, then run `npx tsc --noEmit` and `npm test`, and check it in the browser with `npm run web`. Logic changes in `src/logic/` get tests in `src/logic/__tests__/`.
3. Check the item off in ROADMAP.md and log any notable choices in DECISIONS.md.
4. Commit with a short message describing the change.
