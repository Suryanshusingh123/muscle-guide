// Movements for "Show the move". A pose lists only what differs from STAND. Angles are in degrees, lengths in metres.
//   lean   whole body tipped forward (-90 = on the back)     drop / fore / shift   pelvis down / forward / to its left
//   arm    fwd, out, spin (upper arm), across (swings it round to the front), elbow, palm (0 forward, -75 in, -150 back), wrist, shrug
//   foot   x, z, out (toes), lift (heel), y; armL / footL override the left side; legR / legL free a leg: fwd, out, knee
//   height pelvis joint above the floor, instead of standing height; hands: height the fists stay at
export const STAND = {
  lean: 0, tilt: 0, spine: 0, twist: 0, neck: 0, drop: 0.005, fore: 0.035, shift: 0, height: null, hands: null, fist: false,
  arm: { fwd: 2, out: -8, spin: 0, across: 0, elbow: 8, palm: -75, wrist: 0, shrug: 0 }, armL: null,
  foot: { x: 0.1, z: 0.074, out: 8, lift: 0, y: 0, kneeUp: 0 }, footL: null, legR: null, legL: null,
};
const BENCH = 0.43;
const LIE = { lean: -90, height: 0.1 + BENCH, fore: 0, neck: 6, foot: { x: 0.2, z: 0.42, kneeUp: 1.5 } };
const FLOOR = { ...LIE, height: 0.1, foot: { x: 0.12, z: 0.44, out: 0, kneeUp: 3 } };
const FLAT = { fwd: -6, out: 7, spin: -38, elbow: 0, palm: -128, wrist: 8 }; // hands on the floor beside the hips
const SIT = { height: 0.55, fore: -0.05, foot: { x: 0.13, z: 0.36, kneeUp: 0.6 } };
const HINGE = { lean: 62, fore: -0.14, drop: 0.07, neck: -28 };

// there / back: seconds each way. view: the side the camera turns to. rack: see withBar.
const two = (from, to, extra = {}) => ({ keys: [from, to], there: 1.2, back: 1.5, ...extra });
const each = (from, right, left, extra = {}) => ({ keys: [from, right, from, left], there: 0.9, back: 0.9, ...extra });

export const MOVES = {
  squat: { clip: 'squat', view: 40 },
  push_up: { clip: 'push_up', view: 70 },
  plank: { clip: 'push_up', still: true, view: 75 },
  chin_up: { clip: 'chin_up', view: 150, prop: 'bar' },
  crunch: { clip: 'crunch', view: 70 },
  side_bend: { clip: 'side_bend', view: 0 },
  jumping_jack: { clip: 'jumping_jack', view: 0 },
  handstand_push_up: { clip: 'handstand_push_up', view: 50 },

  weighted_squat: two({ fist: true, foot: { x: 0.15, out: 18 } }, { fist: true, drop: 0.36, fore: -0.16, lean: 34, neck: -22, foot: { x: 0.15, out: 18 }, arm: { fwd: 34 } }, { view: 45, rack: true }),
  lunge: each({}, { drop: 0.36, fore: 0.05, foot: { z: 0.45, out: 0 }, footL: { z: -0.42, lift: 48, out: 0 } }, { drop: 0.36, fore: 0.05, foot: { z: -0.42, lift: 48, out: 0 }, footL: { z: 0.45, lift: 0, out: 0 } }, { view: 60, there: 1.1, back: 1.1, rack: true }),
  calf_raise: two({}, { foot: { lift: 38 }, fore: 0.09 }, { view: 125, there: 0.8, rack: true }),
  hinge: two({ fist: true }, { fist: true, ...HINGE, lean: 74, fore: -0.17, drop: 0.14, arm: { fwd: 70, out: -4 } }, { view: 75 }),
  row: two({ fist: true, ...HINGE, arm: { fwd: 60, out: -2 } }, { fist: true, ...HINGE, arm: { fwd: -22, out: 6, elbow: 92 } }, { view: 100 }),
  upright_row: two({ fist: true, arm: { fwd: 12, out: -8, palm: -140 } }, { fist: true, arm: { fwd: 14, out: 78, spin: -62, elbow: 122, palm: -120 } }, { view: 15 }),
  shrug: two({ fist: true }, { fist: true, arm: { shrug: 23 } }, { view: 160, there: 0.7, back: 0.9 }),
  overhead_press: two({ fist: true, arm: { fwd: -21, out: 12, spin: 80, across: 31, elbow: 124, palm: -131, wrist: -40 } }, { fist: true, arm: { out: 146, spin: 90, across: 23, elbow: 6, palm: -130, wrist: -30 } }, { view: 20 }),
  pulldown: two({ fist: true, ...SIT, arm: { out: 129, spin: 80, across: 20, elbow: 12, palm: -119, wrist: -30 } }, { fist: true, ...SIT, lean: -8, arm: { fwd: -38, out: 33, spin: 60, across: 2, elbow: 109, palm: -118, wrist: -40 } }, { view: 155, prop: 'seat', gear: 'bar' }),
  lateral_raise: two({ fist: true }, { fist: true, arm: { fwd: 6, out: 84, elbow: 12 } }, { view: 10 }),
  front_raise: two({ fist: true, arm: { palm: -140 } }, { fist: true, arm: { fwd: 88, out: -2, palm: -140 } }, { view: 65 }),
  rear_fly: two({ fist: true, ...HINGE, arm: { fwd: 62, out: 0, elbow: 14 } }, { fist: true, ...HINGE, arm: { fwd: 0, out: 82, across: -8, elbow: 14 } }, { view: 150 }),
  curl: two({ fist: true, arm: { spin: 10, palm: -8, elbow: 6 } }, { fist: true, arm: { fwd: 10, spin: 12, palm: 0, elbow: 134 } }, { view: 35 }),
  wrist_curl: two({ fist: true, arm: { fwd: 6, elbow: 88, palm: 0, wrist: -45 } }, { fist: true, arm: { fwd: 6, elbow: 88, palm: 0, wrist: 50 } }, { view: 50, there: 0.8, back: 0.9 }),
  pushdown: two({ fist: true, arm: { fwd: 8, palm: -140, elbow: 112 } }, { fist: true, arm: { fwd: 4, palm: -140, elbow: 2 } }, { view: 110 }),
  overhead_triceps: two({ fist: true, arm: { fwd: 160, out: 4, elbow: 125 } }, { fist: true, arm: { fwd: 165, out: 4, elbow: 8 } }, { view: 125 }),
  kickback_arm: two({ fist: true, ...HINGE, arm: { fwd: -8, out: 0, elbow: 92 } }, { fist: true, ...HINGE, arm: { fwd: -14, out: 0, elbow: 4 } }, { view: 100 }),
  bench_press: two({ fist: true, ...LIE, arm: { fwd: -53, out: 34, spin: 43, across: 8, elbow: 102, palm: -127, wrist: -42 } }, { fist: true, ...LIE, arm: { fwd: -28, out: 64, spin: 60, across: 69, elbow: 7, palm: -141, wrist: -50 } }, { view: 60, prop: 'bench' }),
  fly: two({ fist: true, ...LIE, arm: { out: 76, across: 4, elbow: 24, palm: -75 } }, { fist: true, ...LIE, arm: { out: 76, across: 80, elbow: 18, palm: -75 } }, { view: 50, prop: 'bench' }),
  lying_triceps: two({ fist: true, ...LIE, arm: { fwd: 86, out: 2, spin: -11, across: -10, elbow: 106, palm: -159 } }, { fist: true, ...LIE, arm: { fwd: 88, out: 4, spin: -41, elbow: 8, palm: -147 } }, { view: 70, prop: 'bench' }),
  bridge: two({ ...FLOOR, arm: FLAT }, { ...FLOOR, lean: -116, height: 0.31, fore: -0.03, neck: 24, arm: { ...FLAT, fwd: -32, spin: -52 } }, { view: 75 }),
  leg_raise: two({ ...FLOOR, arm: FLAT, legR: { fwd: 6, knee: 4 }, legL: { fwd: 6, knee: 4 } }, { ...FLOOR, arm: FLAT, legR: { fwd: 86, knee: 8 }, legL: { fwd: 86, knee: 8 } }, { view: 75 }),
  hanging_leg_raise: two({ fist: true, hands: 2.3, arm: { fwd: 172, out: 6, palm: -150, elbow: 4, shrug: 18 }, legR: { fwd: 0, knee: 4 }, legL: { fwd: 0, knee: 4 } }, { fist: true, hands: 2.3, spine: 14, arm: { fwd: 168, out: 6, palm: -150, elbow: 4, shrug: 18 }, legR: { fwd: 92, knee: 12 }, legL: { fwd: 92, knee: 12 } }, { view: 60, prop: 'bar' }),
  dip: two({ fist: true, hands: 1.05, arm: { fwd: 0, out: 2, elbow: 4 }, legR: { fwd: 4, knee: 72 }, legL: { fwd: 4, knee: 72 } }, { fist: true, hands: 1.05, lean: 16, arm: { fwd: -52, out: 6, elbow: 96 }, legR: { fwd: 10, knee: 78 }, legL: { fwd: 10, knee: 78 } }, { view: 60, prop: 'rails' }),
  twist: each({ height: 0.12, fore: -0.1, lean: -34, spine: 22, foot: { x: 0.1, z: 0.42, kneeUp: 3 }, arm: { fwd: 45, out: -10, spin: -9, across: 10, elbow: 35, palm: -76, wrist: -16 } },
    { height: 0.12, fore: -0.1, lean: -34, spine: 22, twist: -46, foot: { x: 0.1, z: 0.42, kneeUp: 3 }, arm: { fwd: 45, out: -10, spin: -9, across: 10, elbow: 35, palm: -76, wrist: -16 } },
    { height: 0.12, fore: -0.1, lean: -34, spine: 22, twist: 46, foot: { x: 0.1, z: 0.42, kneeUp: 3 }, arm: { fwd: 45, out: -10, spin: -9, across: 10, elbow: 35, palm: -76, wrist: -16 } }, { view: 40 }),
  leg_extension: two({ ...SIT, height: 0.62, legR: { fwd: 88, knee: 92 }, legL: { fwd: 88, knee: 92 } }, { ...SIT, height: 0.62, legR: { fwd: 88, knee: 6, toe: 10 }, legL: { fwd: 88, knee: 6, toe: 10 } }, { view: 65, prop: 'tall seat' }),
  leg_curl: each({ lean: 4 }, { lean: 8, shift: 0.03, legR: { fwd: -4, knee: 108 } }, { lean: 8, shift: -0.03, legL: { fwd: -4, knee: 108 } }, { view: 115 }),
  leg_out: each({}, { shift: 0.06, tilt: -3, legR: { fwd: 0, out: 42, knee: 2 } }, { shift: -0.06, tilt: 3, legL: { fwd: 0, out: 42, knee: 2 } }, { view: 0 }),
  leg_in: two({ shift: 0.06, legR: { fwd: 6, out: 34, knee: 2 } }, { shift: 0.06, legR: { fwd: 16, out: -20, knee: 2 } }, { view: 0 }),
  leg_back: each({ lean: 8 }, { lean: 16, neck: -10, shift: 0.05, legR: { fwd: -32, knee: 14 } }, { lean: 16, neck: -10, shift: -0.05, legL: { fwd: -32, knee: 14 } }, { view: 115 }),
  high_knees: { keys: [
    { shift: 0.03, legR: { fwd: 92, knee: 100 }, arm: { fwd: -32, elbow: 90 }, armL: { fwd: 42, elbow: 90 } },
    { shift: -0.03, legL: { fwd: 92, knee: 100 }, arm: { fwd: 42, elbow: 90 }, armL: { fwd: -32, elbow: 90 } }], there: 0.42, back: 0.42, view: 50 },
  butt_kicks: { keys: [
    { shift: 0.03, lean: 6, legR: { fwd: 8, knee: 128 }, arm: { fwd: -32, elbow: 90 }, armL: { fwd: 42, elbow: 90 } },
    { shift: -0.03, lean: 6, legL: { fwd: 8, knee: 128 }, arm: { fwd: 42, elbow: 90 }, armL: { fwd: -32, elbow: 90 } }], there: 0.42, back: 0.42, view: 115 },
  arm_circles: { keys: [{ arm: { out: 74, across: 0 } }, { arm: { out: 86, across: 14 } }, { arm: { out: 98, across: 0 } }, { arm: { out: 86, across: -14 } }], there: 0.4, back: 0.4, pass: true, view: 25 },
};

// Squats, lunges and calf raises with a barbell carry it across the upper back.
const RACK = { fwd: 24, out: 16, spin: 92, across: -15, elbow: 123, palm: -78, wrist: -50 };
export const withBar = (m) => ({ ...m, keys: m.keys.map((k) => ({ ...k, fist: true, arm: RACK })) });

// First rule that fits wins; null means "no good match", so the exercise gets no button.
const RULES = [
  [/smr|medicine ball|throw|kneeling squat|jerk|snatch|clean|rollout|ab roller|iron cross|windmill|get-?up|sled|tire|yoke|carry|farmer/i, null],
  [/handstand/i, 'handstand_push_up'],
  [/push[- ]?ups? to|plyo|clap|clock/i, null], [/push-?\s?ups?\b|pushups/i, 'push_up'],
  [/scapular|muscle up|rocky|pull-?up.*(kip|side)/i, null], [/chin-?ups?\b|pull-?ups?\b/i, 'chin_up'],
  [/straight-arm/i, null], [/pull-?down/i, 'pulldown'],
  [/hanging leg raise|hanging pike/i, 'hanging_leg_raise'],
  [/^plank$/i, 'plank'], [/^russian twist$/i, 'twist'],
  [/side bend/i, 'side_bend'], [/jumping jacks?|star jump/i, 'jumping_jack'],
  [/high knees|jogging|running|treadmill/i, 'high_knees'], [/^butt kicks$/i, 'butt_kicks'],
  [/calf.*(raise)|calf raises?/i, (e) => (/seated|donkey|rocking|reverse/i.test(e.name) ? null : 'calf_raise')],
  [/lunge|split squat|step[- ]?ups?/i, (e) => (/torso|side|lateral|crossover|jump|sprint|pass|knee raise/i.test(e.name) ? null : 'lunge')],
  [/upright.*row/i, 'upright_row'], [/shrug/i, (e) => (/middle back/i.test(e.name) ? null : 'shrug')],
  [/hip thrust|butt lift|glute bridge/i, 'bridge'],
  [/deadlift|good morning|rack pull|pull through/i, (e) => (/one-?leg|single|sumo|seated|side|car dead|hanging/i.test(e.name) ? null : 'hinge')],
  [/rear delt|reverse fly|rear lateral|bent over.*lateral/i, 'rear_fly'],
  [/\brows?\b/i, (e) => (/rowing|inverted|lying|seated|high|bodyweight|suspended/i.test(e.name) ? null : 'row')],
  [/leg extensions?/i, 'leg_extension'], [/(leg|hamstring) curls?/i, (e) => (/standing/i.test(e.name) ? 'leg_curl' : null)],
  [/glute kickback|hip extension/i, 'leg_back'],
  [/triceps? kickback|kickback/i, 'kickback_arm'],
  [/wrist curl/i, 'wrist_curl'],
  [/(lying|decline|incline).*(triceps?|extension)|skull|bench.*triceps/i, (e) => (e.primaryMuscles[0] === 'triceps' && !/push-?up|press/i.test(e.name) ? 'lying_triceps' : null)],
  [/push-?down/i, 'pushdown'],
  [/triceps? extension|overhead.*triceps|french press/i, 'overhead_triceps'],
  [/(front).*(raise)/i, 'front_raise'], [/lateral raise|side laterals?/i, 'lateral_raise'],
  [/fly(e?s)?\b|butterfly/i, (e) => (e.primaryMuscles[0] === 'chest' ? 'fly' : null)],
  [/bench press|floor press|press/i, (e) => {
    const m = e.primaryMuscles[0];
    if (/leg|calf|squat|landmine|pallof|svend|cuban|anti-gravity|bradford/i.test(e.name)) return null;
    if (m === 'chest' || (m === 'triceps' && /bench|floor/i.test(e.name))) return 'bench_press';
    return m === 'shoulders' ? 'overhead_press' : null;
  }],
  [/\bdips?\b/i, (e) => (/bench|machine/i.test(e.name) ? null : 'dip')],
  [/leg raises?|flutter|scissor kick/i, (e) => (e.primaryMuscles[0] === 'abdominals' ? 'leg_raise' : null)],
  [/crunch|sit-?up/i, (e) => (/reverse|cable|hanging|machine|standing|jackknife|decline|side|oblique|ball|cross-body/i.test(e.name) ? null : 'crunch')],
  [/\bcurls?\b/i, (e) => (['biceps', 'forearms'].includes(e.primaryMuscles[0]) && !/finger|preacher|spider|lying|incline|overhead|concentration/i.test(e.name) ? 'curl' : null)],
  [/squats?\b/i, (e) => (/jump|sit|single|one|pistol|overhead|front|goblet|zercher|jefferson|lying/i.test(e.name) ? null : e.equipment === 'body only' ? 'squat' : 'weighted_squat')],
  [/adductor|adduction/i, (e) => (e.category === 'stretching' ? null : 'leg_in')], [/abduct|side leg raises/i, 'leg_out'],
  [/arm circles/i, 'arm_circles'],
];

export function moveFor(e) {
  if (e.category === 'stretching' && !/circles|side leg raises/i.test(e.name)) return null;
  const rule = RULES.find(([r]) => r.test(e.name));
  return (typeof rule?.[1] === 'function' ? rule[1](e) : rule?.[1]) ?? null;
}

// The body plays one basic version, so variations and machines say so.
export const isVariation = (e) => !['body only', 'barbell', 'dumbbell', null].includes(e.equipment)
  || /incline|decline|elevated|suspended|ball|ring|seated|kneeling|lying|close|wide|narrow|reverse|one[- ]arm|single|alternat|hammer|band|box|bench$|behind|step|floor/i.test(e.name);

// What to put in the hands. Machines and cables are left out rather than faked.
export const gearFor = (e) => ({ dumbbell: 'dumbbells', barbell: 'barbell', 'e-z curl bar': 'barbell' })[e.equipment] ?? null;

const isObject = (v) => v && typeof v === 'object';
function fill(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = isObject(v) && isObject(base[k]) ? { ...base[k], ...v } : v;
  return out;
}
const mix = (a, b, t) => {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (!isObject(a) || !isObject(b)) return a ?? b;
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, mix(a[k] ?? b[k], b[k] ?? a[k], t)]));
};

const HOLD = 0.25; // pause at each end
export function duration(m) { return m.keys.reduce((t, _, i) => t + (i % 2 ? m.back : m.there) + (m.pass ? 0 : HOLD), 0); }

export const keyPose = (m, i) => fill(STAND, m.keys[i]);

/** The pose of an authored movement at `time` seconds, looping. */
export function poseAt(m, time) {
  let t = time % duration(m);
  for (let i = 0; i < m.keys.length; i++) {
    const span = i % 2 ? m.back : m.there;
    const [from, to] = [m.keys[i], m.keys[(i + 1) % m.keys.length]].map((k) => fill(STAND, k));
    if (t <= span + (m.pass ? 0 : HOLD)) {
      const s = Math.min(1, t / span);
      return blend(from, to, m.pass ? s : s * s * (3 - 2 * s));
    }
    t -= span + (m.pass ? 0 : HOLD);
  }
  return fill(STAND, m.keys[0]);
}

// A leg that is free in one pose and planted in the other swings through a free leg standing straight.
const STRAIGHT = { fwd: 0, out: 0, knee: 0, toe: 0 };
function blend(a, b, t) {
  const legs = {};
  for (const k of ['legR', 'legL']) if (a[k] || b[k]) legs[k] = mix({ ...STRAIGHT, ...a[k] }, { ...STRAIGHT, ...b[k] }, t);
  const arms = a.armL || b.armL ? { armL: mix({ ...a.arm, ...a.armL }, { ...b.arm, ...b.armL }, t) } : {};
  const feet = a.footL || b.footL ? { footL: mix({ ...a.foot, ...a.footL }, { ...b.foot, ...b.footL }, t) } : {};
  return { ...mix(a, b, t), fist: a.fist || b.fist, ...legs, ...arms, ...feet };
}
