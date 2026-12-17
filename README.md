# Workout Coach

Logs your top sets after each Apple Health workout and coaches your next session.

## Run it in a browser (any PC or Mac)

You need Node.js (the LTS version from nodejs.org).

```bash
npm install
npm run web
```

The app opens in your browser with demo data. Use your browser's device toolbar (F12, then the phone icon) to see it at phone size. Settings has a "Reset demo data" button.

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
