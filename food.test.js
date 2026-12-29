// Run: node food.test.js
import assert from 'node:assert/strict';
import { FOODS, calories, dayOfMeals } from './food.js';

for (const f of Object.values(FOODS).flat()) { // macros must roughly explain the calories
  const est = f.p * 4 + f.c * 4 + f.f * 9;
  assert(Math.abs(est - f.kcal) <= Math.max(12, f.kcal * 0.15), `${f.name}: ${est} vs ${f.kcal}`);
}
const me = { sex: 'men', age: 30, cm: 180, kg: 80, active: 1.55, aim: 'keep' };
assert.equal(calories(me).kcal, 2760); // (800 + 1125 - 150 + 5) * 1.55 = 2759
assert.equal(calories({ ...me, aim: 'lose' }).kcal, 2350);
assert(calories({ ...me, age: 16 }).stop);
assert(calories({ ...me, kg: 55, aim: 'lose' }).stop);
assert.equal(calories({ ...me, age: 0 }), null);
const small = { sex: 'women', age: 60, cm: 150, kg: 45, active: 1.2, aim: 'lose' };
assert(calories(small).kcal <= calories(small).keep && calories(small).kcal >= Math.min(1200, calories(small).keep - 10));

assert.equal(dayOfMeals(['Rice'], calories(me)), null);
let worst = 0, low = 1, n = 0;
for (const p of FOODS.Protein) for (const c of FOODS.Carbs) for (const x of [null, ...FOODS.Extras]) for (const kcal of [1500, 2000, 2500, 3000]) {
  const t = { kcal, protein: 120 };
  const day = dayOfMeals([p.name, c.name, 'Broccoli', 'Banana', ...(x ? [x.name] : [])], t);
  const got = day.reduce((s, m) => s + m.kcal, 0), prot = day.reduce((s, m) => s + m.p, 0);
  for (const m of day) for (const q of m.parts) assert(q.g > 0 && q.g <= q.food.max);
  assert(got <= kcal * 1.05, `${p.name}+${c.name}+${x?.name} ${got}/${kcal}`);
  n++; if (Math.abs(got / kcal - 1) > 0.05) worst++; if (prot < 96) low++;
}
console.log(`ok, ${n} days: ${worst} miss calories by over 5%, ${low} are under 80% of protein`);
const show = dayOfMeals(['Eggs', 'Chicken breast', 'Paneer', 'Greek yogurt', 'Oats', 'Rice', 'Roti', 'Spinach', 'Broccoli', 'Banana', 'Apple', 'Almonds', 'Olive oil'], calories(me));
if (process.argv.includes('-v')) for (const m of show) console.log(m.title, m.kcal, m.p, m.parts.map((q) => `${q.g}g ${q.food.name}`).join(', '));
