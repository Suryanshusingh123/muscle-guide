import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GROUPS, groupOf } from './data.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');

// The body is plaster; `live` (0 to 1) brings back a muscle's own colour.
function makeMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  const live = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.live = live;
    s.fragmentShader = `uniform float live;\n${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      float shade = dot(diffuseColor.rgb, vec3(0.4, 0.4, 0.2));
      vec3 plaster = vec3(0.30, 0.315, 0.33) * (0.18 + 1.1 * sqrt(shade));
      diffuseColor.rgb = mix(plaster, diffuseColor.rgb * vec3(1.55, 0.95, 0.85), live);`);
  };
  return { m, live, goal: 0 };
}

export async function createBody(canvas, { onPick, onHover }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 30);
  const key = new THREE.DirectionalLight(0xfff4e8, 2.6);
  key.position.set(-2, 2.5, 2);
  const rim = new THREE.DirectionalLight(0xcfe0ff, 1.4);
  rim.position.set(2.5, 1, -1);
  camera.add(key, rim); // light follows the viewer, so the back is lit as well as the front
  scene.add(camera);

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: figure } = await loader.loadAsync('assets/body.glb');
  const mats = Object.fromEntries([...Object.keys(GROUPS), 'rest'].map((g) => [g, makeMaterial()]));
  const meshes = [];
  figure.traverse((o) => {
    if (!o.isMesh) return;
    const { layer, name } = o.userData;
    o.userData.group = layer === 'skeleton' ? null : groupOf(name);
    o.material = mats[o.userData.group ?? 'rest'].m;
    meshes.push(o);
  });
  scene.add(figure);
  const box = new THREE.Box3().setFromObject(figure);
  const size = box.getSize(new THREE.Vector3());

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = !calm.matches;
  controls.minPolarAngle = Math.PI * 0.25;
  controls.maxPolarAngle = Math.PI * 0.68;
  box.getCenter(controls.target);

  let queued = false;
  let turnTo = null;
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  controls.addEventListener('change', draw);
  controls.addEventListener('start', () => { turnTo = null; });

  function setAngle(a) {
    const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    s.theta = a;
    camera.position.setFromSpherical(s).add(controls.target);
  }
  let last = 0;
  function frame(now) {
    queued = false;
    // time-based, so slow devices finish a turn as fast as quick ones
    const ease = 1 - Math.exp(-Math.min(now - last, 100) / 130);
    last = now;
    let busy = false;
    for (const x of Object.values(mats)) {
      const d = x.goal - x.live.value;
      if (!d) continue;
      x.live.value = calm.matches || Math.abs(d) < 0.01 ? x.goal : x.live.value + d * ease;
      busy = true;
    }
    if (turnTo !== null) {
      const at = controls.getAzimuthalAngle();
      const d = Math.atan2(Math.sin(turnTo - at), Math.cos(turnTo - at));
      if (calm.matches || Math.abs(d) < 0.004) { setAngle(turnTo); turnTo = null; } else setAngle(at + d * ease);
      busy = true;
    }
    controls.update();
    renderer.render(scene, camera);
    if (busy) draw();
  }

  let fitted = 0;
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fit = Math.max(size.y / 2 / half, size.x / 2 / half / camera.aspect) * 1.14;
    const dir = fitted ? camera.position.clone().sub(controls.target).multiplyScalar(fit / fitted) : new THREE.Vector3(-0.35, 0.05, 1).setLength(fit);
    camera.position.copy(controls.target).add(dir);
    controls.minDistance = fit * 0.3;
    controls.maxDistance = fit * 1.15;
    fitted = fit;
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const ray = new THREE.Raycaster();
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const o = ray.intersectObjects(meshes, false)[0]?.object;
    return o && { name: o.userData.name, group: o.userData.group };
  }
  let down = null;
  let hoverEvent = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; onHover(null); });
  canvas.addEventListener('pointerup', (e) => {
    const still = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6;
    down = null;
    const h = still && hit(e);
    if (h?.group) onPick(h.group);
  });
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    if (!hoverEvent) requestAnimationFrame(() => {
      const ev = hoverEvent;
      hoverEvent = null;
      if (!ev) return;
      const h = hit(ev);
      canvas.style.cursor = h?.group ? 'pointer' : 'grab';
      onHover(h, ev);
    });
    hoverEvent = e;
  });
  canvas.addEventListener('pointerleave', () => { hoverEvent = null; onHover(null); });
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -0.35, ArrowRight: 0.35 }[e.key];
    if (!step) return;
    e.preventDefault();
    turnTo = (turnTo ?? controls.getAzimuthalAngle()) + step;
    draw();
  });

  return {
    turn(deg) { turnTo = THREE.MathUtils.degToRad(deg); draw(); },
    /** Colour the main muscles fully and the helpers partly. */
    show(main, helpers = []) {
      for (const [g, x] of Object.entries(mats)) x.goal = main.includes(g) ? 1 : helpers.includes(g) ? 0.4 : 0;
      draw();
    },
  };
}
