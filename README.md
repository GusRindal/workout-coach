# Workout Coach

Logs your top sets after each Apple Health workout and coaches your next session.

## Run it in a browser (any PC or Mac)

You need Node.js (the LTS version from nodejs.org).

```bash
npm install
npm run web
```

The app opens in your browser with demo data. Use your browser's device toolbar (F12, then the phone icon) to see it at phone size.

The first time, it walks through setup. After that, try this:

1. On Today, tap the "Strength workout done" card to log a session the way the iPhone notification will.
2. Tap "Hit it" (or "Hit all targets"), pick how hard it felt, and save. Beat a record and you get a share card.
3. Progress shows each lift judged against your own trend. Settings changes your training phase.
4. Settings has testing buttons to simulate a workout finishing, simulate a bad night of sleep, run setup again, and reset demo data.

## First-time GitHub setup

1. Create a new private repo on github.com named `workout-coach` with no README.
2. In this folder:

```bash
git init
git add -A
git commit -m "Starter project"
git branch -M main
git remote add origin https://github.com/<your-username>/workout-coach.git
git push -u origin main
```

3. On the other computer, `git clone` the repo and run `npm install`.

## Working with Claude Code

Open a terminal in this folder and run `claude`. It reads CLAUDE.md automatically. A good opener is "take the next unchecked item in docs/ROADMAP.md".

## On the iPhone (milestone 3)

Needs the Mac with Xcode, a free Apple account signed into Xcode, and Developer Mode turned on in the iPhone's Privacy & Security settings. Instructions get added here when HealthKit is wired up.
