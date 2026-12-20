# Roadmap

Work top to bottom. Check items off as they're done.

## Milestone 1: Setup

- [x] Expo + TypeScript + Expo Router project
- [x] CLAUDE.md, docs and .gitignore
- [x] Create a private GitHub repo and push (you do this, see README)
- [ ] Clone on both the PC and the Mac and confirm `npm run web` works on each

## Milestone 2: Browser prototype

- [x] Health data layer with a demo data source
- [x] Today screen with recovery card and workouts waiting to be logged
- [x] Post-workout logging screen with suggestions and per-exercise depth
- [x] Progress screen with e1RM trend bars and stall badge
- [x] Settings for exercises, logging depth and weight increment
- [x] Edit and delete past entries
- [x] History screen listing every session
- [ ] Load demo data from a real Apple Health export in `local-data/` (parse export.xml for workouts, sleep, HRV, resting HR)
- [x] Basic unit tests for `src/logic/progression.ts`

### Coaching that adapts to the person

See the "Judge each person against their own history" and "Finished browser version" entries in DECISIONS.md.

- [x] Optional effort rating on each top set (reps left in the tank: max effort, 1, 2, 3+). One tap, always skippable.
- [x] Each lift judged by its own trend: weighted line through effort-adjusted e1RM over 8 weeks, with the expected rate learned from the user's history.
- [x] "Stalled" means flat over the last 4 weeks by more than the lift's own scatter, with no new best, adjusted for phase.
- [x] Training phase setting (bulk, maintain, cut, deload, injured) that changes targets and expectations.
- [x] Onboarding (training age, goal, phase, lifts, Apple Health) that sets a starting rate.
- [x] High-rep top sets (over 10 reps) count for half in the trend.
- [x] Safety: suggested jumps capped at 10% per session, "not medical advice" note, every suggestion editable.

### From market research (see docs/MARKET.md)

- [x] Dark theme with a single bright accent, big numbers
- [x] "Workout done" prompt on Today that looks like the iPhone notification
- [x] "Hit all targets" button for two-tap logging
- [x] Plates-per-side helper for barbell lifts
- [x] PR detection with a story-shaped share card, plus a progress share card per lift
- [x] Weekly recap: week streak, sessions this week, PRs this month
- [x] Export all lifts as CSV
- [x] Browser test tools: simulate a workout finishing, simulate a bad night of sleep
- [ ] Real image export for share cards (`react-native-view-shot` plus the iOS share sheet) once on iPhone

## Milestone 3: On the iPhone

- [x] Add `@kingstinct/react-native-healthkit` with its Expo config plugin
- [x] Write `src/health/healthKit.ios.ts` and use it on iOS (`src/health/platform.ios.ts`)
- [ ] Build to the iPhone from the Mac with a free Apple account (`npm run ios:device`, see README)
- [x] Background delivery for new workouts plus a local notification ("Strength workout done. What was your top set?") that opens the log screen (`src/system/phone.ios.tsx`)
- [ ] Confirm on the phone: Health permission sheet, real workouts on Today, the notification after a real lift, tapping it opens the log screen
- [ ] Daily evening reminder on days with no recorded workout, for lifts that weren't tracked on the watch
- [ ] Use it personally for two to three weeks and write down what's annoying

## Milestone 4: Smarter coaching

- [ ] Per-exercise rep range instead of the global 4 to 8
- [ ] Weekly recap notification (the recap card on Today exists; this is the push version)
- [ ] Siri shortcut and home screen widget for logging
- [ ] Better recovery model: a multi-day baseline instead of last night alone, and a check of whether recovery actually predicts this user's lifting. If it doesn't, fade it out for them.
- [ ] Guess the training phase from the bodyweight trend in Apple Health and suggest switching phase
- [ ] Exercise families and variations (bench vs incline bench, different gyms or equipment) so history stays comparable
- [ ] Optional private "enhanced" setting that raises expected rates. Off by default, with careful neutral wording.

## Milestone 5: Beta and money

- [ ] Paid Apple developer account, TestFlight beta with friends
- [ ] Sync and backup (iCloud or a small backend)
- [ ] Pricing with StoreKit (or RevenueCat): free core logging, paid coaching layer with a lifetime option (see MARKET.md)
- [ ] AI coach chat over the user's data
- [ ] App Store listing, privacy policy, Health data usage text
