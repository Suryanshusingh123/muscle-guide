// [name, kcal, protein, carbs, fat per 100 g, largest sensible portion in g, suits breakfast]
// Rounded typical values. Rice, pasta, quinoa, meat, fish and beans are cooked weight; oats are dry.
const table = {
  Protein: [
    ['Chicken breast', 165, 31, 0, 3.6, 250], ['Lean beef', 217, 26, 0, 12, 220], ['Salmon', 206, 22, 0, 12, 220], ['Canned tuna', 116, 26, 0, 1, 220], ['Shrimp', 99, 24, 0, 0.3, 250],
    ['Eggs', 143, 12.6, 0.7, 9.5, 200, true], ['Greek yogurt', 73, 10, 4, 2, 350, true], ['Cottage cheese', 84, 11, 4, 2.3, 300, true], ['Paneer', 300, 19, 4, 23, 130],
    ['Firm tofu', 144, 17, 3, 9, 250, true], ['Tempeh', 192, 20, 8, 11, 200], ['Lentils', 116, 9, 20, 0.4, 350], ['Chickpeas', 164, 9, 27, 2.6, 300], ['Black beans', 132, 9, 24, 0.5, 300],
  ],
  Carbs: [
    ['Rice', 130, 2.7, 28, 0.3, 400], ['Roti', 297, 9.6, 46, 7.5, 160], ['Pasta', 158, 5.8, 31, 0.9, 350], ['Potatoes', 87, 1.9, 20, 0.1, 450], ['Sweet potatoes', 90, 2, 21, 0.2, 450], ['Quinoa', 120, 4.4, 21, 1.9, 350],
    ['Oats', 379, 13, 68, 6.5, 120, true], ['Whole wheat bread', 252, 12, 43, 3.5, 150, true],
  ],
  Vegetables: [
    ['Broccoli', 35, 2.4, 7, 0.4], ['Spinach', 23, 2.9, 3.6, 0.4], ['Tomatoes', 18, 0.9, 3.9, 0.2], ['Bell pepper', 26, 1, 6, 0.3], ['Carrots', 41, 0.9, 10, 0.2], ['Mushrooms', 22, 3, 3, 0.3], ['Green beans', 35, 1.9, 8, 0.3], ['Cauliflower', 25, 1.9, 5, 0.3],
  ],
  Fruit: [['Banana', 89, 1.1, 23, 0.3], ['Apple', 52, 0.3, 14, 0.2], ['Mango', 60, 0.8, 15, 0.4], ['Blueberries', 57, 0.7, 14, 0.3], ['Strawberries', 32, 0.7, 7.7, 0.3]],
  Extras: [['Olive oil', 884, 0, 0, 100, 20], ['Peanut butter', 598, 22, 22, 51, 40, true], ['Almonds', 579, 21, 22, 50, 40, true], ['Avocado', 160, 2, 9, 15, 150, true], ['Cheddar', 403, 23, 3, 33, 50]],
};
export const FOODS = Object.fromEntries(Object.entries(table).map(([kind, rows]) => [kind,
  rows.map(([name, kcal, p, c, f, max = 120, breakfast = false]) => ({ name, kcal, p, c, f, max, breakfast }))]));

export const ACTIVE = { 1.2: 'None', 1.375: '1–3 days', 1.55: '3–5 days', 1.725: '6–7 days' };
export const AIMS = { lose: 'Lose fat', keep: 'Stay the same', gain: 'Build muscle' };

/** Mifflin-St Jeor resting energy x activity, then a modest change for the goal. */
export function calories({ sex, age, cm, kg, active, aim }) {
  if (!(age && cm && kg)) return null;
  if (age < 18) return { stop: 'This formula is for adults. Under 18, ask a doctor or dietitian how much to eat.' };
  if (age > 100 || cm < 120 || cm > 230 || kg < 30 || kg > 300) return { stop: 'Check your age, height and weight. One of them is outside the range this formula covers.' };
  const keep = (10 * kg + 6.25 * cm - 5 * age + (sex === 'men' ? 5 : -161)) * active;
  const bmi = kg / (cm / 100) ** 2;
  if (aim === 'lose' && bmi < 18.5) return { stop: 'Your weight is already low for your height, so this will not set a fat-loss target. Talk to a doctor first.' };
  const floor = sex === 'men' ? 1500 : 1200;
  const wanted = keep * { lose: 0.85, keep: 1, gain: 1.1 }[aim];
  const kcal = Math.round((aim === 'lose' ? Math.max(wanted, Math.min(floor, keep)) : wanted) / 10) * 10;
  // protein by a healthy-range weight, so a high body weight does not inflate it
  const protein = Math.round(1.6 * Math.min(kg, 25 * (cm / 100) ** 2));
  const fat = Math.round((kcal * 0.3) / 9);
  return { kcal, keep: Math.round(keep / 10) * 10, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)) };
}

const sum = (parts, key) => parts.reduce((t, { food, g }) => t + (food[key] * g) / 100, 0);
export const totals = (parts) => ({ kcal: Math.round(sum(parts, 'kcal')), p: Math.round(sum(parts, 'p')) });
const between = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function portion(kcal, protein, main, carb, side, extra) {
  const parts = [{ food: main, g: 0 }, { food: carb, g: 0 }];
  const [m, c] = parts;
  if (side) parts.push({ food: side, g: 120 });
  const x = extra && { food: extra, g: extra.max * 0.4 };
  if (x) parts.push(x);
  // the carb brings some protein too, so aim the main food at most of what is left
  m.g = between(((protein - sum(parts, 'p')) * 85) / main.p, 0, main.max);
  const fill = (part) => { part.g = between(part.g + ((kcal - sum(parts, 'kcal')) * 100) / part.food.kcal, 0, part.food.max); };
  fill(c);
  if (x) fill(x); // tops up a short meal, or trims one that is over
  fill(m);
  for (const part of parts) part.g = Math.round(part.g / 5) * 5;
  return parts.filter((part) => part.g > 0);
}

const MEALS = [['Breakfast', 0.25], ['Lunch', 0.3], ['Dinner', 0.3], ['Snack', 0.15]];

/** One day of meals from the liked foods, or null when there is no protein or no carb to build on. */
export function dayOfMeals(likes, target, turn = 0) {
  const liked = Object.fromEntries(Object.entries(FOODS).map(([k, foods]) => [k, foods.filter((f) => likes.includes(f.name))]));
  if (!liked.Protein.length || !liked.Carbs.length) return null;
  return MEALS.map(([title, share], i) => {
    const light = title === 'Breakfast' || title === 'Snack';
    const pick = (kind) => {
      const fits = liked[kind].filter((f) => f.breakfast === light);
      const pool = fits.length ? fits : liked[kind];
      return pool[(turn + i) % pool.length];
    };
    const side = light ? pick('Fruit') ?? null : pick('Vegetables') ?? pick('Fruit');
    const parts = portion(target.kcal * share, target.protein * share, pick('Protein'), pick('Carbs'), side, pick('Extras'));
    return { title, parts, ...totals(parts) };
  });
}
