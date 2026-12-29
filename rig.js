// Turns named angles into joint rotations, following the rules in human-muscle-rig's docs/integration/poses.md.
import { Quaternion, Vector3 } from 'three';

const RAD = Math.PI / 180;
const UP = new Vector3(0, 1, 0);
const FRONT = new Vector3(0, 0, 1);
const turn = (axis, deg) => new Quaternion().setFromAxisAngle(axis, deg * RAD);

export function createRig(data) {
  const joints = new Map(data.joints.map((j) => [j.name, {
    ...j,
    pos: new Vector3(...j.position),
    axes: Object.fromEntries(Object.entries(j.dof ?? {}).map(([k, a]) => [k, new Vector3(...a).normalize()])),
  }]));
  const order = []; // parents first
  const seen = new Set();
  const visit = (j) => { if (seen.has(j.name)) return; if (j.parent) visit(joints.get(j.parent)); seen.add(j.name); order.push(j); };
  joints.forEach(visit);
  for (const j of order) j.offset = j.parent ? j.pos.clone().sub(joints.get(j.parent).pos) : new Vector3();

  const compose = (j, angles = {}) => Object.entries(j.axes).reduce((q, [k, axis]) => (angles[k] ? q.multiply(turn(axis, angles[k])) : q), new Quaternion());
  const rhythm = data.drivers.shoulder_rhythm;
  const lag = (x) => Math.min(rhythm.limit, Math.max(0, (x - rhythm.from) * rhythm.share));

  /** Named angles per joint -> local rotation per joint. `legs(q, world)` may set the legs once the trunk is known. */
  function solve(named, legs) {
    const angles = structuredClone(named);
    const add = (joint, k, v) => { (angles[joint] ??= {})[k] = (angles[joint][k] ?? 0) + v; };
    for (const s of ['r', 'l']) {
      const lift = angles[`shoulder_${s}`]?.elevation;
      if (lift) add(`acromion_${s}`, 'level', lift * data.drivers.with['acromion.level']['shoulder.elevation']);
      const arm = joints.get(`upper_arm_${s}`);
      const hanging = joints.get(`forearm_${s}`).pos.clone().sub(arm.pos).normalize();
      const dir = hanging.clone().applyQuaternion(compose(arm, angles[arm.name]));
      const t = lag(hanging.angleTo(dir) / RAD) - 2 * lag(Math.asin(Math.min(1, Math.max(-1, -dir.z))) / RAD);
      for (const [path, share] of Object.entries(rhythm.split)) { const [joint, k] = path.split('.'); add(`${joint}_${s}`, k, t * share); }
    }
    const q = Object.fromEntries(order.map((j) => [j.name, compose(j, angles[j.name])]));
    for (const s of ['r', 'l']) {
      const carried = ['girdle', 'shoulder', 'acromion', 'scapula'].reduce((r, n) => r.multiply(q[`${n}_${s}`]), new Quaternion());
      q[`upper_arm_${s}`].premultiply(carried.invert());
      for (const f of data.drivers.follow) {
        const point = new Vector3(...f.point);
        if (s === 'l') point.x *= -1;
        const own = joints.get(`${f.joint}_${s}`);
        const from = point.clone().sub(own.pos).normalize();
        for (let j = joints.get(`${f.of}_${s}`); j.name !== own.parent; j = joints.get(j.parent)) point.sub(j.pos).applyQuaternion(q[j.name]).add(j.pos);
        q[own.name].setFromUnitVectors(from, point.sub(own.pos).normalize());
      }
    }
    legs?.(q);
    for (const j of order) if (j.ease) q[j.name] = new Quaternion().slerp(q[j.ease.of], j.ease.share);
    const world = {};
    const settle = (j) => { world[j.name] ??= (j.parent ? settle(joints.get(j.parent)).clone() : new Quaternion()).multiply(q[j.name]); return world[j.name]; };
    for (const j of order) if (!j.keeps) settle(j);
    for (const j of order) if (j.keeps) { q[j.name] = settle(joints.get(j.parent)).clone().invert().multiply(settle(joints.get(j.keeps))); }
    return q;
  }

  /** World rotation and place of a joint, for a root at `at`. */
  function locate(q, name, at) {
    const chain = [];
    for (let j = joints.get(name); j; j = joints.get(j.parent)) chain.unshift(j);
    const rot = new Quaternion();
    const pos = at.clone();
    for (const j of chain) { if (j.parent) pos.add(j.offset.clone().applyQuaternion(rot)); rot.multiply(q[j.name]); }
    return { rot, pos };
  }

  const rootHeight = data.stand[1] + joints.get('root').pos.y;
  const ankleHeight = data.stand[1] + joints.get('foot_r').pos.y;
  const pelvisHeight = data.stand[1] + joints.get('pelvis').pos.y;

  // Middle of the closed fist, in the hand's own axes, and the direction a bar runs through it.
  const grips = Object.fromEntries(['r', 'l'].map((s) => {
    const at = (n) => joints.get(`${n}_${s}`).pos;
    const mid = at('index_01').clone().add(at('little_01')).multiplyScalar(0.5);
    const along = mid.clone().sub(at('hand')).normalize();
    return [s, { point: mid.sub(at('hand')).addScaledVector(along, 0.012).addScaledVector(FRONT, 0.034), bar: at('index_01').clone().sub(at('little_01')).normalize() }];
  }));
  const grip = (q, s, at) => {
    const { rot, pos } = locate(q, `hand_${s}`, at);
    return { point: pos.add(grips[s].point.clone().applyQuaternion(rot)), bar: grips[s].bar.clone().applyQuaternion(rot) };
  };

  function footRise(foot) { // how far the ankle climbs when the heel lifts around the ball of the foot
    const back = joints.get('foot_r').pos.clone().sub(joints.get('toes_r').pos);
    return back.clone().applyQuaternion(turn(new Vector3(1, 0, 0), foot.lift)).sub(back);
  }

  /** Bends one leg so its foot lands on the floor where `foot` says. */
  function plantLeg(q, s, foot, at) {
    const side = s === 'r' ? -1 : 1;
    const hip = locate(q, 'pelvis', at);
    const [thigh, shin, ankle] = ['thigh', 'shin', 'foot'].map((n) => joints.get(`${n}_${s}`));
    const from = hip.pos.clone().add(thigh.offset.clone().applyQuaternion(hip.rot));
    const heading = turn(UP, side * foot.out);
    const target = new Vector3(side * foot.x, ankleHeight + foot.y, foot.z).add(footRise(foot).applyQuaternion(heading));
    const aim = target.sub(from);
    const reach = (deg) => shin.offset.clone().add(ankle.offset.clone().applyQuaternion(turn(shin.axes.flexion, deg)));
    let [lo, hi] = [0, 155];
    for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (reach(mid).length() > aim.length()) lo = mid; else hi = mid; }
    const line = reach(lo).normalize();
    aim.normalize();
    const rot = new Quaternion().setFromUnitVectors(line, aim);
    const flat = (v) => v.addScaledVector(aim, -v.dot(aim)).normalize();
    // knees track over the feet; lying down, "forward" for a knee is up
    const pole = flat(FRONT.clone().applyQuaternion(heading).addScaledVector(UP, foot.kneeUp));
    const now = flat(FRONT.clone().applyQuaternion(rot));
    rot.premultiply(new Quaternion().setFromUnitVectors(now, pole));
    q[thigh.name] = hip.rot.clone().invert().multiply(rot);
    q[shin.name] = turn(shin.axes.flexion, lo);
    const sole = heading.clone().multiply(turn(new Vector3(1, 0, 0), foot.lift));
    q[ankle.name] = rot.multiply(q[shin.name]).invert().multiply(sole);
    q[`toes_${s}`] = turn(new Vector3(1, 0, 0), -foot.lift);
  }

  /** One frame of a movement (see moves.js for the fields) -> joint rotations and the place of the root. */
  function pose(p) {
    const named = { root: { flexion: p.lean, side_bend: p.tilt }, pelvis: {} };
    for (let i = 1; i <= 5; i++) named[`spine_0${i}`] = { flexion: p.spine / 5, rotation: p.twist * [0.07, 0.09, 0.14, 0.4, 0.3][i - 1] };
    for (const n of ['neck_01', 'neck_02', 'head']) named[n] = { flexion: p.neck / 3 };
    if (p.fist) Object.assign(named, data.fist);
    for (const s of ['r', 'l']) {
      const a = s === 'r' ? p.arm : { ...p.arm, ...p.armL };
      named[`shoulder_${s}`] = { elevation: a.shrug };
      named[`upper_arm_${s}`] = { horizontal: a.across, flexion: a.fwd, abduction: a.out, rotation: a.spin };
      named[`forearm_${s}`] = { flexion: a.elbow };
      named[`radius_${s}`] = { supination: a.palm };
      named[`hand_${s}`] = { flexion: a.wrist };
    }
    const free = { r: p.legR, l: p.legL };
    for (const s of ['r', 'l']) if (free[s]) {
      const g = free[s];
      named[`thigh_${s}`] = { flexion: g.fwd, abduction: g.out ?? 0 };
      named[`shin_${s}`] = { flexion: g.knee };
      named[`foot_${s}`] = { dorsiflexion: g.toe ?? -10 };
    }
    const feet = { r: p.foot, l: { ...p.foot, ...p.footL } };
    const standing = pelvisHeight + footRise(free.r ? feet.l : feet.r).y;
    const at = new Vector3(p.shift, p.height ?? standing - p.drop, p.fore);
    const root = joints.get('pelvis').offset.clone().applyQuaternion(compose(joints.get('root'), named.root));
    at.sub(root);
    const q = solve(named, (qs) => { for (const s of ['r', 'l']) if (!free[s]) plantLeg(qs, s, feet[s], at); });
    if (p.hands) { // hanging or propped: move the body so the fists stay at this height
      const mid = grip(q, 'r', at).point.add(grip(q, 'l', at).point).multiplyScalar(0.5);
      at.add(new Vector3(0, p.hands, 0).sub(mid));
    }
    return { q, at };
  }

  /** The forearm turn that lays a straight bar across the fist: underhand if the pose already is, otherwise overhand. */
  function barPalm(p) {
    let best = [Infinity, p.arm.palm];
    const [from, to] = p.arm.palm > -40 ? [-40, 5] : [-165, -70];
    for (let palm = from; palm <= to; palm += 5) {
      const { q, at } = pose({ ...p, arm: { ...p.arm, palm } });
      const off = 1 - Math.abs(grip(q, 'r', at).bar.x);
      if (off < best[0]) best = [off, palm];
    }
    return best[1];
  }

  return { barPalm, joints, order, solve, pose, grip, rootHeight };
}
