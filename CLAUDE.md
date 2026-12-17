# Workout Coach

An iPhone app that reads workouts and recovery data from Apple Health, prompts the user after each strength workout to log what Health can't see (top sets, and optionally more), and coaches the next session. Read docs/PRODUCT.md for the why, docs/ROADMAP.md for what's next, and docs/DECISIONS.md before changing anything that's already been decided.

@AGENTS.md

## Stack

- Expo (React Native) with TypeScript, Expo Router with routes in `src/app/`.
- Runs in a desktop browser for UI work (`npm run web`) and on iPhone through a development build.
- Local storage is AsyncStorage (localStorage on web). No backend yet.

## Layout

- `src/app/` screens only. `(tabs)/` holds Today, History, Progress and Settings; `log.tsx` is the post-workout logging screen.
- `src/health/` is the only code allowed to touch health data. `index.ts` picks the active source. `mockHealthSource.ts` is demo data. A HealthKit source gets added here in milestone 3.
- `src/data/` holds user-entered data: types, the `AppData` context and the demo seed.
- `src/logic/` holds pure coaching functions (progression, recovery, stall detection). Keep them pure and free of React.
- `src/ui/` holds shared components and the theme.

## Rules

- Screens never import a specific health source. They use `useAppData()`, which reads from `@/health`.
- Coaching rules live in `src/logic/` and every rule change gets a line in docs/DECISIONS.md.
- Keep logging fast. The default flow for a top-set-only user should be a couple of taps after a workout.
- Never commit Apple Health exports or any real personal health data. They go in `local-data/`, which git ignores.
- Units are pounds for now.

## Working routine

1. Pick the first unchecked item in docs/ROADMAP.md unless told otherwise.
2. Build it, then run `npx tsc --noEmit` and `npm test`, and check it in the browser with `npm run web`. Logic changes in `src/logic/` get tests in `src/logic/__tests__/`.
3. Check the item off in ROADMAP.md and log any notable choices in DECISIONS.md.
4. Commit with a short message describing the change.
