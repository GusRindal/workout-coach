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
