// WebGL preloader (three.js): a modelled vending machine with drinkvalencia.com's real can models, lit by an environment
// map. A can is selected on the keypad, its coil turns one full revolution, the front can tips off the tray and tumbles into
// the pickup bin (small rigid-body step: gravity, bounces off glass / walls, settles on its side). The camera then flies to
// the Valencia logo on the header sign and stops with the logo centred at exactly `logoWidth()` px, where main.tsx cuts to
// the #boot-logo <img> and reveals the app. Scene units are metres; the machine stands on y = 0, door front at z = 0.
// Lazy chunk: only loaded when index.html's pre-paint script picked data-boot="gl" (WebGL2, enough memory / cores, no
// reduced motion). main.tsx falls back to the CSS preloader if this throws or takes too long.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FLAVOURS = ['bootea', 'ginger-ale', 'lime-leezure', 'roar-classic', 'titonic-classic'];
const W = 0.96, H = 1.8, D = 0.86, DOOR = 0.045;                 // cabinet; door slab thickness
const WX0 = -0.44, WX1 = 0.2, WY0 = 0.52, WY1 = 1.56;            // window
const BX0 = -0.38, BX1 = 0.14, BY0 = 0.14, BY1 = 0.4;            // pickup bin opening
const TRAYS = [0.56, 0.81, 1.06, 1.31];                           // tray tops, bottom → top (rows D, C, B, A)
const COLS = [0, 1, 2, 3, 4].map(i => WX0 + 0.064 + i * 0.128);
const Z_FRONT = -0.2, PITCH = 0.112, TURNS = 5, COIL_R = 0.05, BACK_Z = -0.78;   // tray fronts leave a 17 cm drop channel
const CAN_H = 0.165;
const VEND = { r: 2, c: 1 };                                       // "B2"
const LOGO = { w: 0.46, x: 0, y: 1.69, z: 0.0035 };               // logo plane on the sign (texture aspect 960 × 334)
const FLOOR_Y = 0.16, GLASS_Z = -0.03;
const FOV = 30;
// timeline (s)
const T_KEY1 = 0.5, T_KEY2 = 0.78, T_COIL = 0.95, COIL_DUR = 1.05, T_EXIT = 2.6, EXIT_DUR = 1.45;

const ease = { out3: (t: number) => 1 - (1 - t) ** 3, inOut3: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), inOut2: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) };
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 };

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function rrShape<T extends THREE.Path>(x0: number, y0: number, x1: number, y1: number, r: number, path: T): T {
  path.moveTo(x0 + r, y0); path.lineTo(x1 - r, y0); path.quadraticCurveTo(x1, y0, x1, y0 + r); path.lineTo(x1, y1 - r);
  path.quadraticCurveTo(x1, y1, x1 - r, y1); path.lineTo(x0 + r, y1); path.quadraticCurveTo(x0, y1, x0, y1 - r);
  path.lineTo(x0, y0 + r); path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}

class Helix extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(t: number, out = new THREE.Vector3()) { const a = t * TURNS * Math.PI * 2; return out.set(COIL_R * Math.sin(a), -COIL_R * Math.cos(a), -t * TURNS * PITCH); }
}

export type Show = { play: (logoWidth: () => number) => Promise<void>; dispose: () => void };

export async function prepare(host: HTMLElement): Promise<Show> {
  const canvas = document.createElement('canvas');
  canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const size = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(4.5e6 / (w * h)), 3));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 40);
  size();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();

  // ---- assets: can models (in parallel with the logo) ----
  const loader = new GLTFLoader();
  const [logoTex, ...models] = await Promise.all([
    new THREE.TextureLoader().loadAsync('/brand/valencia-nutrition@2x.webp'),
    ...FLAVOURS.map(f => loader.loadAsync(`/preloader/models/${f}.glb`)),
  ]);
  logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = aniso;
  let canR = 0.031;
  const cans: Part[][] = models.map(g => {
    g.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g.scene), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    const k = CAN_H / sz.y; canR = (Math.max(sz.x, sz.z) * k) / 2;
    const norm = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
    const parts: Part[] = [];
    g.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) parts.push({ geometry: m.geometry, material: m.material as THREE.Material, matrix: norm.clone().multiply(m.matrixWorld) }); });
    return parts;
  });

  // ---- materials ----
  const paint = new THREE.MeshPhysicalMaterial({ color: '#1e2523', metalness: 0.45, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.18 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e4e9e7', metalness: 1, roughness: 0.16 });
  const steel = new THREE.MeshStandardMaterial({ color: '#b9c0bd', metalness: 0.85, roughness: 0.32 });
  const wire = new THREE.MeshStandardMaterial({ color: '#dfe4e2', metalness: 1, roughness: 0.22 });
  const wall = new THREE.MeshStandardMaterial({ color: '#eef1ef', roughness: 0.7, emissive: '#ffffff', emissiveIntensity: 0.16 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0c100f', roughness: 0.6 });
  const led = new THREE.MeshBasicMaterial({ color: '#f4fffa', toneMapped: false });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, mat: THREE.Material) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const plane = (w: number, h: number, mat: THREE.Material, x: number, y: number, z: number) => add(new THREE.PlaneGeometry(w, h), mat, x, y, z);

  // ---- cabinet: hollow shell (sides / top / bottom, rounded) + back, door with window and bin openings ----
  const ring = rrShape(-W / 2, 0, W / 2, H, 0.03, new THREE.Shape());
  ring.holes.push(rrShape(-W / 2 + 0.025, 0.025, W / 2 - 0.025, H - 0.025, 0.012, new THREE.Path()));
  const shell = add(new THREE.ExtrudeGeometry(ring, { depth: D - DOOR - 0.004, bevelEnabled: false, curveSegments: 6 }), paint, 0, 0, -D);
  shell.renderOrder = 0;
  box(-W / 2 + 0.02, W / 2 - 0.02, 0.02, H - 0.02, -D, -D + 0.02, paint);
  const door = rrShape(-W / 2, 0, W / 2, H, 0.03, new THREE.Shape());
  door.holes.push(rrShape(WX0, WY0, WX1, WY1, 0.02, new THREE.Path()), rrShape(BX0, BY0, BX1, BY1, 0.012, new THREE.Path()));
  add(new THREE.ExtrudeGeometry(door, { depth: DOOR - 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 3, curveSegments: 8 }), paint, 0, 0, -DOOR + 0.006);
  // chrome trim around the window
  const trim = rrShape(WX0 - 0.016, WY0 - 0.016, WX1 + 0.016, WY1 + 0.016, 0.03, new THREE.Shape());
  trim.holes.push(rrShape(WX0 + 0.002, WY0 + 0.002, WX1 - 0.002, WY1 - 0.002, 0.02, new THREE.Path()));
  add(new THREE.ExtrudeGeometry(trim, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 8 }), chrome, 0, 0, 0.0);
  // kick plate vents
  for (let i = 0; i < 9; i++) box(-0.36 + i * 0.06, -0.32 + i * 0.06, 0.05, 0.1, 0.0005, 0.0025, dark);

  // ---- interior: white lit box, LED strips, trays with label lips, coils, cans ----
  const iw = WX1 - WX0, icx = (WX0 + WX1) / 2;
  plane(iw + 0.02, WY1 - WY0 + 0.04, wall, icx, (WY0 + WY1) / 2, BACK_Z);
  const zc = (BACK_Z - DOOR) / 2, depth = -BACK_Z - DOOR, side = new THREE.PlaneGeometry(depth, WY1 - WY0 + 0.04);
  const sl = add(side, wall, WX0 - 0.002, (WY0 + WY1) / 2, zc); sl.rotation.y = Math.PI / 2;
  const sr = add(side, wall, WX1 + 0.002, (WY0 + WY1) / 2, zc); sr.rotation.y = -Math.PI / 2;
  const ceil = add(new THREE.PlaneGeometry(iw + 0.02, depth), wall, icx, WY1 + 0.01, zc); ceil.rotation.x = Math.PI / 2;
  box(WX0, WX1, WY1 - 0.012, WY1 + 0.004, -0.075, -0.06, led);
  box(WX0 + 0.004, WX0 + 0.012, WY0 + 0.02, WY1 - 0.02, -0.07, -0.06, led);
  box(WX1 - 0.012, WX1 - 0.004, WY0 + 0.02, WY1 - 0.02, -0.07, -0.06, led);
  const lamp = new THREE.PointLight('#f2fff8', 1.6, 0, 2); lamp.position.set(icx, WY1 - 0.08, -0.1); scene.add(lamp);
  const lamp2 = new THREE.PointLight('#f2fff8', 0.9, 0, 2); lamp2.position.set(icx, 0.82, -0.08); scene.add(lamp2);
  const binLamp = new THREE.PointLight('#fff6e8', 0.12, 0, 2); binLamp.position.set((BX0 + BX1) / 2, 0.36, -0.12); scene.add(binLamp);

  TRAYS.forEach((y, r) => {
    box(WX0, WX1, y - 0.008, y, BACK_Z, Z_FRONT, steel);
    const lip = new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(1280, 64, g => {
      g.fillStyle = '#1a201f'; g.fillRect(0, 0, 1280, 64);
      g.font = '800 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < 5; i++) { g.fillStyle = '#e8f3ee'; g.fillText(`${'DCBA'[r]}${i + 1}`, 128 + i * 256, 34); g.fillStyle = '#ffffff22'; g.fillRect(i * 256 + 254, 8, 2, 48); }
    }) });
    box(WX0, WX1, y - 0.03, y + 0.004, Z_FRONT, Z_FRONT + 0.006, lip);
  });

  const coilGeo = new THREE.TubeGeometry(new Helix(), TURNS * 28, 0.0038, 6, false);
  const coils = new THREE.InstancedMesh(coilGeo, wire, TRAYS.length * COLS.length - 1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  let ci = 0;
  TRAYS.forEach((y, r) => COLS.forEach((x, c) => { if (r === VEND.r && c === VEND.c) return; coils.setMatrixAt(ci++, m4.makeTranslation(x, y + COIL_R, Z_FRONT)); }));
  scene.add(coils);
  const vendCoil = add(coilGeo, wire, COLS[VEND.c], TRAYS[VEND.r] + COIL_R, Z_FRONT);

  // cans: every slot but the vend column is instanced (one draw per model part); the vend column are real objects
  const rnd = (() => { let s = 24; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const slots: { f: number; m: THREE.Matrix4 }[] = [];
  const flavourAt = (r: number, c: number) => (c + r) % FLAVOURS.length;
  const canMatrix = (x: number, y: number, z: number, yaw: number) => new THREE.Matrix4().compose(v3.set(x, y + CAN_H / 2 + 0.001, z), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw), one);
  TRAYS.forEach((y, r) => COLS.forEach((x, c) => { if (r === VEND.r && c === VEND.c) return; for (let k = 0; k < TURNS; k++) slots.push({ f: flavourAt(r, c), m: canMatrix(x, y, Z_FRONT - PITCH / 2 - k * PITCH, (rnd() - 0.5) * 0.7) }); }));
  cans.forEach((parts, f) => {
    const mine = slots.filter(s => s.f === f);
    for (const p of parts) {
      const im = new THREE.InstancedMesh(p.geometry, p.material, mine.length);
      mine.forEach((s, i) => im.setMatrixAt(i, m4.multiplyMatrices(s.m, p.matrix)));
      scene.add(im);
    }
  });
  const makeCan = (f: number) => { const g = new THREE.Group(); for (const p of cans[f]) { const m = new THREE.Mesh(p.geometry, p.material); m.matrixAutoUpdate = false; m.matrix.copy(p.matrix); g.add(m); } scene.add(g); return g; };
  const vf = flavourAt(VEND.r, VEND.c);
  const column = Array.from({ length: TURNS }, (_, k) => { const g = makeCan(vf); g.position.set(COLS[VEND.c], TRAYS[VEND.r] + CAN_H / 2 + 0.001, Z_FRONT - PITCH / 2 - k * PITCH); g.rotation.y = (rnd() - 0.5) * 0.7; return g; });

  // ---- glass, with a reflection streak that slides with the camera ----
  const glass = plane(iw, WY1 - WY0, new THREE.MeshPhysicalMaterial({ color: '#e8f6f1', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 2 }), icx, (WY0 + WY1) / 2, -0.024);
  glass.renderOrder = 2;
  const streakTex = canvasTex(512, 256, g => {
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, '#0000'); gr.addColorStop(0.36, '#0000'); gr.addColorStop(0.44, '#fff6'); gr.addColorStop(0.5, '#fff2'); gr.addColorStop(0.56, '#fff5'); gr.addColorStop(0.62, '#0000'); gr.addColorStop(1, '#0000');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  });
  streakTex.wrapS = THREE.RepeatWrapping;
  const streak = plane(iw, WY1 - WY0, new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }), icx, (WY0 + WY1) / 2, -0.022);
  streak.renderOrder = 3;
  // shear the streak diagonally (move the top edge's u)
  { const uv = streak.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) if (uv.getY(i) > 0.5) uv.setX(i, uv.getX(i) + 0.35); uv.needsUpdate = true; }

  // ---- header sign: backlit panel + the logo (unlit, untoned: matches the #boot-logo pixels at the cut) ----
  box(-0.44, 0.44, 1.595, 1.785, 0.0, 0.004, chrome);
  plane(0.866, 0.176, new THREE.MeshBasicMaterial({ color: '#fffdf8', toneMapped: false }), 0, 1.69, 0.0045);
  const logo = plane(LOGO.w, (LOGO.w * 334) / 960, new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false }), LOGO.x, LOGO.y, LOGO.z + 0.0015);
  logo.renderOrder = 4;

  // ---- control column: printed face (keypad, tap-to-pay, UPI QR) + live display + key glow ----
  const CX0 = WX1 + 0.03, CX1 = W / 2 - 0.035, CY0 = 0.58, CY1 = 1.54, PX = 2000;
  const keys = ['A', 'B', 'C', 'D', '1', '2', '3', '4', '5', '6', 'C', 'OK'];
  const keyRect = (i: number) => { const kw = 0.05, kh = 0.038, gx = 0.016, gy = 0.016, x0 = (CX0 + CX1) / 2 - (3 * kw + 2 * gx) / 2; return { x: x0 + (i % 3) * (kw + gx), y: 1.3 - Math.floor(i / 3) * (kh + gy), w: kw, h: kh }; };
  const faceTex = canvasTex(Math.round((CX1 - CX0) * PX), Math.round((CY1 - CY0) * PX), g => {
    const X = (x: number) => (x - CX0) * PX, Y = (y: number) => (CY1 - y) * PX;
    g.fillStyle = '#161b1a'; rr(g, 0, 0, g.canvas.width, g.canvas.height, 24); g.fill();
    g.fillStyle = '#0a0d0c'; rr(g, X(CX0 + 0.012), Y(1.515), (CX1 - CX0 - 0.024) * PX, 0.15 * PX, 18); g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    keys.forEach((k, i) => { const r = keyRect(i); const gr = g.createLinearGradient(0, Y(r.y), 0, Y(r.y - r.h)); gr.addColorStop(0, '#4a5552'); gr.addColorStop(1, '#2b3331'); g.fillStyle = gr; rr(g, X(r.x), Y(r.y), r.w * PX, r.h * PX, 14); g.fill(); g.fillStyle = '#e6ecea'; g.font = `800 ${k.length > 1 ? 30 : 40}px system-ui, sans-serif`; g.fillText(k, X(r.x + r.w / 2), Y(r.y - r.h / 2) + 2); });
    // tap to pay
    g.strokeStyle = '#3c4744'; g.lineWidth = 4; rr(g, X(CX0 + 0.03), Y(1.02), (CX1 - CX0 - 0.06) * PX, 0.13 * PX, 18); g.stroke();
    g.strokeStyle = '#c9ec5e'; g.lineWidth = 9; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(X((CX0 + CX1) / 2) - 40, Y(0.955), 34 + i * 26, -0.7, 0.7); g.stroke(); }
    g.fillStyle = '#9fb3ad'; g.font = '800 30px system-ui, sans-serif'; g.fillText('TAP · CARD', X((CX0 + CX1) / 2), Y(0.905));
    // UPI QR
    const qx = X((CX0 + CX1) / 2) - 0.07 * PX, qy = Y(0.86), qs = 0.14 * PX, n = 21, cell = qs / n;
    g.fillStyle = '#ffffff'; rr(g, qx - 16, qy - 16, qs + 32, qs + 32, 14); g.fill(); g.fillStyle = '#111';
    for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
      const fin = (a: number, b: number) => xx >= a && xx < a + 7 && yy >= b && yy < b + 7;
      const f = fin(0, 0) || fin(14, 0) || fin(0, 14);
      const on = f ? (() => { const lx = xx % 14, ly = yy % 14; return lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4); })() : rnd() < 0.47;
      if (on) g.fillRect(qx + xx * cell, qy + yy * cell, cell + 0.5, cell + 0.5);
    }
    g.fillStyle = '#9fb3ad'; g.fillText('SCAN · UPI', X((CX0 + CX1) / 2), Y(0.6));
  });
  faceTex.anisotropy = aniso;
  plane(CX1 - CX0, CY1 - CY0, new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.55, metalness: 0.1 }), (CX0 + CX1) / 2, (CY0 + CY1) / 2, 0.0015);
  const dispCanvas = document.createElement('canvas'); dispCanvas.width = 384; dispCanvas.height = 160;
  const dispTex = new THREE.CanvasTexture(dispCanvas); dispTex.colorSpace = THREE.SRGBColorSpace;
  let dispText = '';
  const display = (s: string) => {
    if (s === dispText) return; dispText = s;
    const g = dispCanvas.getContext('2d')!;
    g.fillStyle = '#04140e'; g.fillRect(0, 0, 384, 160);
    g.fillStyle = '#7dffb4'; g.font = '800 64px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#7dffb4'; g.shadowBlur = 16; g.fillText(s, 192, 84); dispTex.needsUpdate = true;
  };
  display('SELECT');
  plane(CX1 - CX0 - 0.04, 0.11, new THREE.MeshBasicMaterial({ map: dispTex, toneMapped: false }), (CX0 + CX1) / 2, 1.44, 0.003);
  const glowMat = new THREE.MeshBasicMaterial({ color: '#c9ec5e', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = plane(0.05, 0.038, glowMat, 0, 0, 0.0025);
  // coin return + card slot (a little relief)
  box(CX0 + 0.02, CX0 + 0.06, 1.08, 1.1, 0.0, 0.012, chrome);

  // ---- pickup bin: dark box behind a smoked flap ----
  box(BX0, BX1, FLOOR_Y - 0.01, FLOOR_Y, -0.32, -DOOR, dark);
  plane(BX1 - BX0, 0.5, dark, (BX0 + BX1) / 2, 0.38, -0.32);
  const flapTex = canvasTex(512, 256, g => { g.fillStyle = '#ffffffff'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#9aa5a2'; g.font = '800 40px system-ui, sans-serif'; g.textAlign = 'center'; (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '10px'; g.fillText('PUSH', 256, 214); });
  const flap = plane(BX1 - BX0, BY1 - BY0, new THREE.MeshPhysicalMaterial({ color: '#56625f', map: flapTex, transparent: true, opacity: 0.5, roughness: 0.12, metalness: 0, depthWrite: false, envMapIntensity: 1.6 }), (BX0 + BX1) / 2, (BY0 + BY1) / 2, -0.02);
  const binTrim = rrShape(BX0 - 0.012, BY0 - 0.012, BX1 + 0.012, BY1 + 0.012, 0.02, new THREE.Shape());
  binTrim.holes.push(rrShape(BX0 + 0.002, BY0 + 0.002, BX1 - 0.002, BY1 - 0.002, 0.012, new THREE.Path()));
  add(new THREE.ExtrudeGeometry(binTrim, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2, curveSegments: 8 }), chrome);
  flap.renderOrder = 2;

  // ---- side branding (visible in the three-quarter view) ----
  const sideTex = canvasTex(512, 1024, g => {
    const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#1d4b40'); gr.addColorStop(1, '#2f7a63');
    g.fillStyle = '#1e2523'; g.fillRect(0, 0, 512, 1024); g.fillStyle = gr; g.fillRect(0, 36, 512, 96);
    g.save(); g.translate(256, 600); g.rotate(-Math.PI / 2); g.fillStyle = '#c9ec5e'; g.globalAlpha = 0.85; g.font = '800 92px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '28px'; g.fillText('VALENCIA', 0, 0); g.restore();
  });
  const sidePanel = add(new THREE.PlaneGeometry(D - DOOR - 0.06, H - 0.08), new THREE.MeshPhysicalMaterial({ map: sideTex, metalness: 0.4, roughness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.18 }), W / 2 + 0.0015, H / 2, -(D + DOOR) / 2);
  sidePanel.rotation.y = Math.PI / 2;

  // ---- light + ground contact shadow ----
  const key = new THREE.DirectionalLight('#ffffff', 1.4); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#dff5ec', 0.9); rim.position.set(-4, 3, -3); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a3f3d', 0.35));
  const shadowTex = canvasTex(256, 256, g => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#000000aa'); gr.addColorStop(0.45, '#00000055'); gr.addColorStop(1, '#00000000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const shadow = add(new THREE.PlaneGeometry(2.0, 1.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), 0, 0.001, -D / 2);
  shadow.rotation.x = -Math.PI / 2;

  // ---- camera framing ----
  const centre = new THREE.Vector3(0, 0.9, -D / 2);
  const fitR = () => { const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2)); return Math.max(0.9 / 0.66 / t, 0.68 / (t * camera.aspect * 0.78)); };
  const pose = (yaw: number, pitch: number, R: number, out: THREE.Vector3) => out.set(centre.x + R * Math.sin(yaw) * Math.cos(pitch), centre.y + R * Math.sin(pitch), centre.z + R * Math.cos(yaw) * Math.cos(pitch));

  // ---- rigid can (vended) ----
  // phase 1 (tip): the can pivots forward on the tray's front edge under gravity; phase 2 (free): rigid body
  const body = { on: false, free: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), t: 0, t0: 0, q0: new THREE.Quaternion(), off: new THREE.Vector3() };
  const PIVOT = new THREE.Vector3(0, 0, Z_FRONT), TIP_ACC = 18, TIP_MAX = 0.6, X = new THREE.Vector3(1, 0, 0);
  const ax = new THREE.Vector3(), tq = new THREE.Quaternion(), flat = new THREE.Quaternion();
  const ext = (a: THREE.Vector3, k: 'x' | 'y' | 'z') => { const d = Math.abs(a[k]); return (d * CAN_H) / 2 + canR * Math.sqrt(Math.max(0, 1 - d * d)); };
  const step = (dt: number) => {
    const { p, v, q: bq, w } = body;
    v.y -= 9.81 * dt; p.addScaledVector(v, dt);
    const wl = w.length(); if (wl > 1e-5) { tq.setFromAxisAngle(ax.copy(w).divideScalar(wl), wl * dt); bq.premultiply(tq).normalize(); }
    ax.set(0, 1, 0).applyQuaternion(bq);
    const inBin = p.y < WY0 - 0.02;
    const back = inBin ? -0.3 : p.y < TRAYS[VEND.r] - 0.06 ? Z_FRONT + 0.006 : -1, x0 = inBin ? BX0 + 0.01 : WX0 + 0.01, x1 = inBin ? BX1 - 0.01 : WX1 - 0.01;
    const ez = ext(ax, 'z'), ex = ext(ax, 'x'), ey = ext(ax, 'y');
    if (p.z + ez > GLASS_Z) { p.z = GLASS_Z - ez; if (v.z > 0) { v.z *= -0.3; w.x *= -0.45; } }
    if (p.z - ez < back) { p.z = back + ez; if (v.z < 0) { v.z *= -0.3; w.x *= -0.45; } }
    if (p.x - ex < x0) { p.x = x0 + ex; if (v.x < 0) v.x *= -0.3; }
    if (p.x + ex > x1) { p.x = x1 - ex; if (v.x > 0) v.x *= -0.3; }
    if (p.y - ey < FLOOR_Y) {
      p.y = FLOOR_Y + ey;
      if (v.y < 0) { v.y = v.y < -0.4 ? -v.y * 0.3 : 0; v.x *= 0.6; v.z *= 0.5; w.multiplyScalar(0.55); }
      // settle onto its side: turn the axis toward the horizontal, bleed off spin and slide
      const h = v3.set(ax.x, 0, ax.z); if (h.lengthSq() < 1e-4) h.set(1, 0, 0); h.normalize();
      flat.setFromUnitVectors(ax, h).multiply(bq); bq.slerp(flat, 1 - Math.exp(-30 * dt));
      w.multiplyScalar(Math.exp(-12 * dt)); v.x *= Math.exp(-5 * dt); v.z *= Math.exp(-5 * dt);
    }
  };

  // ---- timeline ----
  const freeze = Number(new URLSearchParams(location.search).get('boot-t')) || 0;   // QA: hold the show at this time (s)
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), exitFrom = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const p1 = new THREE.Vector3(), t1 = new THREE.Vector3(), ctrl = new THREE.Vector3();
  let logoW = () => 300, exiting = false;
  const vendCan = column[0];
  const update = (t: number) => {
    // camera: dolly-in with a slow orbit, then the fly-in to the logo
    const R = fitR(), e = ease.out3(clamp01(t / 2.2));
    const yaw = THREE.MathUtils.lerp(0.98, 0.52, e) - 0.03 * Math.max(0, t - 2.2), pitch = THREE.MathUtils.lerp(0.2, 0.08, e);
    pose(yaw, pitch, R * THREE.MathUtils.lerp(1.5, 1, e), camPos); camTgt.copy(centre).setY(centre.y - 0.04);
    if (t >= T_EXIT) {
      if (!exiting) { exiting = true; exitFrom.p.copy(camPos); exitFrom.t.copy(camTgt); }
      const k = clamp01((t - T_EXIT) / EXIT_DUR), e2 = ease.inOut3(k), eT = ease.inOut2(clamp01(k * 1.25));
      const d = (LOGO.w * (canvas.clientHeight || innerHeight)) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * logoW());
      t1.set(LOGO.x, LOGO.y, LOGO.z); p1.set(LOGO.x, LOGO.y, LOGO.z + d);
      ctrl.set(exitFrom.p.x * 0.25, (exitFrom.p.y + p1.y) / 2, Math.max(exitFrom.p.z * 0.85, p1.z + 0.6));
      const u = 1 - e2; camPos.set(0, 0, 0).addScaledVector(exitFrom.p, u * u).addScaledVector(ctrl, 2 * u * e2).addScaledVector(p1, e2 * e2);
      camTgt.lerpVectors(exitFrom.t, t1, eT);
    }
    camera.position.copy(camPos); camera.lookAt(camTgt);
    (streakTex.offset as THREE.Vector2).x = -camera.position.x * 0.12 + 0.1;

    // keypad + display
    const kp = (at: number) => clamp01(1 - Math.abs(t - at - 0.09) / 0.12);
    const k1 = kp(T_KEY1), k2 = kp(T_KEY2), kr = keyRect(k2 > k1 ? 5 : 1);
    glow.position.set(kr.x + kr.w / 2, kr.y - kr.h / 2, 0.0025); glowMat.opacity = Math.max(k1, k2) * 0.9;
    display(t < T_KEY1 ? 'SELECT' : t < T_KEY2 ? 'B_' : t < T_COIL ? 'B2' : t < T_COIL + COIL_DUR + 0.35 ? 'VENDING' : 'ENJOY!');

    // coil turn: the column's cans advance one pitch; the front can leaves the tray and becomes a rigid body
    const cp = ease.inOut2(clamp01((t - T_COIL) / COIL_DUR));
    vendCoil.rotation.z = -cp * Math.PI * 2;
    column.forEach((g, k) => { if (k === 0 && body.on) return; g.position.z = Z_FRONT - PITCH / 2 - k * PITCH + cp * PITCH; });
    if (!body.on && vendCan.position.z > Z_FRONT + 0.004) {
      body.on = true; body.t = body.t0 = t;
      PIVOT.set(vendCan.position.x, TRAYS[VEND.r], Z_FRONT);
      body.off.subVectors(vendCan.position, PIVOT); body.q0.copy(vendCan.quaternion);
    }
    if (body.on && !body.free) {
      const tau = t - body.t0, th = 0.5 * TIP_ACC * tau * tau;
      tq.setFromAxisAngle(X, Math.min(th, TIP_MAX));
      body.p.copy(body.off).applyQuaternion(tq).add(PIVOT); body.q.copy(body.q0).premultiply(tq);
      if (th >= TIP_MAX) {   // release: hand over the pivot's velocity, plus the knock that sets the tumble
        const om = TIP_ACC * Math.sqrt((2 * TIP_MAX) / TIP_ACC), r = v3.subVectors(body.p, PIVOT);
        body.w.set(om, 0, 0); body.v.crossVectors(body.w, r); body.w.set(om * 0.8, 1.6, -5.2);
        body.free = true; body.t = body.t0 + Math.sqrt((2 * TIP_MAX) / TIP_ACC);
      }
    }
    if (body.free) {
      if (t - body.t > 0.5 && freeze === 0) body.t = t - 0.5;   // tab was hidden: don't replay seconds of physics
      while (body.t < t) { step(1 / 240); body.t += 1 / 240; }
    }
    if (body.on) { vendCan.position.copy(body.p); vendCan.quaternion.copy(body.q); }
  };

  // compile every shader and upload every texture before the first visible frame (no hitch when it appears)
  update(0);
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  addEventListener('resize', size);

  let raf = 0, alive = true;
  const dispose = () => {
    if (!alive) return; alive = false; cancelAnimationFrame(raf); removeEventListener('resize', size);
    scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { Object.values(mt).forEach(v => (v as THREE.Texture)?.isTexture && (v as THREE.Texture).dispose()); mt.dispose(); }); } });
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  };
  const play = (lw: () => number) => new Promise<void>(resolve => {
    logoW = lw;
    const t0 = performance.now();
    canvas.classList.add('is-on');
    for (let s = 0; s < freeze; s += 1 / 60) update(s);   // QA hold: replay the timeline up to the held moment
    let done = false;
    const tick = () => {
      if (!alive) return;
      const t = freeze || (performance.now() - t0) / 1000;
      update(t); renderer.render(scene, camera);
      if (!done && t >= T_EXIT + EXIT_DUR) { done = true; resolve(); return; }   // final frame (logo framed) stays on the canvas
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  return { play, dispose };
}
