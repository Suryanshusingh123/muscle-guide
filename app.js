import { gearFor, isVariation, moveFor } from './moves.js';
import { PARTS, partsFor } from './parts.js';
import { createBody } from './body3d.js';
import { GROUPS, EQUIP, GOALS, buildWeek, exercisesFor, stretchesFor, warmupFor, swapFor, setsFor, trend } from './data.js';
import { FOODS, ACTIVE, AIMS, calories, dayOfMeals } from './food.js';

const $ = (s, root = document) => root.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const PHOTOS = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';
const KG_PER_LB = 0.45359237;
const KEY = 'muscle-guide';

const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const state = { muscle: 'chest', part: 'lift', equip: 'body', days: 3, goal: 'muscle', unit: 'kg', week: null, log: [], sex: 'men', age: null, cm: null, kg: null, active: 1.55, aim: 'keep', likes: [], ...saved };
const ui = { view: 'train', all: false, day: 0, logName: null, turn: 0 };
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This browser is not saving data, so changes will be lost.'); }
}
let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3500);
}

const panel = $('#panel');
let all = [];
let byName = new Map();
let body = null;

const SETTINGS = { part: 'Part of the session', equip: 'Equipment', days: 'Days a week', goal: 'Goal', unit: 'Units', sex: 'Formula', active: 'Training', aim: 'Goal' };
const ICONS = {
  swap: '<path d="M4 7h11m-3-3 3 3-3 3M16 13H5m3 3-3-3 3-3"/>',
  log: '<path d="M10 4v12M4 10h12"/>',
  drop: '<path d="m5.5 5.5 9 9m0-9-9 9"/>',
};
const icon = (name) => `<svg viewBox="0 0 20 20" aria-hidden="true">${ICONS[name]}</svg>`;
const thumb = (e) => `<span class="thumb">${e?.images.length ? `<img src="${PHOTOS}${esc(e.images[0])}" alt="" width="850" height="567" loading="lazy">` : ''}</span>`;
const capital = (s) => s[0].toUpperCase() + s.slice(1);
const options = (key, map, current) => `<div class="seg" role="group" aria-label="${SETTINGS[key]}">${Object.entries(map).map(([v, label]) => `<button data-set="${key}" data-value="${v}" aria-pressed="${String(current) === v}">${label}</button>`).join('')}</div>`;
const label = (m) => GROUPS[m]?.label ?? m;
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local
const niceDate = (d) => new Date(`${d}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const toUnit = (kg) => Math.round((state.unit === 'kg' ? kg : kg / KG_PER_LB) * 10) / 10;

function playMove(name) {
  const e = byName.get(name);
  ui.playing = e ? name : null;
  if (e) body.play(moveFor(e), gearFor(e)); else body?.stop();
  for (const b of panel.querySelectorAll('[data-play]')) {
    const on = b.dataset.play === ui.playing;
    b.textContent = on ? 'Stop' : 'Show the move';
    b.classList.toggle('on', on);
  }
}

function light() {
  if (!body) return;
  if (ui.playing && !(ui.view === 'train' && $('details[open]', panel)?.dataset.name === ui.playing)) playMove(null);
  if (ui.view === 'week' && state.week) {
    const items = state.week[ui.day].items.map((i) => byName.get(i.name));
    body.show(items.flatMap((e) => e.primaryMuscles), items.flatMap((e) => e.secondaryMuscles));
  } else if (ui.view === 'log' && byName.has(ui.logName)) {
    const e = byName.get(ui.logName);
    body.show(e.primaryMuscles, e.secondaryMuscles);
  } else if (ui.view === 'food') body.show([]);
  else {
    const open = ui.view === 'train' && $('details[open]', panel);
    const e = open && byName.get(open.dataset.name);
    const regions = state.part !== 'lift' ? [] : e ? partsFor(e, state.muscle) : ui.region ? [ui.region] : [];
    body.show([state.muscle], e ? e.secondaryMuscles : [], regions.flatMap((r) => PARTS[state.muscle][r].lit));
  }
}
function face(m, back = GROUPS[m].back) {
  const g = GROUPS[m];
  body?.turn(back ? 155 : g.side ? 80 : -20);
}

const LEVELS = { beginner: 'Beginner', intermediate: 'Intermediate', expert: 'Advanced' };
const level = (e) => `<span class="level ${e.level}"><i></i><i></i><i></i>${LEVELS[e.level]}</span>`;
function row(e) {
  return `<details name="ex" data-name="${esc(e.name)}"><summary>${thumb(e)}<span>${esc(e.name)}<small>${level(e)}${e.equipment === 'body only' ? '' : esc(capital(e.equipment ?? 'other'))}</small></span></summary><div class="how"></div></details>`;
}
function fillRow(d) {
  const e = byName.get(d.dataset.name);
  const how = $('.how', d);
  if (how.childElementCount) return;
  const lift = !['stretching', 'cardio'].includes(e.category);
  how.innerHTML = `
    ${moveFor(e) ? `<button class="main play" data-play="${esc(e.name)}">Show the move</button>${isVariation(e) ? '<p class="basic">The body shows the basic version. Follow the photos for this one.</p>' : ''}` : ''}
    ${e.images.length ? `<div class="photos">${e.images.slice(0, 2).map((src, i) => `<img src="${PHOTOS}${esc(src)}" alt="${esc(e.name)}, ${i ? 'end' : 'start'} position" width="850" height="567" loading="lazy">`).join('')}</div>` : ''}
    ${e.secondaryMuscles.length ? `<p class="helps">Also works ${e.secondaryMuscles.map((m) => label(m).toLowerCase()).join(', ')}</p>` : ''}
    <ol>${e.instructions.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${lift ? `<div class="acts">${state.week ? `<label>Add to <select>${state.week.map((d2, i) => `<option value="${i}">${d2.day}</option>`).join('')}</select></label><button data-add>Add</button>` : '<button data-go="week">Build a week first</button>'}<button data-log="${esc(e.name)}">Log a set</button></div>` : ''}`;
}

function train() {
  const m = state.muscle;
  const parts = PARTS[m];
  const lists = { warm: () => warmupFor(m).map((n) => byName.get(n)), lift: () => exercisesFor(all, m, state.equip), stretch: () => stretchesFor(all, m) };
  const whole = lists[state.part]();
  const split = state.part === 'lift' && parts;
  if (!split) ui.region = null;
  const list = ui.region ? whole.filter((e) => partsFor(e, m).includes(ui.region)) : whole;
  const note = { warm: 'Five easy minutes first, such as a brisk walk. Then 10 slow reps of each.', stretch: 'After training. Hold each stretch for 20 to 30 seconds.' }[state.part];
  // Under "All", one short section per part; an exercise that works two parts sits under the first.
  const sections = split && !ui.region
    ? Object.entries(parts).map(([id, p]) => [id, p.label, whole.filter((e) => partsFor(e, m)[0] === id), whole.filter((e) => partsFor(e, m).includes(id)).length]).filter(([, , l]) => l.length)
    : null;
  const shown = ui.all ? list : list.slice(0, 8);
  panel.innerHTML = `
    <h2><button id="muscle" aria-expanded="false" aria-controls="muscles"><span class="sr">Muscle: </span>${label(m)}</button></h2>
    <div id="muscles" class="muscles" role="group" aria-label="Choose a muscle" hidden>${Object.keys(GROUPS).map((g) => `<button data-muscle="${g}" aria-pressed="${g === m}">${label(g)}</button>`).join('')}</div>
    ${options('part', { warm: 'Warm-up', lift: 'Exercises', stretch: 'Stretch' }, state.part)}
    ${state.part === 'lift' ? options('equip', EQUIP, state.equip) : `<p class="note">${note}</p>`}
    ${split ? `<div class="pick parts" role="group" aria-label="Part of the muscle"><button data-region="" aria-pressed="${!ui.region}">All</button>${Object.entries(parts).map(([id, p]) => `<button data-region="${id}" aria-pressed="${ui.region === id}">${p.label}</button>`).join('')}</div>` : ''}
    ${sections ? sections.map(([id, name, l, total]) => `<section class="list"><h3 class="sub">${name}</h3>${l.slice(0, 3).map(row).join('')}${total > Math.min(3, l.length) ? `<button class="more" data-region="${id}">See all ${total} for ${name.toLowerCase()}</button>` : ''}</section>`).join('') : `<div class="list">${shown.map(row).join('')}</div>`}
    ${list.length ? '' : `<p class="empty">There are no ${EQUIP[state.equip].toLowerCase()} exercises for ${ui.region ? `the ${parts[ui.region].label.toLowerCase()} part of ` : ''}${label(m).toLowerCase()} in this list. <button class="link" data-set="equip" data-value="gym">Show full gym</button></p>`}
    ${!sections && list.length > shown.length ? `<button class="wide" data-all>Show all ${list.length}</button>` : ''}
    ${split ? '<p class="note">Sorted by which part does the most work. The rest of the muscle still helps.</p>' : ''}`;
}

function week() {
  const setup = `<div class="setup">
      <span>Days</span>${options('days', { 2: 2, 3: 3, 4: 4, 5: 5 }, state.days)}
      <span>Equipment</span>${options('equip', EQUIP, state.equip)}
      <span>Goal</span>${options('goal', GOALS, state.goal)}
    </div>`;
  if (!state.week) {
    panel.innerHTML = `<h2>My week</h2><p class="note">Choose your days, equipment and goal. You can swap any exercise afterwards.</p>${setup}<button class="main" data-build>Build my week</button>`;
    return;
  }
  const action = (kind, at, text) => `<button class="icon" data-${kind}="${esc(at)}" aria-label="${esc(text)}" title="${esc(text)}">${icon(kind)}</button>`;
  panel.innerHTML = `
    <h2>My week</h2>
    <details id="setup" ${ui.setup ? 'open' : ''}><summary><span>${state.days} days, ${EQUIP[state.equip].toLowerCase()}, ${GOALS[state.goal].toLowerCase()}<small>Change the plan</small></span></summary>
      ${setup}<button class="main" data-build>Rebuild my week</button></details>
    ${state.week.map((d, i) => `
      <section class="day ${i === ui.day ? 'on' : ''}">
        <h3><button data-day="${i}" aria-pressed="${i === ui.day}"><b>${d.day}</b>${esc(d.title)}</button></h3>
        <ul>${d.items.map((it, j) => `<li>${thumb(byName.get(it.name))}<span>${esc(it.name)}<small>${level(byName.get(it.name))}<span class="sets">${esc(it.sets)}</span></small></span>
          ${action('swap', `${i},${j}`, `Swap ${it.name}`)}${action('log', it.name, `Log ${it.name}`)}${action('drop', `${i},${j}`, `Remove ${it.name}`)}</li>`).join('')}</ul>
      </section>`).join('')}
    <p class="note">When you reach the top of the range on every set, add a little weight or one more rep next time.</p>
    <div class="acts"><button data-print>Print</button><button data-copy>Copy as text</button></div>`;
}

function chart({ weighted, points }) {
  if (points.length < 2) return '<p class="note">Log this exercise on another day to see a trend line.</p>';
  const W = 420, H = 170, L = 38, R = 46, T = 16, B = 26;
  const show = (v) => (weighted ? toUnit(v) : v);
  const vs = points.map((p) => show(p.value));
  const pad = (Math.max(...vs) - Math.min(...vs)) * 0.15 || 1;
  const lo = Math.max(0, Math.min(...vs) - pad), hi = Math.max(...vs) + pad;
  const t = points.map((p) => Date.parse(p.date));
  const x = (i) => L + ((t[i] - t[0]) / (t.at(-1) - t[0])) * (W - L - R);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const unit = weighted ? state.unit : 'reps';
  const pts = vs.map((v, i) => ({ x: x(i), y: y(v), text: `${niceDate(points[i].date)}: ${v} ${unit}` }));
  const end = pts.at(-1);
  return `<figure><figcaption>${weighted ? `Estimated one-rep max, ${state.unit}` : 'Best reps in a set'}</figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="From ${esc(pts[0].text)} to ${esc(end.text)}. Every set is in the list below." data-pts="${esc(JSON.stringify(pts))}">
      ${[lo + pad, hi - pad].filter((v, i, a) => !i || v !== a[0]).map((v) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v * 10) / 10}</text>`).join('')}
      <text x="${L}" y="${H - 6}">${niceDate(points[0].date)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${niceDate(points.at(-1).date)}</text>
      <line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/>
      <polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}"/>
      ${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4"/>`).join('')}
      <text class="last" x="${end.x + 8}" y="${end.y + 4}">${vs.at(-1)}</text>
    </svg><output></output></figure>`;
}

function log() {
  const planned = state.week?.flatMap((d) => d.items.map((i) => i.name)) ?? [];
  const names = [...new Set([...state.log.map((l) => l.name), ...planned])];
  ui.logName ??= names[0] ?? 'Pushups';
  const mine = state.log.filter((l) => l.name === ui.logName).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
  panel.innerHTML = `
    <div class="head"><h2>Progress</h2>${options('unit', { kg: 'kg', lb: 'lb' }, state.unit)}</div>
    <form id="logform">
      <label class="full">Exercise<input name="name" list="names" value="${esc(ui.logName)}" required autocomplete="off"></label>
      <datalist id="names">${[...new Set([...names, ...all.map((e) => e.name)])].map((n) => `<option value="${esc(n)}">`).join('')}</datalist>
      <label>Weight (${state.unit})<input name="weight" type="number" inputmode="decimal" min="0" max="2000" step="any" placeholder="0" value="${mine[0]?.kg ? toUnit(mine[0].kg) : ''}"></label>
      <label>Reps<input name="reps" type="number" inputmode="numeric" min="1" max="999" required value="${mine[0]?.reps ?? ''}"></label>
      <label>Date<input name="date" type="date" max="${today()}" value="${today()}" required></label>
      <button class="main full">Save set</button>
    </form>
    ${mine.length ? `${chart(trend(mine))}
      <table><thead><tr><th>Date</th><th>Weight</th><th>Reps</th><th><span class="sr">Delete</span></th></tr></thead><tbody>
      ${mine.map((l) => `<tr><td>${niceDate(l.date)}</td><td>${l.kg ? `${toUnit(l.kg)} ${state.unit}` : 'Body'}</td><td>${l.reps}</td><td><button data-del="${l.id}" aria-label="Delete set from ${niceDate(l.date)}">Delete</button></td></tr>`).join('')}</tbody></table>`
    : `<p class="empty">No sets saved for ${esc(ui.logName)} yet. Leave weight empty for bodyweight moves.</p>`}
    <p class="note">Saved only in this browser. Clearing its site data deletes it.</p>`;
}

const grams = (g) => (state.unit === 'kg' ? `${g} g` : `${Math.round(g / 2.835) / 10} oz`);
function foodResult() {
  const t = calories(state);
  if (!t) return '<p class="empty">Enter your age, height and weight to see your daily calories.</p>';
  if (t.stop) return `<p class="empty">${t.stop}</p>`;
  const day = dayOfMeals(state.likes, t, ui.turn);
  const got = day && { kcal: day.reduce((s, m) => s + m.kcal, 0), p: day.reduce((s, m) => s + m.p, 0) };
  const short = day && [got.kcal < t.kcal * 0.95 && 'calories', got.p < t.protein * 0.8 && 'protein'].filter(Boolean).join(' and ');
  return `<div class="card"><p class="kcal"><b>${t.kcal.toLocaleString()}</b> kcal a day</p>
    <ul class="macros"><li><b>${t.protein} g</b> protein</li><li><b>${t.carbs} g</b> carbs</li><li><b>${t.fat} g</b> fat</li></ul></div>
    <p class="note">${state.aim === 'keep' ? 'An estimate of what keeps your weight steady.' : `About ${t.keep.toLocaleString()} would keep your weight steady.`} Weigh yourself for two or three weeks and adjust.</p>
    <h3 class="sub">A day of meals</h3>
    ${day ? `${day.map((m) => `<section class="meal"><h4>${m.title}<small>${m.kcal} kcal, ${m.p} g protein</small></h4>
        <ul>${m.parts.map(({ food, g }) => `<li>${food.name}<span>${grams(g)}</span></li>`).join('')}</ul></section>`).join('')}
      <p class="note">Total ${got.kcal.toLocaleString()} kcal, ${got.p} g protein. ${short ? `This is short on ${short}. Pick more ${short === 'protein' ? 'protein foods' : 'protein foods, carbs or extras'} below.` : ''} Weights are cooked, except oats, which are dry.</p>
      <div class="acts"><button data-turnmeals>Show another day</button></div>`
    : '<p class="empty">Pick at least one protein and one carb below.</p>'}`;
}
function food() {
  const metric = state.unit === 'kg';
  const inches = state.cm ? Math.round(state.cm / 2.54) : null;
  const num = (name, text, v, min, max) => `<label>${text}<input name="${name}" type="number" inputmode="decimal" min="${min}" max="${max}" step="any" value="${v ?? ''}"></label>`;
  panel.innerHTML = `
    <div class="head"><h2>Food</h2>${options('unit', { kg: 'kg, cm', lb: 'lb, ft' }, state.unit)}</div>
    <form id="you" class="${metric ? '' : 'four'}">
      ${num('age', 'Age', state.age, 18, 100)}
      ${metric ? num('cm', 'Height (cm)', state.cm && Math.round(state.cm), 120, 230) : num('ft', 'Height (ft)', inches && Math.floor(inches / 12), 3, 7) + num('inch', '(in)', inches && inches % 12, 0, 11)}
      ${num('weight', `Weight (${state.unit})`, state.kg && toUnit(state.kg), metric ? 30 : 66, metric ? 300 : 660)}
    </form>
    <div class="setup">
      <span>Formula</span>${options('sex', { men: 'Men', women: 'Women' }, state.sex)}
      <span>Training</span>${options('active', ACTIVE, state.active)}
      <span>Goal</span>${options('aim', AIMS, state.aim)}
    </div>
    <div id="foodout" aria-live="polite">${foodResult()}</div>
    <h3 class="sub">Foods you like</h3>
    ${Object.entries(FOODS).map(([kind, foods]) => `<p class="kind">${kind}</p><div class="pick" role="group" aria-label="${kind}">${foods.map((f) => `<button data-like="${f.name}" aria-pressed="${state.likes.includes(f.name)}">${f.name}</button>`).join('')}</div>`).join('')}
    <p class="note">Only foods you pick are used, so leave out anything you are allergic to. If you are pregnant, have a medical condition or have had an eating disorder, ask a doctor or dietitian instead. Saved only in this browser.</p>`;
}

function render() {
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-current', b.dataset.view === ui.view ? 'page' : 'false'));
  ({ train, week, log, food })[ui.view]();
  light();
}
function go(view) { ui.view = view; render(); }
function pickMuscle(m, turn, region = null) {
  if (region) state.part = 'lift';
  ui.region = region;
  state.muscle = m;
  ui.all = false;
  save();
  go('train');
  if (turn) face(m);
}

function muscleMenu(open) {
  $('#muscles').hidden = !open;
  $('#muscle').setAttribute('aria-expanded', open);
}
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && $('#muscles')?.hidden === false) { muscleMenu(false); $('#muscle').focus(); }
});
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (b.id === 'muscle') return muscleMenu($('#muscles').hidden);
  if (d.muscle) { pickMuscle(d.muscle, true); return $('#muscle').focus(); }
  if (d.view) go(d.view);
  else if (d.go) go(d.go);
  else if (d.turn) body?.turn(+d.turn);
  else if (d.play) {
    if (!body) return toast('The 3D body is still loading.');
    playMove(d.play === ui.playing ? null : d.play);
  }
  else if (d.set) {
    state[d.set] = d.set === 'days' ? +d.value : d.value;
    ui.all = false;
    save(); render();
    $(`[data-set="${d.set}"][data-value="${d.value}"]`, panel)?.focus();
  } else if (d.like) {
    const on = !state.likes.includes(d.like);
    state.likes = on ? [...state.likes, d.like] : state.likes.filter((n) => n !== d.like);
    b.setAttribute('aria-pressed', on);
    ui.turn = 0;
    save(); $('#foodout').innerHTML = foodResult();
  } else if ('turnmeals' in d) { ui.turn += 1; $('#foodout').innerHTML = foodResult(); $('[data-turnmeals]').focus({ preventScroll: true }); }
  else if ('region' in d) {
    ui.region = d.region || null;
    ui.all = false;
    render();
    $(`.parts [data-region="${d.region}"]`).focus({ preventScroll: true });
    panel.parentElement.scrollTop = 0;
    if (PARTS[state.muscle][ui.region]?.back) face(state.muscle, true);
  } else if ('all' in d) { ui.all = true; render(); }
  else if ('build' in d) {
    if (state.week && !confirm('Rebuild your week? This replaces your current plan, including swaps.')) return;
    state.week = buildWeek(byName, state);
    ui.day = 0;
    save(); render();
  } else if (d.day) { ui.day = +d.day; render(); $(`[data-day="${d.day}"]`).focus(); }
  else if (d.swap || d.drop) {
    const [i, j] = (d.swap ?? d.drop).split(',').map(Number);
    const { items } = state.week[i];
    ui.day = i;
    if (d.drop) items.splice(j, 1);
    else {
      const next = swapFor(all, items[j].name, items.map((x) => x.name), state.equip);
      if (!next) return toast('No other exercise fits this equipment.');
      items[j] = { name: next, sets: setsFor(byName.get(next), state.goal) };
    }
    save(); render();
    if (d.swap) $(`[data-swap="${d.swap}"]`).focus();
  } else if ('add' in d) {
    const { name } = b.closest('details').dataset;
    const day = state.week[$('select', b.parentElement).value];
    if (day.items.some((x) => x.name === name)) return toast(`Already in ${day.day}.`);
    day.items.push({ name, sets: setsFor(byName.get(name), state.goal) });
    save(); toast(`Added to ${day.day}.`);
  } else if (d.log) { ui.logName = d.log; go('log'); }
  else if (d.del) { state.log = state.log.filter((l) => l.id !== +d.del); save(); render(); }
  else if ('print' in d) print();
  else if ('copy' in d) {
    const text = state.week.map((x) => `${x.day}: ${x.title}\n${x.items.map((i) => `- ${i.name}, ${i.sets}`).join('\n')}`).join('\n\n');
    try { await navigator.clipboard.writeText(text); toast('Copied.'); } catch { toast('The browser blocked copying. Use Print instead.'); }
  }
});
panel.addEventListener('toggle', (ev) => {
  if (ev.target.id === 'setup') { ui.setup = ev.target.open; return; }
  if (ev.target.open) fillRow(ev.target);
  light();
}, true);
panel.addEventListener('error', (ev) => { if (ev.target.tagName === 'IMG') ev.target.remove(); }, true);
panel.addEventListener('change', (ev) => {
  if (ev.target.name === 'name' && byName.has(ev.target.value)) { ui.logName = ev.target.value; render(); $('[name=weight]').focus(); }
});
panel.addEventListener('input', (ev) => {
  const form = ev.target.closest('#you');
  if (!form) return;
  const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, +x || 0]));
  state.age = v.age || null;
  state.cm = v.cm ?? (v.ft * 12 + v.inch) * 2.54;
  state.kg = state.unit === 'kg' ? v.weight : v.weight * KG_PER_LB;
  save(); $('#foodout').innerHTML = foodResult(); // only the result, so typing keeps its focus
});
panel.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ev.target.id !== 'logform') return;
  const f = Object.fromEntries(new FormData(ev.target));
  if (!byName.has(f.name)) return toast('Pick an exercise from the list.');
  const w = +f.weight || 0;
  state.log.push({ id: Date.now(), name: f.name, date: f.date, reps: +f.reps, kg: state.unit === 'kg' ? w : w * KG_PER_LB });
  ui.logName = f.name;
  save(); render(); toast('Set saved.');
});
panel.addEventListener('pointermove', (ev) => {
  const svg = ev.target.closest('figure svg');
  if (!svg) return;
  const r = svg.getBoundingClientRect();
  const at = ((ev.clientX - r.left) / r.width) * svg.viewBox.baseVal.width;
  const p = JSON.parse(svg.dataset.pts).reduce((a, b) => (Math.abs(b.x - at) < Math.abs(a.x - at) ? b : a));
  const c = $('.cross', svg);
  c.setAttribute('x1', p.x); c.setAttribute('x2', p.x); c.setAttribute('visibility', 'visible');
  svg.nextElementSibling.textContent = p.text;
});

const tag = $('#tag');
function onHover(h, e) {
  tag.classList.toggle('on', !!h);
  if (!h) return;
  tag.textContent = h.name;
  tag.style.left = `${e.clientX}px`;
  tag.style.top = `${e.clientY}px`;
}

try {
  const res = await fetch('assets/exercises.json');
  if (!res.ok) throw new Error(res.status);
  all = await res.json();
  byName = new Map(all.map((e) => [e.name, e]));
  render();
} catch (err) {
  console.error(err);
  panel.innerHTML = '<p class="empty">The exercise list did not load. Reload the page to try again.</p>';
}
try {
  body = await createBody($('#body'), { onPick: (m, region) => pickMuscle(m, false, m === state.muscle && ui.view === 'train' ? region : null), onHover });
  $('#loading').remove();
  if (GROUPS[state.muscle].back) face(state.muscle);
  light();
} catch (err) {
  console.error(err);
  $('#loading').textContent = 'The 3D body did not load. The muscle menu still works.';
}
