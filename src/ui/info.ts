// Text behind the ⓘ buttons. Short: one or two lines, and an equation with
// its variables labeled wherever that says it better than a paragraph.

export interface InfoEntry {
  title: string;
  body: string[];
  /** Optional equation, shown in a box */
  equation?: string;
  /** What each symbol in the equation means */
  vars?: string[];
}

export const INFO = {
  rir: {
    title: 'How hard was it?',
    body: [
      'Optional. How many more good reps you had left in your hardest set. Failure = 0 left.',
      '2+ left → next target adds weight. Failure → next target repeats it. It also feeds your trend:',
    ],
    equation: 'e1RM = w × (1 + (r + RIR) ÷ 30)',
    vars: ['w = weight', 'r = reps done', 'RIR = reps left (0 if blank)'],
  },
  target: {
    title: 'How the target is picked',
    body: [
      'Add 1 rep a session until 8, then add weight and drop to 4 reps. 2+ reps left → add weight now.',
      'No added weight when readiness is low, after a set to failure, or in a calorie deficit. A jump is never over 10%.',
    ],
  },
  sets: {
    title: 'Sets',
    body: [
      'Log one set or all of them. Your best set (highest e1RM) becomes the top set that targets and trends use; the rest are saved too.',
    ],
  },
  e1rm: {
    title: 'Estimated 1-rep max',
    body: ['The most you could likely lift once, estimated from a heavier set (Epley formula). Lets different weights and reps be compared.'],
    equation: 'e1RM = w × (1 + r ÷ 30)',
    vars: ['w = weight (+ body weight for pull-ups and dips)', 'r = reps'],
  },
  status: {
    title: 'Lift status',
    body: [
      'Progressing = e1RM trending up. Holding = flat, expected near even calories or in a deficit. Stalled = flat ~3 weeks when it should climb. Dropping = clearly down.',
      'Not enough data = needs 3 sessions over 2 weeks. Paused = deload or injury week.',
    ],
  },
  suggestion: {
    title: "Today's suggestion",
    body: ['Comes from your readiness score: 75+ go for targets, 55–74 take it a bit easier (no added weight), under 55 repeat last weights.'],
  },
  readiness: {
    title: 'Readiness',
    body: ['Starts at 100 and loses points for short sleep, low HRV, high resting HR and a lot of recent training.'],
    equation: 'R = 100 − 10(7.5 − h) − 150(1 − V₃/V₁₄) − 2(H₃ − H₁₄) − ¼(L − 60)',
    vars: [
      'h = hours slept last night',
      'V₃, V₁₄ = HRV 3-day and 14-day averages',
      'H₃, H₁₄ = resting HR 3-day and 14-day averages',
      'L = load minutes in the last 36 h',
      'Each term only takes points away, never adds.',
    ],
  },
  load: {
    title: 'Training load',
    body: ['Weighted workout minutes that ended in the last 36 hours. Over 60 starts lowering readiness.'],
    equation: 'L = 1.2 × run + 1.0 × cardio + 0.5 × lifting',
    vars: ['each term = minutes of that workout type'],
  },
  hrv: {
    title: 'HRV',
    body: [
      'Heart rate variability: the variation in time between heartbeats, from your watch. Shown as a 3-day rolling average so one odd night does not swing it.',
      'Above your own normal = well recovered. Only compared with you.',
    ],
  },
  restingHr: {
    title: 'Resting heart rate',
    body: ['3-day average, in beats per minute. Several beats above your normal can mean fatigue or getting sick.'],
  },
  sleep: {
    title: 'Last night',
    body: ['Hours asleep on your most recent night, so it still shows after midnight. Under 7.5 h lowers readiness.'],
  },
  weekStreak: {
    title: 'Weekly workout streak',
    body: ['Weeks in a row (Mon–Sun) with at least one strength workout or run, logged or not. Does not reset until a full week is missed.'],
  },
  sessions: {
    title: 'Sessions this week',
    body: ['Strength workouts and runs since Monday from Apple Health, plus days you logged lifts by hand.'],
  },
  prs: {
    title: 'Records',
    body: ['A new best e1RM, heaviest top set, or most reps at a weight. Only from lifts logged here; your first entry for a lift sets the bar.'],
  },
  calories: {
    title: 'Calorie slider',
    body: [
      'Roughly how much you eat vs what keeps your weight steady. Right = surplus, left = deficit.',
      '+250 or more → expects faster progress. −250 or less → holding strength counts as a win.',
    ],
  },
  autoCalories: {
    title: 'Calories from Apple Health',
    body: ['Needs a food app that saves to Apple Health, with food logged on 4+ of the last 7 days. Moving the slider yourself turns it off.'],
    equation: 'balance = avg(eaten − (resting + active))',
    vars: ['over the last 7 full days', 'resting and active burn come from your watch'],
  },
  specialWeek: {
    title: 'Deload and injury weeks',
    body: ['Deload: targets drop to ~90%, progress checks pause. Injury: no targets, checks pause.'],
  },
  increment: {
    title: 'Weight jump',
    body: ['How much a target adds when it is time to go up. If it would be over 10% of the weight, it adds a rep instead.'],
  },
  bodyweightLift: {
    title: 'Added or assisted weight',
    body: ['0 = bodyweight. Positive = weight on a belt. Tap +/− for assisted (band or machine): −40 = 40 lb of help.'],
    equation: 'load = body weight + w',
    vars: ['w = the number you enter (negative when assisted)'],
  },
  bodyWeight: {
    title: 'Body weight',
    body: ['Only used for pull-ups, chin-ups and dips. Updates itself from Apple Health if a scale saves there.'],
  },
  cardio: {
    title: 'Cardio',
    body: ['Runs count as running; rides, walks, swims, rowing and the like count as other cardio. Both compare the last 7 days with your weekly average this year.'],
  },
  vo2max: {
    title: 'VO₂ max',
    body: ['Cardio fitness estimated by your watch from outdoor walks and runs, in ml of oxygen per kg per minute. Higher = fitter. Moves over weeks.'],
  },
  steps: {
    title: 'Steps',
    body: ['Today so far, phone and watch combined with overlap removed. "avg" = last 7 full days.'],
  },
  exerciseMin: {
    title: 'Exercise minutes',
    body: ['Minutes this week toward the green Apple Watch Exercise ring. Includes lifting, unlike the cardio goal.'],
  },
  rings: {
    title: 'Last 7 days',
    body: [
      'Each ring = last 7 days ÷ your usual week. Full ring = a normal week. Small bright dots = a second lap.',
      'Usual = your average week over the 12 months before these 7 days. Newer than a year? It averages from your first workout.',
    ],
    equation: 'ring = X₇ ÷ X̄',
    vars: ['Lifting: sessions', 'Running: miles', 'Activity: active calories (burned by moving, beyond resting)'],
  },
  consistency: {
    title: 'Workout calendar',
    body: [
      'One dot per workout, colored by type. A session tagged with two types (chest and shoulders) gets two dots. More than 3 on a day shows a +.',
      'Tap a day to see its workouts. Arrows change the month.',
    ],
  },
  activeKcal: {
    title: 'Active calories',
    body: ['Calories burned by moving today, beyond what your body burns at rest. From your watch.'],
  },
  weeklyLoad: {
    title: 'Load this week',
    body: ['One standard for everything: the last 7 days vs your weekly average over the past year (from your first entry). The tick on each bar is your average.'],
    equation: 'lift L = Σ (w + BW) × r     run/cardio L = minutes',
    vars: ['w = weight, r = reps, summed over every set that week', 'BW = body weight (pull-ups and dips only)', '% = L₇ ÷ L̄₅₂ − 1'],
  },
  due: {
    title: 'Due lifts',
    body: [
      'Only lifts shown on Today. A lift is due once it has been longer than you usually go between sessions.',
      'Order is always oldest first: a lift you did longer ago is never put behind one you did more recently.',
    ],
    equation: 'due when  d ÷ (g + e) ≥ 1',
    vars: ['d = days since you last did it', 'g = your usual gap (median of last 8)', 'e = +1 after failure, −½ with 3+ reps left'],
  },
  focused: {
    title: 'Shown on Today',
    body: ['Lifts with the eye on show up on Today, grouped by workout, and get "due" reminders. Swipe one on Today to hide it.'],
  },
  records: {
    title: 'Records',
    body: [
      'Best e1RM and heaviest set, plus rep records: the most reps you have done at a weight, where no other set beats it on both weight and reps (like 80 × 6). Tap any medal to open that workout.',
    ],
  },
  experience: {
    title: 'Lifting experience',
    body: ['A starting guess for how fast your lifts should climb. After ~6 weeks of a lift, your real pace replaces it.'],
  },
  chart: {
    title: 'Progress chart',
    body: ['One dot per session on the date you did it. Height = e1RM. Big dot = latest.'],
  },
  baseline: {
    title: 'Starting numbers',
    body: ['A recent set you are sure of, so targets start right away. Saved like any entry; edit or delete it in History.'],
  },
  depth: {
    title: 'Sets',
    body: ['Log one set or all of them. Your best set becomes the top set.'],
  },
} satisfies Record<string, InfoEntry>;

export type InfoKey = keyof typeof INFO;
