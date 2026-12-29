import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { groupOf } from './data.js';
import { HALVES, PARTS } from './parts.js';
import { createRig } from './rig.js';
import { MOVES, STAND, duration, keyPose, poseAt, withBar } from './moves.js';

const CELLS = 512; // the model paints itself from a strip of 512 colours, one per muscle or bone

// Muscle fibres drawn in the shader, running along the bone each patch of skin hangs from.
function dress(material, split) {
  material.roughness = 0.52;
  material.onBeforeCompile = (s) => {
    s.uniforms.split = { value: split };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vRest;
        uniform vec3 split[${split.length}]; // cell, height, cell of the lower half
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`)
      .replace('#include <map_fragment>', `vec2 spot = vMapUv;
        for (int i = 0; i < ${split.length}; i++) if (floor(vMapUv.x * 512.) == split[i].x && vRest.y < split[i].y) spot.x = (split[i].z + .5) / 512.;
        vec4 sampled = texture2D(map, spot);
        diffuseColor *= sampled;
        float red = smoothstep(.02, .06, diffuseColor.r - diffuseColor.b);
        float across = vRest.x * 420. + vRest.z * 260.;
        float fibre = noise(vec2(across, vRest.y * 26.)) * .65 + noise(vec2(across * 2.3, vRest.y * 60.)) * .35;
        diffuseColor.rgb *= mix(1., .62 + .76 * fibre, red);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor += red * (.5 - fibre) * .3;');
  };
}

const bare = (id) => id.replace(/_[lr]$/, '');

export async function createBody(canvas, { onPick, onHover }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 30);
  const sun = new THREE.DirectionalLight(0xfff1e6, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.4, right: 1.4, top: 2.5, bottom: -1, near: 0.1, far: 9 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.01;
  const rim = new THREE.DirectionalLight(0xbfd4ff, 1.5);
  scene.add(sun, sun.target, rim);

  const url = (p) => new URL(p, import.meta.url).href;
  const [gltf, data] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url('./assets/body.glb')),
    fetch(url('./assets/rig.json')).then((r) => r.json()),
  ]);
  const model = gltf.scene;
  const rig = createRig(data);
  const bones = Object.fromEntries(rig.order.map((j) => [j.name, model.getObjectByName(j.name)]));
  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });

  const paint = new Uint8Array(CELLS * 4);
  const strip = new THREE.DataTexture(paint, CELLS, 1);
  strip.colorSpace = THREE.SRGBColorSpace;
  // Some muscles are one piece in the model but train as an upper and a lower half: the lower half gets a spare colour cell.
  const spare = Array.from({ length: CELLS }, (_, i) => i).filter((i) => ![...data.structures, ...data.patches].some((s) => s.cell === i));
  const halved = data.structures.filter((s) => HALVES.includes(bare(s.id)));
  const heights = new Map(halved.map((s) => [s.cell, [Infinity, -Infinity]]));
  for (const { geometry: { attributes: { uv, position } } } of meshes) for (let i = 0; i < uv.count; i++) {
    const h = heights.get(Math.floor(uv.getX(i) * CELLS));
    if (h) { const y = position.getY(i); h[0] = Math.min(h[0], y); h[1] = Math.max(h[1], y); }
  }
  const split = halved.map((s, i) => new THREE.Vector3(s.cell, (heights.get(s.cell)[0] + heights.get(s.cell)[1]) / 2, spare[i]));
  for (const m of meshes) {
    m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    m.material = new THREE.MeshStandardMaterial({ map: strip, roughness: 0.52 });
    dress(m.material, split);
  }
  scene.add(model);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(1.5, 64).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.45 }));
  ground.receiveShadow = true;
  scene.add(ground);

  // --- colours -------------------------------------------------------------------------------------------------
  const cells = new Map(); // cell -> { name, groups }
  const byId = new Map(data.structures.map((s) => [s.id, s]));
  const surfaces = new Map(); // a sheet of tendon that stands for the muscle under it
  for (const s of data.structures) for (const id of s.surface ?? []) surfaces.set(id, s);
  for (const s of data.structures) {
    const muscle = s.layer === 'muscles' ? s : surfaces.get(s.id);
    cells.set(s.cell, { name: (muscle ?? s).name, muscle: Boolean(muscle), sheet: s.layer === 'connective', groups: muscle ? [groupOf(muscle)].filter(Boolean) : [], ids: muscle ? [bare(muscle.id)] : [] });
  }
  for (const p of data.patches) {
    const top = byId.get(p.covering);
    const own = cells.get(top.cell);
    cells.set(p.cell, { ...own, groups: [...new Set([...own.groups, ...p.deep.map((id) => groupOf(byId.get(id))).filter(Boolean)])], ids: [...own.ids, ...p.deep.map(bare)] });
  }
  for (const s of split) {
    const own = cells.get(s.x);
    cells.set(s.z, { ...own, ids: own.ids.map((id) => `${id}:bottom`) });
    cells.set(s.x, { ...own, ids: own.ids.map((id) => `${id}:top`) });
  }
  const LOOK = { muscle: '#4a1512', sheet: '#5a413d', bone: '#3c4247', lit: '#ff4a2e', help: '#84301f' };
  /** Lights whole muscle groups, or only the structures in `lit`; the rest of the group then glows softly. */
  function show(main, helpers = [], lit = []) {
    for (let i = 0; i < CELLS; i++) {
      const c = cells.get(i);
      const hex = !c ? LOOK.bone : (lit.length ? c.ids.some((id) => lit.includes(id)) : c.groups.some((g) => main.includes(g))) ? LOOK.lit : c.groups.some((g) => main.includes(g) || helpers.includes(g)) ? LOOK.help : c.muscle && !c.sheet ? LOOK.muscle : c.sheet ? LOOK.sheet : LOOK.bone;
      const n = parseInt(hex.slice(1), 16);
      paint.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4);
    }
    strip.needsUpdate = true;
    draw();
  }

  // --- what the hands hold ---------------------------------------------------------------------------------------
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa3aa, metalness: 0.85, roughness: 0.32 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x23272b, metalness: 0.2, roughness: 0.6 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x2c3237, roughness: 0.75 });
  const part = (geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const rod = (r, l) => new THREE.CylinderGeometry(r, r, l, 28).rotateZ(Math.PI / 2); // along x
  const group = (...parts) => { const g = new THREE.Group(); g.add(...parts); g.visible = false; scene.add(g); return g; };
  const dumbbell = () => group(part(rod(0.014, 0.16), steel), ...[-1, 1].map((s) => part(rod(0.05, 0.065), rubber, s * 0.1)));
  const gear = {
    dumbbells: [dumbbell(), dumbbell()],
    barbell: [group(part(rod(0.014, 1.75), steel), ...[-1, 1].flatMap((s) => [part(rod(0.17, 0.045), rubber, s * 0.7), part(rod(0.12, 0.035), rubber, s * 0.75)]))],
  };
  gear.bar = [group(part(rod(0.013, 1.15), steel))];
  const box = (w, h, d, ...at) => part(new THREE.BoxGeometry(w, h, d), pad, ...at);
  const seat = (h) => group(box(0.36, 0.06, 0.36, 0, h - 0.03, -0.08), part(new THREE.CylinderGeometry(0.03, 0.03, h - 0.06, 20), steel, 0, (h - 0.06) / 2, -0.08));
  const props = {
    bar: group(part(rod(0.014, 1.28), steel, 0, 2.3), ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(0.03, 0.03, 2.35, 20), steel, s * 0.64, 1.175))),
    bench: group(box(0.3, 0.07, 1.25, 0, 0.395, -0.45), ...[-0.95, 0.02].map((z) => part(new THREE.BoxGeometry(0.06, 0.36, 0.06), steel, 0, 0.18, z))),
    rails: group(...[-1, 1].flatMap((s) => [part(new THREE.CylinderGeometry(0.018, 0.018, 0.8, 20).rotateX(Math.PI / 2), steel, s * 0.27, 1.05, 0), ...[-0.36, 0.36].map((z) => part(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 20), steel, s * 0.27, 0.525, z))])),
    seat: seat(0.45),
    'tall seat': seat(0.52),
  };
  const things = [...Object.values(gear).flat(), ...Object.values(props)];
  const ALONG = new THREE.Vector3(1, 0, 0);
  function holdGear(kind) {
    const [r, l] = ['r', 'l'].map((s) => rig.grip(Object.fromEntries(rig.order.map((j) => [j.name, bones[j.name].quaternion])), s, bones.root.position));
    if (kind === 'dumbbells') [r, l].forEach((g, i) => { gear.dumbbells[i].position.copy(g.point); gear.dumbbells[i].quaternion.setFromUnitVectors(ALONG, g.bar); });
    if (kind === 'barbell' || kind === 'bar') {
      const [bar] = gear[kind];
      bar.position.copy(r.point).add(l.point).multiplyScalar(0.5);
      bar.quaternion.setFromUnitVectors(ALONG, l.point.clone().sub(r.point).normalize());
    }
  }

  // --- posing ------------------------------------------------------------------------------------------------------
  let moved = true;
  function put({ q, at }) {
    moved = true;
    for (const j of rig.order) bones[j.name].quaternion.copy(q[j.name]);
    bones.root.position.copy(at);
  }
  const standing = rig.pose(STAND);
  put(standing);
  const mixer = new THREE.AnimationMixer(model);

  // --- camera ------------------------------------------------------------------------------------------------------
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enablePan: false, enableDamping: false, minPolarAngle: 0.5, maxPolarAngle: 1.75 });
  let fit = 1;
  let frame = null;
  /** What the camera must fit: the joints and everything on show, over the whole movement. */
  function measure(...times) {
    const all = new THREE.Box3();
    for (const t of times) {
      if (t !== null) { playing.time = t; advance(0); }
      model.updateMatrixWorld(true);
      const joints = new THREE.Box3().setFromPoints(Object.values(bones).map((o) => o.getWorldPosition(new THREE.Vector3()))).expandByScalar(0.1);
      all.union(joints);
      for (const g of things) if (g.visible) all.expandByObject(g);
    }
    all.min.y = Math.min(all.min.y, 0);
    const size = all.getSize(new THREE.Vector3());
    frame = { centre: all.getCenter(new THREE.Vector3()), tall: size.y + 0.1, wide: Math.hypot(size.x, size.z) };
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    aimCamera();
  }
  function aimCamera() {
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const next = Math.max(frame.tall / 2 / half, frame.wide / 2 / half / camera.aspect) + 0.35;
    const away = camera.position.clone().sub(controls.target);
    const zoom = away.lengthSq() ? away.length() / fit : 1;
    if (!away.lengthSq()) away.set(0, 0.03, 1);
    controls.target.copy(frame.centre);
    camera.position.copy(controls.target).addScaledVector(away.normalize(), next * zoom);
    fit = next;
    controls.minDistance = fit * 0.35;
    controls.maxDistance = fit * 1.3;
    controls.update();
    draw();
  }

  // --- drawing, only when something changes ------------------------------------------------------------------------
  let queued = false;
  let last = 0;
  let turning = null;
  let playing = null;
  function draw() { if (!queued) { queued = true; requestAnimationFrame(render); } }
  function advance(dt) {
    playing.time += dt;
    const { move, action } = playing;
    if (action) { action.time = playing.time % action.getClip().duration; mixer.update(0); } else put(rig.pose(poseAt(move, playing.time)));
    if (playing.gear) holdGear(playing.gear);
  }
  function render(now) {
    queued = false;
    const dt = Math.min(100, last ? now - last : 16);
    last = now;
    if (turning !== null) {
      const at = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
      const left = Math.atan2(Math.sin(turning - at), Math.cos(turning - at));
      const step = calm.matches || Math.abs(left) < 0.004 ? left : left * (1 - Math.exp(-dt / 130));
      camera.position.sub(controls.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), step).add(controls.target);
      camera.lookAt(controls.target);
      if (step === left) turning = null;
    }
    if (playing && !playing.move.still) advance(dt / 1000);
    const side = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const toward = camera.position.clone().sub(controls.target).setY(0).normalize();
    sun.position.copy(controls.target).addScaledVector(side, -2.2).addScaledVector(toward, 2.4).add(new THREE.Vector3(0, 3, 0));
    sun.target.position.copy(controls.target);
    rim.position.copy(controls.target).addScaledVector(side, 2.5).addScaledVector(toward, -2).add(new THREE.Vector3(0, 1.5, 0));
    renderer.render(scene, camera);
    if (turning !== null || (playing && !playing.move.still)) draw(); else last = 0;
  }
  const turn = (deg) => { turning = THREE.MathUtils.degToRad(deg); draw(); };

  const clipOf = (move) => gltf.animations.find((a) => a.name === move.clip);
  const endOf = (move) => (move.still ? 0 : move.clip ? clipOf(move).duration / 2 : move.there);
  function stop() {
    if (!playing) return;
    mixer.stopAllAction();
    for (const g of things) g.visible = false;
    playing = null;
    put(standing);
    measure(null);
    aimCamera();
  }
  /** Plays a movement from moves.js until stop(), or holds it at `at` seconds. With reduced motion on, it holds the end position. */
  function play(id, held, at = calm.matches ? endOf(MOVES[id]) : null) {
    stop();
    let move = held === 'barbell' && MOVES[id].rack ? withBar(MOVES[id]) : MOVES[id];
    const gearId = move.clip ? null : move.gear ?? held;
    if (gearId?.startsWith('bar')) move = { ...move, keys: move.keys.map((k, i) => ({ ...k, arm: { ...k.arm, palm: rig.barPalm(keyPose(move, i)) } })) };
    playing = { move, time: 0, gear: gearId };
    if (move.clip) { playing.action = mixer.clipAction(clipOf(move)); playing.action.play(); playing.action.paused = true; }
    gear[playing.gear]?.forEach((g) => { g.visible = true; });
    if (move.prop) props[move.prop].visible = true;
    if (at !== null) playing.move = { ...move, still: true };
    const whole = move.clip ? clipOf(move).duration : duration(move);
    measure(...[0, 0.25, 0.5, 0.75].map((s) => s * whole));
    playing.time = at ?? 0;
    advance(0);
    aimCamera();
    turn(move.view);
  }

  // --- picking -------------------------------------------------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector2();
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    point.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(point, camera);
    if (moved) { for (const m of meshes) m.computeBoundingSphere(); moved = false; }
    const h = ray.intersectObjects(meshes, false)[0];
    if (!h) return null;
    const cell = Math.floor(h.uv.x * CELLS);
    const half = split.find((s) => s.x === cell);
    const low = half && h.object.geometry.attributes.position.getY(h.face.a) < half.y;
    return cells.get(low ? half.z : cell) ?? null;
  }
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; turning = null; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const c = hit(e);
    if (!c?.groups.length) return;
    const [g] = c.groups;
    onPick(g, Object.keys(PARTS[g] ?? {}).find((p) => PARTS[g][p].lit.includes(c.ids[0])) ?? null);
  });
  let looked = 0;
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons || playing || e.timeStamp - looked < 60) return;
    looked = e.timeStamp;
    const c = hit(e);
    canvas.style.cursor = c?.groups.length ? 'pointer' : 'grab';
    onHover(c?.muscle ? { name: c.name, group: c.groups[0] ?? null } : null, e);
  });
  canvas.addEventListener('pointerleave', (e) => onHover(null, e));
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key];
    if (!step) return;
    e.preventDefault();
    turning = (turning ?? Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z)) + step;
    draw();
  });
  controls.addEventListener('change', draw);
  measure(null);
  new ResizeObserver(resize).observe(canvas);
  resize();
  show([]);

  return { turn, show, play, stop };
}
