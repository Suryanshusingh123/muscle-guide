// Run: node data.test.js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GROUPS, groupOf, SLOTS, EQUIP, GOALS, usable, buildWeek, exercisesFor, stretchesFor, warmupFor, swapFor, trend } from './data.js';
import { MOVES, moveFor } from './moves.js';

const all = JSON.parse(readFileSync(new URL('./assets/exercises.json', import.meta.url)));
const byName = new Map(all.map((e) => [e.name, e]));

for (const [slot, pools] of Object.entries(SLOTS)) for (const [equip, names] of Object.entries(pools)) for (const n of names) {
  assert(byName.has(n), `${slot}/${equip}: ${n} does not exist`);
  assert(usable(byName.get(n), equip), `${slot}/${equip}: ${n} needs ${byName.get(n).equipment}`);
}
for (const m of Object.keys(GROUPS)) {
  assert(exercisesFor(all, m, 'gym').length, `no exercises: ${m}`);
  assert(stretchesFor(all, m).length, `no stretches: ${m}`);
  for (const n of warmupFor(m)) assert(byName.has(n), `warm-up ${n} does not exist`);
}
for (const days of [2, 3, 4, 5]) for (const equip of Object.keys(EQUIP)) for (const goal of Object.keys(GOALS)) {
  const week = buildWeek(byName, { days, equip, goal });
  assert.equal(week.length, days);
  for (const d of week) {
    const names = d.items.map((i) => i.name);
    assert(names.length >= 3, `${days}/${equip} ${d.title} is short`);
    assert.equal(new Set(names).size, names.length);
    for (const n of names) {
      const s = swapFor(all, n, names, equip);
      assert(s === null || (!names.includes(s) && usable(byName.get(s), equip)));
    }
  }
}

// every muscle group finds its muscles, on both sides, and every movement an exercise asks for exists
const { structures } = JSON.parse(readFileSync(new URL('./assets/rig.json', import.meta.url)));
for (const g of Object.keys(GROUPS)) for (const side of ['right', 'left']) assert(structures.some((s) => s.layer === 'muscles' && s.side === side && groupOf(s) === g), `no ${side} muscles: ${g}`);
const moves = {};
for (const e of all) { const m = moveFor(e); if (m) { assert(MOVES[m], `${e.name}: no movement ${m}`); (moves[m] ??= []).push(e.name); } }
for (const m of Object.keys(MOVES)) assert(moves[m], `movement never used: ${m}`);
for (const [name, m] of [['Pushups', 'push_up'], ['Barbell Squat', 'weighted_squat'], ['Narrow Stance Leg Press', null], ['Dumbbell Bicep Curl', 'curl'], ['Close-Grip Barbell Bench Press', 'bench_press']]) assert.equal(moveFor(byName.get(name)), m, name);
if (process.argv.includes('-v')) console.log(moves, Object.values(moves).flat().length, 'of', all.length);

assert.deepEqual(trend([{ date: '2026-01-02', kg: 60, reps: 10 }, { date: '2026-01-01', kg: 50, reps: 1 }, { date: '2026-01-02', kg: 0, reps: 30 }]),
  { weighted: true, points: [{ date: '2026-01-01', value: 50 }, { date: '2026-01-02', value: 80 }] });
assert.equal(trend([{ date: '2026-01-01', kg: 0, reps: 12 }]).points[0].value, 12);
console.log('ok');
