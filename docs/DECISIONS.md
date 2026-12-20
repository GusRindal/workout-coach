# Decisions

A running log of choices and why. Newest at the bottom. Add a line whenever something is decided, so it doesn't get relitigated later.

**2026-12-16. Expo (React Native) instead of native Swift.** The UI and logic can be tested in a browser on any PC, and only Health access, notifications and builds need the Mac. It also leaves the door open to Android through Health Connect.

**2026-12-16. All health data goes through `src/health/`.** Screens use the `HealthSource` interface, so demo data, HealthKit and anything else are interchangeable.

**2026-12-16. Free Apple account for personal testing.** HealthKit and local notifications work with the free "Personal Team". The cost is re-installing every 7 days and no sharing. Pay the $99/year only when it's time for TestFlight.

**2026-12-16. Local storage only for now.** AsyncStorage on the device. No accounts or backend until the beta needs sync.

**2026-12-16. Progression rule is double progression in a 4 to 8 rep range.** If the last top set was under 8 reps, suggest one more rep at the same weight. At 8 reps, add the exercise's weight increment and drop to 4 reps. It's simple and easy for a user to understand.

**2026-12-16. Low recovery means "match last time".** Recovery is "low" if sleep the night before was under 6 hours, or HRV is more than 15% below the previous 14-day average. Recovery is judged on the date of the workout being logged, not the date of logging.

**2026-12-16. Stalled means no new best estimated 1RM in the last 3 sessions** (needs at least 5 sessions). Estimated 1RM uses the Epley formula, weight × (1 + reps / 30).

**2026-12-16. Pounds only for now.** Add a kg setting before the beta.

**2026-12-16. Judge each person against their own history.** The fixed rules above (double progression in 4 to 8 reps, the 3-session stall check, the sleep and HRV cutoffs) are a starting point only. Progress rates differ a lot by training age, age, diet, drugs, sleep and stress, and real progress comes in waves rather than every week. So coaching moves to these principles.
- Each lift's expected rate of progress is learned from that user's smoothed e1RM trend over several weeks. Single sessions never decide anything alone.
- "Stalled" means flat for longer than that lift's normal ups and downs, and what counts as flat depends on the training phase (on a cut, holding strength is success).
- Holding the same weight is a normal suggestion, not a failure.
- An optional effort rating (RPE or reps left) is the main extra input, because a top set alone can't show whether it was easy or a grinder. It stays optional so logging stays fast.
- Recovery data is a soft hint. It only keeps influencing suggestions for a user if it actually predicts their performance.
- The fixed rules remain the fallback for new users until there's enough history.

**2026-12-16. Editing past entries.** Tapping an entry opens `entry/[id]`, where the top set, other sets and note can be changed. The date, exercise and linked workout stay fixed: to fix those, delete the entry and log it again. Delete needs a second tap on the same button instead of a system alert, because React Native's `Alert` does nothing on web. Deleting an entry that was linked to a Health workout puts that workout back in "Waiting to be logged".

**2026-12-16. What counts as a session in History.** A session is every entry logged against one Health workout. Manual entries on the same local day count as one session. History is its own tab, newest first, grouped by month, and uses a `SectionList` so it stays fast with years of entries. Sessions older than the 60-day Health lookback show "Strength workout" instead of the workout's name and duration.

**2026-12-16. Unit tests with jest-expo.** This is the setup the Expo docs recommend for SDK 58 (Jest 30). `npm test` runs once; `npm run test:watch` watches. Tests live in `__tests__/` next to the code. Never put them under `src/app/`, because Expo Router treats every file there as a screen. Because TypeScript 6 no longer loads every `@types` package by default, `tsconfig.json` lists `"types": ["jest"]`. The progression tests pin each rule above to its exact boundaries: 6 h of sleep exactly is fine, HRV at exactly 85% of baseline is fine, 8 reps moves weight up, and tying the old best counts as stalled. When one of those rules changes on purpose, change its test in the same commit.

**2026-12-16. Finished browser version, shaped by market research.** docs/MARKET.md has the research. The main calls were these.
- Positioning: the lifting log for people who hate logging. About ten seconds per session, no social feed, no account, data stays on the device, CSV export.
- Coach, don't score. Every status comes with a plain sentence and an instruction. Today shows one call (good to push, hold today, deload, train around it).
- Dark theme with one volt accent (`src/ui/theme.ts`). All colors come from the theme. Don't hard-code colors in screens.
- PR cards are the growth channel. Records are best e1RM, heaviest top set, and most reps at a weight or heavier. A lift's first log is never a record. Records use plain Epley so they match the bar.
- Pricing direction: free core logging, one paid tier for coaching with a lifetime option. Not built yet.

**2026-12-16. How suggestions work now (`suggestNextTopSet`).** Checked in this order. Injured gives no target. Deload gives about 90% of the last weight, rounded to the increment. Low recovery matches last time. A max-effort last top set matches last time. On a cut, match last time unless it had 2+ reps left, then add a rep. Otherwise double progression in 4 to 8 reps, except that 2+ reps left adds weight at the same reps. No jump may exceed 10% of the last weight; if it would, the app adds a rep instead.

**2026-12-16. How lift status works (`src/logic/trend.ts`).** Effort-adjusted e1RM treats reps left as extra reps to failure. A weighted least-squares line over the last 8 weeks gives the weekly rate and the scatter ("noise"). The expected rate starts from training age (under 1 year 1.5% a week, 1 to 3 years 0.6%, 3+ years 0.25%) and blends toward the person's own 26-week rate as sessions pile up (full trust at 12). Phase multiplies it: bulk 1.25, maintain 0.5, cut 0. Deload and injured switch judgement off ("Paused"). Over the last 4 weeks, a drop bigger than 1.5 times the noise (at least 2.5%) is "Dropping". Change smaller than the noise with no new best in those 4 weeks is "Holding" when the phase expects nothing, otherwise "Stalled" (needs 2.5+ weeks of data). Everything else is "Progressing", with pace compared to expected. Fewer than 3 points or 2 weeks is "Learning".

**2026-12-16. Week streak, not day streak.** The recap counts consecutive weeks with at least one session. Daily streaks punish rest days, which fits badly with the recovery and "maintenance" trend in the research. A week with no session yet doesn't break the streak until it's over.

**2026-12-16. Data migration.** `migrate()` in AppData fills in fields added later, like `profile`. Saved data from before onboarding existed gets `onboarded: false`, so setup runs once.

**2026-12-18. iPhone code lives in `.ios` files.** Metro loads `name.ios.ts(x)` on iPhone and `name.ts(x)` everywhere else. `src/health/platform.ios.ts` picks the Apple Health source and `src/health/platform.ts` picks demo data. `src/system/phone.ios.tsx` holds notifications and workout watching, and `src/system/phone.ts` is the do-nothing web version with the same exports. The web build never loads HealthKit or notification code, so browser testing keeps working. Only `src/health/healthKit.ios.ts` and `src/system/phone.ios.tsx` may import `@kingstinct/react-native-healthkit`.

**2026-12-18. Apple Health access is requested during setup, never before.** The HealthKit library crashes if a type is queried before access was requested, so on iPhone the app reads nothing until onboarding is finished, and the workout watcher checks the saved `onboarded` flag before it starts.

**2026-12-18. How the post-workout prompt works.** `configureBackgroundTypes(['HKWorkoutTypeIdentifier'], immediate)` registers a HealthKit observer natively at launch, so it fires even when the app is closed. The JS side (`subscribeToChanges`) checks strength workouts that ended in the last 12 hours and sends one local notification per workout that isn't logged and hasn't been notified about. Notified IDs are kept in AsyncStorage. The first run only records what's already there, so installing the app doesn't send a burst of old prompts. Tapping the notification opens `/log?workoutId=…`. Strength means traditional or functional strength, core, cross training or HIIT.

**2026-12-18. Free Apple account works for the phone build.** Push notifications aren't allowed on a free Personal Team, and expo-notifications adds the push entitlement by default, so `app.json` sets `enableRemoteNotifications: false`. Local notifications don't need it. HealthKit and its background-delivery entitlement stay on. If Xcode ever refuses to sign because of background delivery, set `"background": false` in the HealthKit plugin options. The prompt then only arrives while the app is running in the background, not after it's been closed.

**2026-12-18. Only `package.json` changes with new libraries, not the lockfile.** The lockfile is regenerated by `npm install` on whichever computer installs next, so it matches that machine.
