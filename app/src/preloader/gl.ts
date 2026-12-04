// WebGL preloader (three.js): the Valencia Nutrition vending machine model (public/preloader/models/vending-machine.glb,
// supplied 4 Dec 2026; compressed copy) lit by an environment map, in three short beats captioned in #boot .s:
//   1 online  — the machine powers up (cabinet LEDs and products light, the touchscreen boots)
//   2 select  — Roar is picked on the touchscreen; the screen shows a UPI QR and a phone scans it
//   3 vend    — the screen confirms the payment; the coil pushes the front Roar off shelf 5 and it drops behind the glass,
//               then the camera flies to the Valencia logo on the crown
// The camera stops with the logo centred at exactly `logoWidth()` px, where main.tsx cuts to the #boot-logo <img> and
// reveals the app. A click, tap or key press skips to the fly-in. Scene units are metres; the machine stands on y = 0 and
// faces +z (front ≈ z 0.45). The camera moves on one time-parametrised spline (no speed jumps between beats). About 7 s.
// Lazy chunk: only loaded when index.html's pre-paint script picked data-boot="gl" (WebGL2, enough memory / cores, no
// reduced motion). main.tsx falls back to the CSS preloader if this throws or takes too long.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const MODEL = '/preloader/models/vending-machine.glb';
const PRODUCT = 'Roar', PRICE = '₹40', VEND = 'Roar_shelf_5_slot_3_depth_';
const DEPTH_PITCH = 0.16, SHELF_EDGE_Z = 0.38, GLASS_Z = 0.405, CARD_H = 0.196, FLOOR_Y = 0.36;   // shelf 5 front edge, glass, item, bin
const LOGO = { w: 0.7, x: -0.009, y: 2.17, z: 0.4495 };                  // our logo on the crown sign (texture aspect 960 × 334)
const FOV = 30;
// timeline (s); any click / key skips to the fly-in
const T_ON = 0.3, T_SELECT = 1.3, T_QR = 1.8, T_PHONE = 1.9, T_PAID = 2.9, T_PHONE_OUT = 3.4, T_PUSH = 3.3, PUSH_DUR = 0.9, T_EXIT = 5.0, EXIT_DUR = 1.9;

const ease = { out3: (t: number) => 1 - (1 - t) ** 3, inOut3: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), inOut2: (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) };
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function qr(g: CanvasRenderingContext2D, x: number, y: number, size: number) {   // a QR-looking pattern (illustrative, encodes nothing)
  let s = 24; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = 25, cell = size / n;
  g.fillStyle = '#ffffff'; rr(g, x - 18, y - 18, size + 36, size + 36, 16); g.fill(); g.fillStyle = '#101614';
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) {
    const fin = (a: number, b: number) => xx >= a && xx < a + 7 && yy >= b && yy < b + 7;
    const f = fin(0, 0) || fin(18, 0) || fin(0, 18);
    const on = f ? (() => { const lx = xx % 18, ly = yy % 18; return lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4); })() : rnd() < 0.47;
    if (on) g.fillRect(x + xx * cell, y + yy * cell, cell + 0.5, cell + 0.5);
  }
}

export type Show = { play: (logoWidth: () => number) => Promise<void>; dispose: () => void };

export async function prepare(host: HTMLElement): Promise<Show> {
  const canvas = document.createElement('canvas');
  canvas.className = 'gl'; canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);
  const size = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(4.5e6 / (w * h)), 3));
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  size();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();

  // ---- assets: the machine model + our logo ----
  const [logoTex, gltf] = await Promise.all([
    new THREE.TextureLoader().loadAsync('/brand/valencia-nutrition@2x.webp'),
    new GLTFLoader().loadAsync(MODEL),
  ]);
  logoTex.colorSpace = THREE.SRGBColorSpace; logoTex.anisotropy = aniso;
  const machine = gltf.scene; scene.add(machine);
  const find = (prefix: string) => { let o: THREE.Object3D | undefined; machine.traverse(x => { if (!o && x.name.startsWith(prefix)) o = x; }); if (!o) throw new Error(`model part ${prefix} missing`); return o; };
  const meshOf = <M extends THREE.Material = THREE.MeshStandardMaterial>(o: THREE.Object3D) => o as THREE.Mesh<THREE.BufferGeometry, M>;

  // coils were simplified without normals (see REQUIREMENT_GAPS §E 25): rebuild smooth ones
  meshOf(find('vending_machine_coils')).geometry.computeVertexNormals();
  const glass = meshOf(find('vending_machine_glass'));
  glass.material.depthWrite = false; glass.renderOrder = 2;
  machine.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { const t = (mt as THREE.MeshStandardMaterial).map; if (t) t.anisotropy = aniso; }); });

  // products: unlit cards (dimmed until the machine powers on)
  const productMats = new Set<THREE.MeshBasicMaterial>();
  machine.traverse(o => { if (/_shelf_\d_slot_\d_depth_\d$/.test(o.name)) o.traverse(c => { const m = c as THREE.Mesh; if (m.isMesh && (m.material as THREE.MeshBasicMaterial).isMeshBasicMaterial) productMats.add(m.material as THREE.MeshBasicMaterial); }); });
  const DIM = new THREE.Color(0.32, 0.33, 0.33), WHITE = new THREE.Color(1, 1, 1);
  const leds: THREE.MeshStandardMaterial[] = [];
  machine.traverse(o => { if (o.name.startsWith('Cabinet_LED')) { const m = meshOf(o).material; if (!leds.includes(m)) leds.push(m); } });

  // the vend column: depth 0 is vended, 1 and 2 move up one pitch as the coil turns
  const column = [0, 1, 2].map(k => find(VEND + k)), columnZ = column.map(o => o.position.z), vendItem = column[0];

  // ---- crown sign: plain white panel + our logo (unlit, untoned: matches the #boot-logo pixels at the cut) ----
  const sign = meshOf<THREE.MeshBasicMaterial>(find('Valencia_Nutrition_brand_sign'));
  sign.material = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(LOGO.w, (LOGO.w * 334) / 960), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false }));
  logo.position.set(LOGO.x, LOGO.y, LOGO.z); logo.renderOrder = 4; scene.add(logo);

  // ---- touchscreen: the model's menu, redrawn into a canvas so the screen can follow the story ----
  const screen = meshOf<THREE.MeshBasicMaterial>(find('Product_selection_touchscreen'));
  const menuImg = screen.material.map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  const SW = 600, SH = 1440;
  const scrCanvas = document.createElement('canvas'); scrCanvas.width = SW; scrCanvas.height = SH;
  const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = aniso;
  screen.material = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false });
  type Scr = 'off' | 'menu' | 'select' | 'qr' | 'paid';
  let scrState: Scr | '' = '';
  const ROAR_TILE = { x: 28, y: 900, w: 258, h: 304 };   // menu layout (upright): Roar is the bottom-left tile
  const drawScreen = (s: Scr) => {
    if (s === scrState) return; scrState = s;
    const g = scrCanvas.getContext('2d')!;
    g.save(); g.fillStyle = '#050807'; g.fillRect(0, 0, SW, SH);
    if (s !== 'off' && menuImg) { g.translate(0, SH); g.scale(1, -1); g.drawImage(menuImg, 0, 0, SW, SH); }   // stored upside down (glTF UVs)
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const card = (title: string, sub: string) => {
      g.fillStyle = '#f5f7f2ee'; g.fillRect(0, 0, SW, SH);
      g.fillStyle = '#183a2c'; g.fillRect(0, 0, SW, 170);
      g.fillStyle = '#ffffff'; g.font = '800 46px system-ui, sans-serif'; g.fillText(title, SW / 2, 88);
      g.fillStyle = '#5b6862'; g.font = '600 32px system-ui, sans-serif'; g.fillText(sub, SW / 2, 240);
    };
    if (s === 'select') {
      g.strokeStyle = '#c9ec5e'; g.lineWidth = 12; rr(g, ROAR_TILE.x - 6, ROAR_TILE.y - 6, ROAR_TILE.w + 12, ROAR_TILE.h + 12, 18); g.stroke();
      g.fillStyle = '#183a2c'; g.fillRect(28, 1260, 544, 130);
      g.fillStyle = '#ffffff'; g.font = '800 40px system-ui, sans-serif'; g.fillText(`${PRODUCT} · ${PRICE}  ›  PAY`, SW / 2, 1326);
    } else if (s === 'qr') {
      card('SCAN TO PAY', `${PRODUCT} · VM-0001`);
      g.fillStyle = '#101614'; g.font = '800 120px system-ui, sans-serif'; g.fillText(PRICE, SW / 2, 400);
      qr(g, 110, 560, 380);
      g.fillStyle = '#5b6862'; g.font = '700 34px system-ui, sans-serif'; g.fillText('Any UPI app', SW / 2, 1060);
    } else if (s === 'paid') {
      card('PAYMENT RECEIVED', `${PRICE} via UPI`);
      g.fillStyle = '#2f7a63'; g.beginPath(); g.arc(SW / 2, 560, 130, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(240, 565); g.lineTo(285, 610); g.lineTo(370, 515); g.stroke();
      g.fillStyle = '#101614'; g.font = '800 48px system-ui, sans-serif'; g.fillText(`Dispensing ${PRODUCT}…`, SW / 2, 800);
    }
    scrTex.needsUpdate = true;
  };
  drawScreen('off');

  // ---- phone (UPI payment at the screen) ----
  const phoneCanvas = document.createElement('canvas'); phoneCanvas.width = 360; phoneCanvas.height = 740;
  const phoneTex = new THREE.CanvasTexture(phoneCanvas); phoneTex.colorSpace = THREE.SRGBColorSpace; phoneTex.anisotropy = aniso;
  const phoneScreen = (paid: boolean) => {
    const g = phoneCanvas.getContext('2d')!;
    g.fillStyle = '#f6f7f3'; g.fillRect(0, 0, 360, 740); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#15201c'; g.font = '700 26px system-ui, sans-serif'; g.fillText('Paying VM-0001', 180, 150);
    g.fillStyle = '#66726c'; g.font = '500 20px system-ui, sans-serif'; g.fillText(`Valencia · ${PRODUCT}`, 180, 186);
    g.fillStyle = '#15201c'; g.font = '800 72px system-ui, sans-serif'; g.fillText(PRICE, 180, 300);
    if (paid) {
      g.fillStyle = '#2f7a63'; g.beginPath(); g.arc(180, 470, 64, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(150, 472); g.lineTo(172, 494); g.lineTo(212, 448); g.stroke();
      g.fillStyle = '#2f7a63'; g.font = '800 30px system-ui, sans-serif'; g.fillText('Paid via UPI', 180, 584);
    } else {
      g.strokeStyle = '#1d4b40'; g.lineWidth = 6; g.setLineDash([22, 14]); rr(g, 90, 400, 180, 180, 18); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#66726c'; g.font = '600 22px system-ui, sans-serif'; g.fillText('Scanning QR…', 180, 620);
    }
    phoneTex.needsUpdate = true;
  };
  phoneScreen(false);
  const phone = new THREE.Group();
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(0.078, 0.16, 0.009, 4, 0.009), new THREE.MeshPhysicalMaterial({ color: '#1a1d1c', metalness: 0.6, roughness: 0.3, clearcoat: 1 })));
  const phoneFace = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.144), new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false })); phoneFace.position.z = 0.0047; phone.add(phoneFace);
  phone.visible = false; scene.add(phone);
  const SCREEN = screen.getWorldPosition(new THREE.Vector3());
  const QR_AT = SCREEN.clone().add(new THREE.Vector3(0, -0.02, 0.13)), PHONE_FROM = new THREE.Vector3(1.0, 0.9, 0.95);

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
  const crownTop = new THREE.Box3().setFromObject(find('Valencia_illuminated_crown')).max.y;

  // ---- lights: key, rim, sky, the cabinet's own lamp; ground contact shadow ----
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#dff5ec', 0.9); rim.position.set(-4, 3, -3); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#3a3f3d', 0.35));
  const lamp = new THREE.PointLight('#f2fff8', 0, 0, 2); lamp.position.set(-0.05, 1.5, 0.3); scene.add(lamp);
  const shadowTex = canvasTex(256, 256, g => { const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#000000aa'); gr.addColorStop(0.45, '#00000055'); gr.addColorStop(1, '#00000000'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const shadow = add(new THREE.PlaneGeometry(2.3, 1.7), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), 0, 0.001, 0);
  shadow.rotation.x = -Math.PI / 2;

  // ---- camera: one spline through the beats, parametrised by time (Hermite with time-scaled tangents) ----
  const top = crownTop, centre = new THREE.Vector3(0, top / 2, 0);
  const fitR = () => { const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2)); return Math.max(top / 2 / 0.64 / t, 0.62 / (t * camera.aspect * 0.8)); };
  const pose = (c: THREE.Vector3, yaw: number, pitch: number, R: number, out: THREE.Vector3) => out.set(c.x + R * Math.sin(yaw) * Math.cos(pitch), c.y + R * Math.sin(pitch), c.z + R * Math.cos(yaw) * Math.cos(pitch));
  const SHELF = new THREE.Vector3(-0.05, 0.86, 0.42), DROP = new THREE.Vector3(-0.05, 0.74, 0.42), TOP_VIEW = new THREE.Vector3(0, 1.75, 0.3);
  // [t, yaw, pitch, distance (× fit), look-at x, y, z]: overview → the touchscreen → the shelf and the drop → up toward the sign
  const KEYS: number[][] = [
    [0, 0.9, 0.16, 1.3, ...centre.toArray()], [1.2, 0.5, 0.08, 0.9, ...centre.toArray()],
    [2.2, 0.3, 0.04, 0.21, ...SCREEN.toArray()], [3.0, 0.26, 0.03, 0.2, ...SCREEN.toArray()],
    [3.7, 0.14, 0.02, 0.21, ...SHELF.toArray()], [4.4, 0.12, 0.0, 0.24, ...DROP.toArray()],
    [T_EXIT, 0.22, 0.06, 0.4, ...TOP_VIEW.toArray()],
  ];
  // monotone tangents: a value held between two keys stays held (no overshoot), turns ease through the key
  const tan = KEYS.map((k, i) => k.map((_, c) => {
    if (i === 0 || i === KEYS.length - 1 || c === 0) return 0;
    const d0 = (k[c] - KEYS[i - 1][c]) / (k[0] - KEYS[i - 1][0]), d1 = (KEYS[i + 1][c] - k[c]) / (KEYS[i + 1][0] - k[0]);
    return d0 * d1 <= 0 ? 0 : (2 * d0 * d1) / (d0 + d1);
  }));
  const cam = new Array<number>(7);
  const camAt = (t: number, R: number, outPos: THREE.Vector3, outTgt: THREE.Vector3) => {
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], h = b[0] - a[0], u = clamp01((t - a[0]) / h);
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u, h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    for (let c = 1; c < 7; c++) cam[c] = h00 * a[c] + h10 * h * tan[i][c] + h01 * b[c] + h11 * h * tan[i + 1][c];
    outTgt.set(cam[4], cam[5], cam[6]);
    pose(outTgt, cam[1], cam[2], R * cam[3], outPos);
  };

  // ---- timeline ----
  const freeze = Number(new URLSearchParams(location.search).get('boot-t')) || 0;   // QA: hold the show at this time (s)
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), exitFrom = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  // ---- the vend: coil push, tip off the shelf edge, drop behind the glass (the lower front panel hides the landing) ----
  const fall = { on: false, t0: 0, z0: 0 }, G = 9.81 * 0.6;
  const vendHome = vendItem.position.clone(), vendQ = vendItem.quaternion.clone();
  const placeVend = (t: number, cp: number) => {
    const z0 = vendHome.z + cp * DEPTH_PITCH;
    if (!fall.on && z0 > SHELF_EDGE_Z - 0.02) { fall.on = true; fall.t0 = t; fall.z0 = z0; }
    if (!fall.on) { vendItem.position.set(vendHome.x, vendHome.y, z0); vendItem.quaternion.copy(vendQ); return; }
    const tau = t - fall.t0, tip = ease.inOut2(clamp01(tau / 0.3)), fallT = Math.max(0, tau - 0.2);
    const ang = tip * 0.42 + fallT * 1.8;
    const z = Math.min(fall.z0 + tip * 0.03 + fallT * 0.05, GLASS_Z - Math.sin(Math.min(ang, 1.4)) * CARD_H * 0.5 - 0.01);
    vendItem.position.set(vendHome.x + Math.sin(fallT * 7) * 0.006, Math.max(vendHome.y - 0.5 * G * fallT * fallT - tip * 0.03, FLOOR_Y), z);
    vendItem.rotation.set(ang, 0, Math.sin(fallT * 5) * 0.12);
  };

  const p1 = new THREE.Vector3(), t1 = new THREE.Vector3(), ctrl = new THREE.Vector3();
  let logoW = () => 300, exiting = false, exitAt = T_EXIT, said = '', paid = false;
  const cap = host.querySelector<HTMLElement>('.s'); cap?.setAttribute('aria-live', 'off');   // visual story; #boot's status label stays the announcement
  const say = (s: string) => { if (s === said || !cap) return; said = s; cap.textContent = s; cap.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  const update = (t: number) => {
    // camera: slow orbit and dolly through the beats, then the fly-in to the logo
    camAt(Math.min(t, T_EXIT), fitR(), camPos, camTgt);
    if (t >= exitAt) {
      if (!exiting) { exiting = true; exitFrom.p.copy(camPos); exitFrom.t.copy(camTgt); }
      const k = clamp01((t - exitAt) / EXIT_DUR), e2 = ease.inOut3(k), eT = ease.inOut2(clamp01(k * 1.2));
      const d = (LOGO.w * (canvas.clientHeight || innerHeight)) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * logoW());
      t1.set(LOGO.x, LOGO.y, LOGO.z); p1.set(LOGO.x, LOGO.y, LOGO.z + d);
      ctrl.set(exitFrom.p.x * 0.25, (exitFrom.p.y + p1.y) / 2, Math.max(exitFrom.p.z * 0.85, p1.z + 0.8));
      const u = 1 - e2; camPos.set(0, 0, 0).addScaledVector(exitFrom.p, u * u).addScaledVector(ctrl, 2 * u * e2).addScaledVector(p1, e2 * e2);
      camTgt.lerpVectors(exitFrom.t, t1, eT);
    }
    camera.position.copy(camPos); camera.lookAt(camTgt);

    // 1 · online: a soft flicker, then everything lights
    const pw = t < T_ON ? 0 : t < T_ON + 0.08 ? 0.6 : t < T_ON + 0.15 ? 0.2 : ease.out3(clamp01((t - T_ON - 0.15) / 0.5)) * 0.4 + 0.6;
    lamp.intensity = 1.2 * pw; leds.forEach(m => (m.emissiveIntensity = pw));
    productMats.forEach(m => m.color.lerpColors(DIM, WHITE, pw));
    // 2 · select → 3 · pay: the touchscreen follows the order; a phone scans the QR
    drawScreen(t < T_ON + 0.15 ? 'off' : t < T_SELECT ? 'menu' : t < T_QR ? 'select' : t < T_PAID ? 'qr' : 'paid');
    const ph = t < T_PHONE_OUT ? ease.inOut3(clamp01((t - T_PHONE) / 0.7)) : 1 - ease.inOut3(clamp01((t - T_PHONE_OUT) / 0.6));
    phone.visible = ph > 0.001; phone.position.lerpVectors(PHONE_FROM, QR_AT, ph);
    phone.rotation.set(-0.1 * ph, -0.55 + 0.45 * ph, 0.25 * (1 - ph) - 0.05);
    if (t >= T_PAID !== paid) phoneScreen((paid = t >= T_PAID));
    say(t < T_SELECT ? 'Machine VM-0001 is online' : t < T_PAID ? `${PRODUCT} selected · paying ${PRICE} by UPI` : t < T_EXIT ? `Paid · dispensing ${PRODUCT}` : 'Sale synced to your dashboard');
    // 3 · vend: the coil turns once; the column moves up one pitch and the front item drops
    const cp = ease.inOut2(clamp01((t - T_PUSH) / PUSH_DUR));
    column.forEach((o, k) => { if (k > 0) o.position.z = columnZ[k] + cp * DEPTH_PITCH; });
    placeVend(t, cp);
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
    let done = false, now = 0;
    const skip = () => { if (now < exitAt) exitAt = now; };   // click / tap / key: fly to the logo from wherever the camera is
    addEventListener('pointerdown', skip); addEventListener('keydown', skip);
    const tick = () => {
      if (!alive) return;
      const t = (now = freeze || (performance.now() - t0) / 1000);
      update(t); renderer.render(scene, camera);
      if (!done && t >= exitAt + EXIT_DUR) {   // final frame (logo framed) stays on the canvas
        done = true; removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); resolve(); return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  });
  return { play, dispose };
}
