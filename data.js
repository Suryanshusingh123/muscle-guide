// Muscle groups, matching the muscle ids in exercises.json. `back` = seen best from behind.
export const GROUPS = {
  neck: { label: 'Neck', match: /sternocleido|scalenus|splenius|semispinalis capitis|hyoid|sternothyroid/ },
  traps: { label: 'Traps', back: true, match: /descending part of trapezius|levator scapulae/ },
  shoulders: { label: 'Shoulders', match: /deltoid|infraspinatus|supraspinatus|teres minor/ },
  chest: { label: 'Chest', match: /pectoralis|serratus anterior/ },
  biceps: { label: 'Biceps', match: /biceps brachii|brachialis/ },
  triceps: { label: 'Triceps', back: true, match: /triceps brachii|anconeus/ },
  forearms: { label: 'Forearms', match: /brachioradialis|carpi|pronator|supinator|palmaris|pollicis longus|extensor (pollicis|digiti|indicis)|extensor digitorum$|flexor digitorum (superficialis|profundus)/ },
  abdominals: { label: 'Abs', match: /abdominis|oblique$|linea alba/ },
  lats: { label: 'Lats', back: true, match: /latissimus|teres major/ },
  'middle back': { label: 'Middle back', back: true, match: /(transverse|ascending) part of trapezius|rhomboid/ },
  'lower back': { label: 'Lower back', back: true, match: /lumborum|longissimus thoracis|thoracolumbar/ },
  glutes: { label: 'Glutes', back: true, match: /gluteus maximus/ },
  abductors: { label: 'Outer hips', side: true, match: /gluteus (medius|minimus)|fasciae latae|iliotibial/ },
  quadriceps: { label: 'Quads', match: /rectus femoris|vastus|sartorius/ },
  adductors: { label: 'Inner thighs', match: /adductor (longus|magnus|brevis|minimus)|gracilis|pectineus/ },
  hamstrings: { label: 'Hamstrings', back: true, match: /biceps femoris|semitendinosus|semimembranosus/ },
  calves: { label: 'Calves', back: true, match: /gastrocnemius|soleus|calcaneal|tibialis|fibularis|plantaris|(digitorum|hallucis) longus/ },
};

export function groupOf(name) {
  const n = name.toLowerCase().replace(/ \(\d\)$/, '').replace(/\b(left|right) /g, '');
  return Object.keys(GROUPS).find((g) => GROUPS[g].match.test(n)) ?? null;
}

export const EQUIP = { body: 'Bodyweight', db: 'Dumbbells', gym: 'Full gym' };
export const GOALS = { muscle: 'Muscle', strength: 'Strength', fit: 'Get fit' };

const equipOf = (e) => ({ 'body only': 'body', dumbbell: 'db' })[e.equipment] ?? 'gym';
export const usable = (e, equip) => equip === 'gym' || equipOf(e) === 'body' || equipOf(e) === equip;
const isLift = (e) => !['stretching', 'cardio'].includes(e.category);

// Exercises the planner reaches for first, per movement and equipment.
export const SLOTS = {
  squat: { body: ['Bodyweight Squat', 'Step-up with Knee Raise'], db: ['Dumbbell Squat', 'Split Squat with Dumbbells'], gym: ['Barbell Squat', 'Leg Press'] },
  lunge: { body: ['Bodyweight Walking Lunge', 'Step-up with Knee Raise'], db: ['Dumbbell Lunges', 'Dumbbell Rear Lunge', 'Dumbbell Step Ups'], gym: ['Dumbbell Lunges', 'Leg Extensions'] },
  hinge: { body: ['Single Leg Glute Bridge', 'Butt Lift (Bridge)'], db: ['Stiff-Legged Dumbbell Deadlift', 'Single Leg Glute Bridge'], gym: ['Romanian Deadlift', 'Barbell Hip Thrust', 'Barbell Deadlift'] },
  hams: { body: ['Butt Lift (Bridge)', 'Glute Kickback'], db: ['Butt Lift (Bridge)', 'Glute Kickback'], gym: ['Lying Leg Curls'] },
  push: { body: ['Pushups', 'Incline Push-Up', 'Push-Up Wide'], db: ['Dumbbell Bench Press', 'Incline Dumbbell Press'], gym: ['Barbell Bench Press - Medium Grip', 'Incline Dumbbell Press'] },
  press: { body: ['Decline Push-Up', 'Push-Ups With Feet Elevated'], db: ['Dumbbell Shoulder Press', 'Side Lateral Raise'], gym: ['Standing Military Press', 'Dumbbell Shoulder Press'] },
  row: { body: ['Chin-Up', 'Superman'], db: ['One-Arm Dumbbell Row', 'Bent Over Two-Dumbbell Row'], gym: ['Seated Cable Rows', 'Bent Over Barbell Row'] },
  pull: { body: ['Pullups', 'Chin-Up'], db: ['Bent Over Two-Dumbbell Row', 'Dumbbell Incline Row'], gym: ['Wide-Grip Lat Pulldown', 'Pullups'] },
  biceps: { body: ['Chin-Up'], db: ['Dumbbell Bicep Curl', 'Hammer Curls'], gym: ['Barbell Curl', 'Hammer Curls'] },
  triceps: { body: ['Bench Dips', 'Push-Ups - Close Triceps Position'], db: ['Standing Dumbbell Triceps Extension', 'Bench Dips'], gym: ['Triceps Pushdown', 'Bench Dips'] },
  calves: { body: ['Bodyweight Squat'], db: ['Standing Dumbbell Calf Raise'], gym: ['Standing Calf Raises'] },
  core: { body: ['Plank', 'Dead Bug', 'Side Bridge'], db: ['Plank', 'Dead Bug', 'Side Bridge'], gym: ['Plank', 'Hanging Leg Raise', 'Dead Bug'] },
};

const A = ['Full body A', 'squat push row hinge core'];
const B = ['Full body B', 'hinge press pull lunge core'];
const C = ['Full body C', 'lunge push pull hams triceps'];
const UP = (x) => [`Upper body ${x}`, 'push row press pull triceps biceps'];
const LOW = (x) => [`Lower body ${x}`, 'squat hinge lunge hams calves core'];
const SPLITS = {
  2: { Mon: A, Thu: B },
  3: { Mon: A, Wed: B, Fri: C },
  4: { Mon: UP('A'), Tue: LOW('A'), Thu: UP('B'), Fri: LOW('B') },
  5: { Mon: UP(''), Tue: LOW(''), Wed: ['Push', 'push press triceps core'], Fri: ['Pull', 'pull row biceps core'], Sat: ['Legs', 'squat hinge lunge calves'] },
};

export function setsFor(e, goal) {
  if (e.force === 'static') return '3 × 30–45 s';
  if (e.equipment === 'body only') return `${goal === 'fit' ? 2 : 3} × stop 2 reps before failure`;
  if (goal === 'fit') return '2 × 12–15';
  if (goal === 'strength') return e.mechanic === 'compound' ? '4 × 4–6' : '3 × 8–10';
  return '3 × 8–12';
}

export function buildWeek(byName, { days, equip, goal }) {
  const used = {};
  return Object.entries(SPLITS[days]).map(([day, [title, slots]]) => {
    const names = [];
    for (const slot of slots.split(' ')) {
      const pool = SLOTS[slot][equip].filter((n) => !names.includes(n));
      if (!pool.length) continue; // small bodyweight pools can run out within one day
      // least used first, so A and B days differ
      const pick = pool.reduce((a, b) => ((used[b] ?? 0) < (used[a] ?? 0) ? b : a));
      used[pick] = (used[pick] ?? 0) + 1;
      names.push(pick);
    }
    return { day, title: title.trim(), items: names.map((name) => ({ name, sets: setsFor(byName.get(name), goal) })) };
  });
}

const FIRST = new Set(Object.values(SLOTS).flatMap((s) => Object.values(s).flat()));
const LEVEL = { beginner: 0, intermediate: 1, expert: 2 };
const rank = (e) => (FIRST.has(e.name) ? 0 : 10) + LEVEL[e.level] * 2 + (e.mechanic === 'compound' ? 0 : 1);

export const exercisesFor = (all, muscle, equip) => all
  .filter((e) => isLift(e) && e.primaryMuscles.includes(muscle) && (equip === 'gym' ? true : equipOf(e) === equip))
  .sort((a, b) => rank(a) - rank(b));

// The dataset files no stretch under traps; these three stretch them.
const TRAPS = ['Side Neck Stretch', 'Chin To Chest Stretch', 'Upper Back Stretch'];
export const stretchesFor = (all, muscle) => all.filter((e) => (muscle === 'traps'
  ? TRAPS.includes(e.name)
  : e.category === 'stretching' && e.primaryMuscles.includes(muscle)));

export function swapFor(all, name, taken, equip) {
  const current = all.find((e) => e.name === name);
  const muscle = current.primaryMuscles[0];
  const fit = (e) => (equipOf(e) === equipOf(current) ? 0 : 1); // like for like first
  const pool = all.filter((e) => isLift(e) && e.level !== 'expert' && e.primaryMuscles.includes(muscle) && usable(e, equip))
    .sort((a, b) => fit(a) - fit(b) || rank(a) - rank(b));
  const at = pool.findIndex((e) => e.name === name);
  return [...pool.slice(at + 1), ...pool.slice(0, Math.max(at, 0))].find((e) => !taken.includes(e.name))?.name ?? null;
}

const UPPER = ['Arm Circles', 'Shoulder Circles', 'Dynamic Chest Stretch', 'Dynamic Back Stretch', 'Wrist Circles'];
const LOWER = ['Standing Hip Circles', 'Knee Circles', 'Ankle Circles', 'Bodyweight Squat', 'Front Leg Raises'];
const CORE = ['Cat Stretch', 'Torso Rotation', 'Standing Hip Circles', 'Pelvic Tilt Into Bridge'];
export const warmupFor = (muscle) => (['abdominals', 'lower back'].includes(muscle) ? CORE
  : ['glutes', 'abductors', 'quadriceps', 'adductors', 'hamstrings', 'calves'].includes(muscle) ? LOWER : UPPER);

// Best result per day: estimated one-rep max (Epley) if any set had weight, otherwise reps.
export function trend(entries) {
  const weighted = entries.some((e) => e.kg > 0);
  const best = {};
  for (const e of entries) {
    if (weighted && !e.kg) continue;
    const v = !weighted ? e.reps : e.reps === 1 ? e.kg : e.kg * (1 + e.reps / 30);
    best[e.date] = Math.max(best[e.date] ?? 0, v);
  }
  return { weighted, points: Object.entries(best).sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, value]) => ({ date, value })) };
}
