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

## On the iPhone

This needs the Mac. Real Apple Health data and the post-workout notification only work in a real build of the app, not in Expo Go or the browser.

One-time setup on the Mac:

1. Install Xcode from the Mac App Store and open it once so it finishes installing.
2. In Xcode, open Settings, then Accounts, click +, and sign in with your Apple ID. This creates a free "Personal Team".
3. Install Node.js (LTS) from nodejs.org.
4. On the iPhone, open Settings, then Privacy & Security, and turn on Developer Mode. The phone restarts.

Each time you build, from the project folder on the Mac:

```bash
npm install
npm run ios:device
```

Plug the iPhone into the Mac with a cable and pick it when asked. The first build takes 5 to 15 minutes. If it says no signing certificate is available, follow expo.fyi/setup-xcode-signing and run it again. The first time the app opens, the iPhone may block it: go to Settings, General, VPN & Device Management, tap your Apple ID and trust it.

With a free Apple account the app stops opening after 7 days. Plug the phone in and run `npm run ios:device` again; your logs stay.
