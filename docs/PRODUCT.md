# Product

## The idea

Apple Health already knows when you worked out, for how long, your heart rate, your sleep and your HRV. It doesn't know what you lifted. Most lifting apps fix that by making you log every set during the workout, which a lot of people won't do.

Workout Coach notices when a strength workout ends and asks one quick question, "what was your top set?" Logging takes a few seconds at the end of the day. Users who want more detail can turn on backoff sets or every set, per exercise. The app then uses that history plus Apple Health recovery data to suggest what to aim for next time, a bit like a personal trainer would.

## Who it's for

People who lift regularly, wear an Apple Watch or log workouts in Health or Strava, and want to progress without the hassle of a full logging app or the cost of a trainer.

## Core loop

1. A workout ends and lands in Apple Health.
2. The app sends a notification asking for the top set(s).
3. The user logs in a few taps. The app pre-selects the usual lifts for that day and offers a "hit it" button for the suggested target.
4. The app shows progress, flags stalls and adjusts suggestions on low-recovery days.

## Coaching principle

Every lifter progresses differently, and nobody gets stronger every single week. The app compares each person to their own trend, takes their training phase into account (bulk, cut, maintain, deload, injured) and treats holding steady as a normal result. It never measures anyone against a universal standard.

## Feature ideas (not committed)

- Siri and home screen widget logging ("log bench 225 for 5").
- Weekly recap of which lifts moved and which stalled.
- AI coach chat that answers questions using the user's own data.
- Read Strava directly for people who don't sync it to Health.
- Android version through Health Connect.

## Positioning

The lifting log for people who hate logging. Apple Health notices the workout, you log one top set in about ten seconds, and the app tells you what to aim for next time, judged against your own trend. No social feed, no account, your data stays on your phone. See docs/MARKET.md for the research behind this.

## Making money (later)

Free core logging, prompts and PR cards. One paid tier for the coaching layer (targets, trend insights, recovery-aware calls), sold as a cheap yearly plan with a lifetime option, since lifters on Reddit strongly prefer paying once. Hevy's reference prices are $2.99/month, $23.99/year and $74.99 lifetime. An AI coach chat could be a later add-on, since it has a real per-use cost. The AI coach has a real cost per use, which justifies the subscription. Check Boeing's outside-business policy before charging anything.

## Competition

Strength trackers like Hevy and Strong are crowded. The angle here is near-zero-effort logging that is triggered by the workout itself and coaching that uses Health recovery data.
