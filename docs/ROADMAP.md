# Roadmap

Work top to bottom. Check items off as they're done.

## Milestone 1: Setup

- [x] Expo + TypeScript + Expo Router project
- [x] CLAUDE.md, docs and .gitignore
- [ ] Create a private GitHub repo and push (you do this, see README)
- [ ] Clone on both the PC and the Mac and confirm `npm run web` works on each

## Milestone 2: Browser prototype

- [x] Health data layer with a demo data source
- [x] Today screen with recovery card and workouts waiting to be logged
- [x] Post-workout logging screen with suggestions and per-exercise depth
- [x] Progress screen with e1RM trend bars and stall badge
- [x] Settings for exercises, logging depth and weight increment
- [x] Edit and delete past entries
- [ ] History screen listing every session
- [ ] Load demo data from a real Apple Health export in `local-data/` (parse export.xml for workouts, sleep, HRV, resting HR)
- [ ] Basic unit tests for `src/logic/progression.ts`

### Coaching that adapts to the person (do the first two first)

See the "Judge each person against their own history" entry in DECISIONS.md.

- [ ] Optional effort rating on each top set: RPE (1 to 10) or reps left in the tank. One tap, always skippable.
- [ ] Replace session-to-session rules with each lift's own trend: smooth estimated 1RM over several weeks and learn that lift's normal rate of progress from the user's history.
- [ ] Redefine "stalled" as flat for longer than that lift's normal ups and downs, adjusted for the current phase.
- [ ] Training phase setting (bulk, cut, maintain, deload, injured) that changes what the app expects.
- [ ] Short onboarding (years of training, current goal) to set a starting rate before there's enough history.
- [ ] Count high-rep top sets (over 10 reps) for less in the trend, since the e1RM estimate gets unreliable there.
- [ ] Safety: cap how fast suggested weights can rise, show a short "not medical advice" note, and make every suggestion easy to override.

## Milestone 3: On the iPhone

- [ ] Add `@kingstinct/react-native-healthkit` with its Expo config plugin
- [ ] Write `src/health/healthKitSource.ts` and use it on iOS
- [ ] Build to the iPhone from the Mac with a free Apple account (`npx expo run:ios --device`)
- [ ] Background delivery for new workouts plus a local notification ("Workout done. What was your top set?") that opens the log screen
- [ ] Daily evening reminder on days with no recorded workout, for lifts that weren't tracked on the watch
- [ ] Use it personally for two to three weeks and write down what's annoying

## Milestone 4: Smarter coaching

- [ ] Per-exercise rep range instead of the global 4 to 8
- [ ] Weekly recap notification
- [ ] Siri shortcut and home screen widget for logging
- [ ] Better recovery model: a multi-day baseline instead of last night alone, and a check of whether recovery actually predicts this user's lifting. If it doesn't, fade it out for them.
- [ ] Guess the training phase from the bodyweight trend in Apple Health and suggest switching phase
- [ ] Exercise families and variations (bench vs incline bench, different gyms or equipment) so history stays comparable
- [ ] Optional private "enhanced" setting that raises expected rates. Off by default, with careful neutral wording.

## Milestone 5: Beta and money

- [ ] Paid Apple developer account, TestFlight beta with friends
- [ ] Sync and backup (iCloud or a small backend)
- [ ] Subscription with StoreKit (or RevenueCat)
- [ ] AI coach chat over the user's data
- [ ] App Store listing, privacy policy, Health data usage text
