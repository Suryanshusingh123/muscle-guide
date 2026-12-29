// Run: node rig.test.js   Compares the solver with the reference rotations that ship with the model.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, next) => (s === 'three' ? next(new URL('./vendor/three.module.js', import.meta.url).href, c) : next(s, c)) });
const { createRig } = await import('./rig.js');
const { Quaternion } = await import('three');

const data = JSON.parse(readFileSync(new URL('./assets/rig.json', import.meta.url)));
const rig = createRig(data);
for (const [name, { angles, rotations }] of Object.entries(data.check)) {
  const q = rig.solve(angles);
  let worst = [0];
  for (const j of rig.order) {
    const want = new Quaternion(...(rotations[j.name] ?? [0, 0, 0, 1]));
    const off = want.angleTo(q[j.name]) * 57.3;
    if (off > worst[0]) worst = [off, j.name];
  }
  console.log(name, 'largest difference', worst[0].toFixed(2), 'degrees', worst[1] ?? '');
  assert(worst[0] < 1.5, `${name}: ${worst}`);
}
