// 工作室地圖：three.js 正交鏡頭的一間工作室，五個物件各開一頁。由產生程式轉出來，房間的形狀不要直接改這裡。
// 座標：gx 往畫面右下、gy 往畫面左下、gz 往上；低解析度畫好再整數倍放大。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

export function createStudio({ canvas, box: frame, night: NIGHT, calm: CALM, base, start, onSelect, onOpen, onReady }) {
let dead = false;
const RX = 3.6, RY = 3.05, RH = 2.0;            // 房間：gx、gy、牆高
const S = 79.4, EL0 = 30, AZ0 = 45;              // 1 單位 = 79.4 px（水平），高 1 單位 = 68.8 px
let W = 640, H = 360, K = 2;

const SPOTS = {
  alice: { name: 'ALICe' }, works: { name: '作品集' }, blog: { name: '冒險日誌' }, room: { name: '時光屋' }, about: { name: '關於我' },
};
for (const k in SPOTS) Object.assign(SPOTS[k], { t: 0, on: false, meshes: [], layer: Object.keys(SPOTS).indexOf(k) + 1 });

const C = {
  wall: 0xdbe3e1, floor: 0xaab4b2, slab: 0x39433f, white: 0xf3f7f5, panel: 0xe9eeec, panelD: 0xc2cbc8, ink: 0x2a3231, inkL: 0x465250, steel: 0x8c979a,
  green: 0x2d6352, greenD: 0x244f42, greenL: 0x47826e, mint: 0x7fe0bd, leaf: NIGHT ? 0x4f8a72 : 0x4f9068, paper: 0xf8faf8, red: 0xb8604c, blue: 0x5b7d8e, mustard: 0xcfa552,
};
const LED = NIGHT ? 0xfff0d2 : 0xffffff;
const PAT = { none: 0, floor: 1, wall: 3, rug: 4, peg: 5 };

// ---- 畫布、鏡頭、光 -------------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
const LOOK = new THREE.Vector3(0.5, 0, 0.23);
const view = { az: AZ0, el: EL0, taz: AZ0, tel: EL0 };
function placeCamera() {
  const a = view.az * Math.PI / 180, e = view.el * Math.PI / 180;
  camera.position.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)).multiplyScalar(20).add(LOOK);
  camera.lookAt(LOOK); camera.updateMatrixWorld();
}
const hemi = NIGHT ? new THREE.HemisphereLight(0x8593a0, 0x39403f, 1.3) : new THREE.HemisphereLight(0xeaf2ff, 0xc3cbc6, 1.75);
const sun = NIGHT ? new THREE.DirectionalLight(0xa9cbd0, 0.42) : new THREE.DirectionalLight(0xfffaf0, 1.35);
sun.position.set(LOOK.x + 3.2, 8, LOOK.z + 4.4); sun.target.position.copy(LOOK);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.01;
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
scene.add(hemi, sun, sun.target);
const grad = new THREE.DataTexture(new Uint8Array([140, 196, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;

// ---- 材質：Toon ＋ 程式紋理（世界座標）＋ 點光兩階 ＋ 窗光（窗形，落在地板和家具上）--------------------------------
const WIN = { y0: 0.24, y1: 1.18, z0: 0.82, z1: 1.74 };
const GLSL = `
varying vec3 vP; varying vec3 vN2; uniform float uPat; uniform vec4 uWin; uniform vec3 uWinDir; uniform float uWinGain; uniform vec3 uWinCol;
float ih( float x, float y ) { uint n = uint( int( x ) + 32768 ) * 73856093u ^ uint( int( y ) + 32768 ) * 19349663u; n ^= n >> 13; n *= 1274126177u; n ^= n >> 16; return float( n & 0xffffu ) / 65535.0; }
float pat( vec3 g, vec3 n ) {   // g = (gx, gy, gz)
  int p = int( uPat + 0.5 ); if ( p == 0 ) return 1.0;
  bool top = n.y > 0.7; float along = abs( n.x ) > abs( n.z ) ? g.y : g.x;
  if ( p == 1 ) { if ( !top ) return 0.9; vec2 c = g.xy / 0.62; if ( fract( c.x ) < 0.024 || fract( c.y ) < 0.024 ) return 0.86; return 0.985 + 0.03 * ih( floor( c.x ), floor( c.y ) ); }
  if ( p == 3 ) { return fract( along / 0.92 ) < 0.016 ? 0.9 : 1.0; }
  if ( p == 4 ) { return ih( floor( g.x * 28.0 ), floor( g.y * 28.0 ) ) > 0.86 ? 0.92 : 1.0; }
  if ( p == 5 ) { vec2 c = fract( vec2( along, g.z ) / 0.076 ); return c.x < 0.34 && c.y < 0.38 ? 0.62 : 1.0; }
  return 1.0; }
float winMask( vec3 g ) { if ( g.x < 0.03 ) return 0.0; vec3 h = g + uWinDir * ( g.x / -uWinDir.x );
  float ym = uWin.x + ( uWin.y - uWin.x ) * 0.3;
  return h.y > uWin.x && h.y < uWin.y && h.z > uWin.z && h.z < uWin.w && abs( h.y - ym ) > 0.02 ? 1.0 : 0.0; }`;
const wd = new THREE.Vector3(-1, -0.42, 0.72).normalize();   // 從地板往窗的方向（gx, gy, gz）
const U = { uWin: { value: new THREE.Vector4(WIN.y0, WIN.y1, WIN.z0, WIN.z1) }, uWinDir: { value: wd }, uWinGain: { value: NIGHT ? 0.55 : 0.5 }, uWinCol: { value: new THREE.Color(NIGHT ? 0x9cc6cc : 0xfff3d6) } };
const mats = new Map();
function mat(color, pat = 'none', emissive = 0) {
  const key = `${color}:${pat}:${emissive}`; if (mats.has(key)) return mats.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, emissive, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uPat: { value: PAT[pat] } });
    const must = (src, a, b) => { if (!src.includes(a)) throw new Error('shader chunk changed: ' + a); return src.replace(a, b); };
    sh.vertexShader = must(sh.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN2;');
    sh.vertexShader = must(sh.vertexShader, '#include <project_vertex>', '#include <project_vertex>\n{ vec3 w = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vP = vec3( w.x, w.z, w.y ); vN2 = normalize( mat3( modelMatrix ) * objectNormal ); }');
    sh.fragmentShader = must(sh.fragmentShader, '#include <common>', '#include <common>\n' + GLSL);
    sh.fragmentShader = must(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= pat( vP, normalize( vN2 ) );');
    sh.fragmentShader = must(sh.fragmentShader, '#include <opaque_fragment>', 'if ( vN2.y > 0.3 || vN2.x < -0.3 ) outgoingLight += diffuseColor.rgb * uWinCol * uWinGain * winMask( vP );\n#include <opaque_fragment>');
    // 有燈具形狀的光（decay 4 桌上線燈、5 軌道燈）：從燈具長度往下張開的梯形，兩階硬邊；3 層板燈只照書架裡面
    sh.fragmentShader = must(sh.fragmentShader, '#include <lights_pars_begin>', THREE.ShaderChunk.lights_pars_begin.replace(
      'light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );',
      'if ( pointLight.decay > 3.5 ) { vec4 ln = pointLight.decay > 4.5 ? vec4( 2.72, 3.14, 1.76, 0.9 ) : vec4( 0.9, 2.16, 1.68, 1.1 ); float dn = ln.z - vP.z, ex = max( max( ln.x - vP.x, vP.x - ln.y ), ( vP.y - 0.3 ) * 0.55 ) / max( dn, 0.01 ); light.color *= dn < 0.0 || dn > ln.w ? 0.0 : ( ex < 0.1 && dn < ln.w * 0.95 ? 1.0 : ( ex < 0.34 ? 0.42 : 0.0 ) ); } else { if ( pointLight.decay > 2.5 && vP.x > 0.34 ) light.color *= 0.0; light.color *= lightDistance < pointLight.distance * 0.55 ? 1.0 : ( lightDistance < pointLight.distance ? 0.42 : 0.0 ); } if ( pointLight.decay > 1.5 && pointLight.decay < 3.5 && dot( normalize( lVector ), ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) < 0.4 ) light.color *= 0.0;'));
  };
  m.customProgramCacheKey = () => 'st955d';
  mats.set(key, m); return m;
}
const flat = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });

// ---- 造型小工具：都用 (gx, gy, gz)。o.spot 掛熱點；o.g 放進群組（座標變成群組裡的）------------------------------------
function add(geo, material, x, y, z, o = {}) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, z, y);
  m.castShadow = o.cast ?? true; m.receiveShadow = true;
  if (o.spot) { m.userData.spot = o.spot; m.layers.enable(SPOTS[o.spot].layer); SPOTS[o.spot].meshes.push(m); }
  (o.g ?? scene).add(m); return m;
}
const box = (x, y, z, dx, dy, dz, c, pat, o = {}) => add(new THREE.BoxGeometry(dx, dz, dy), typeof c === 'number' ? mat(c, pat, o.em) : c, x + dx / 2, y + dy / 2, z + dz / 2, o);
const cyl = (x, y, z, r0, r1, h, c, o = {}) => add(new THREE.CylinderGeometry(r1, r0, h, o.seg ?? 12), typeof c === 'number' ? mat(c, 'none', o.em) : c, x, y, z + h / 2, o);
function group(x, y, z, deg = 0, parent = scene) { const g = new THREE.Group(); g.position.set(x, z, y); g.rotation.y = -deg * Math.PI / 180; parent.add(g); return g; }
function lamp(x, y, z, color, power, dist, shade = false) { const p = new THREE.PointLight(color, power, dist, typeof shade === 'number' ? shade : shade ? 2 : 1);   // decay 2 = 有燈罩，只往下照；3～5 見材質那段
  p.position.set(x, z, y); scene.add(p); return p; }
function blocked(p) { p.castShadow = true; p.shadow.mapSize.set(512, 512); p.shadow.bias = -0.004; p.shadow.camera.near = 0.05; p.shadow.camera.far = 3; p.shadow.autoUpdate = false; p.shadow.needsUpdate = true; return p; }   // 燈光會被桌面、書架頂板擋住；只算一次
function drawTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  t.redraw = (v) => { f(g, v); t.needsUpdate = true; }; t.redraw(0); return t; }
const css = (n) => '#' + n.toString(16).padStart(6, '0');

// ---- 房間：大片地板、兩面牆（窗洞）、細踢腳 ----------------------------------------------------------------------
const TH = 0.09;
box(-TH, -TH, -0.07, RX + TH, RY + TH, 0.07, C.floor, 'floor', { cast: false });
box(-TH, -TH, -0.18, RX + TH, RY + TH, 0.11, C.slab, 'none', { cast: false });
function wallX(y0, y1, z0, z1) { box(-TH, y0, z0, TH, y1 - y0, z1 - z0, C.wall, 'wall', { cast: false }); }
wallX(-TH, WIN.y0, 0, RH); wallX(WIN.y1, RY, 0, RH); wallX(WIN.y0, WIN.y1, 0, WIN.z0); wallX(WIN.y0, WIN.y1, WIN.z1, RH);
box(0, -TH, 0, RX, TH, RH, C.wall, 'wall', { cast: false });
box(0, 0, 0, 0.02, RY, 0.05, C.inkL, 'none', { cast: false }); box(0, 0, 0, RX, 0.02, 0.05, C.inkL, 'none', { cast: false });
box(-TH, -TH, RH, TH, RY + TH, 0.03, C.white, 'none', { cast: false }); box(0, -TH, RH, RX, TH, 0.03, C.white, 'none', { cast: false });
// 窗：外面的天、窗框、窗台、窗簾
{ const { y0, y1, z0, z1 } = WIN, f = 0.026, sky = drawTex(24, 22, (g) => {
    if (NIGHT) { g.fillStyle = '#1d3238'; g.fillRect(0, 0, 24, 22); g.fillStyle = '#dfeeee'; for (const [x, y] of [[3, 6], [13, 9], [3, 12], [19, 7], [21, 11]]) g.fillRect(x, y, 1, 1); g.fillStyle = '#f3efd8'; g.fillRect(7, 7, 4, 4); g.fillRect(8, 6, 2, 6); g.fillRect(6, 8, 6, 2); g.fillStyle = '#13242a'; g.fillRect(0, 17, 24, 5); g.fillRect(3, 14, 6, 3); g.fillRect(14, 15, 7, 2); g.fillStyle = '#ffc868'; g.fillRect(5, 15, 1, 1); g.fillRect(17, 17, 1, 1); }
    else { g.fillStyle = '#a9d3e6'; g.fillRect(0, 0, 24, 22); g.fillStyle = '#f4f7f2'; g.fillRect(3, 5, 7, 2); g.fillRect(5, 4, 4, 1); g.fillRect(14, 9, 6, 2); g.fillStyle = '#7fae72'; g.fillRect(0, 16, 24, 6); g.fillRect(2, 14, 7, 2); g.fillRect(13, 13, 8, 3); g.fillStyle = '#5d9160'; g.fillRect(0, 19, 24, 3); } });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(y1 - y0, z1 - z0), new THREE.MeshBasicMaterial({ map: sky })); p.rotation.y = Math.PI / 2; p.position.set(-TH + 0.005, (z0 + z1) / 2, (y0 + y1) / 2); scene.add(p);
  const m = y0 + (y1 - y0) * 0.3;   // 細黑鋁框，一條偏一邊的直框
  for (const a of [[y0, z0, y1 - y0, f], [y0, z1 - f, y1 - y0, f], [y0, z0, f, z1 - z0], [y1 - f, z0, f, z1 - z0], [m - 0.014, z0, 0.028, z1 - z0]]) box(-0.05, a[0], a[1], 0.07, a[2], a[3], C.ink, 'none', { cast: false });
  box(-0.02, y0 - 0.03, z0 - 0.035, 0.16, y1 - y0 + 0.06, 0.035, C.white, 'none');
  cyl(0.06, y1 - 0.2, z0, 0.045, 0.055, 0.08, C.white); for (const [a, b, c] of [[0, 0, 0.12], [0.03, 0.05, 0.1], [-0.01, -0.05, 0.1]]) add(new THREE.IcosahedronGeometry(0.055, 0), mat(C.leaf), 0.06 + a, y1 - 0.2 + b, z0 + c + 0.02);
  box(0, y0 - 0.04, z1 - 0.01, 0.09, y1 - y0 + 0.08, 0.08, C.ink, 'none', { cast: false }); box(0.02, y0 + 0.01, z1 - 0.15, 0.02, y1 - y0 - 0.02, 0.14, C.green, 'none', { cast: false }); }   // 捲簾盒，露一截深綠

// ---- 地毯（視線先帶到桌前）--------------------------------------------------------------------------------
box(0.72, 0.98, 0, 1.75, 1.35, 0.018, C.greenD, 'rug', { cast: false }); box(0.76, 1.02, 0.003, 1.67, 1.27, 0.018, C.green, 'rug', { cast: false });

// ---- 書桌 ＋ 電腦螢幕 = ALICe --------------------------------------------------------------------------------
const DX = 0.78, DW = 1.5, DH = 0.72, DD = 0.62;
box(DX - 0.06, 0, 0.8, DW + 0.12, 0.03, 0.82, C.green, 'none', { cast: false }); for (let i = 1; i < 4; i++) box(DX - 0.06 + (DW + 0.12) * i / 4 - 0.006, 0.03, 0.8, 0.012, 0.004, 0.82, C.greenD, 'none', { cast: false });   // 桌後的深綠吸音板
box(DX, 0.04, DH - 0.035, DW, DD, 0.035, C.panel);
for (const x of [DX + 0.02, DX + DW - 0.055]) { box(x, 0.07, 0, 0.035, 0.035, DH - 0.035, C.ink); box(x, 0.59, 0, 0.035, 0.035, DH - 0.035, C.ink); box(x, 0.07, 0, 0.035, 0.55, 0.03, C.ink); }
box(DX + 0.09, 0.1, 0.03, 0.34, 0.48, 0.52, C.panel); for (let i = 0; i < 3; i++) box(DX + 0.1, 0.58, 0.045 + i * 0.17, 0.32, 0.012, 0.155, C.white, 'none', { cast: false }); for (let i = 0; i < 3; i++) box(DX + 0.1, 0.59, 0.185 + i * 0.17, 0.32, 0.008, 0.016, C.ink, 'none', { cast: false });
// 桌上方的線燈：黑鋁槽，兩支短臂接牆
box(DX + 0.1, 0.2, 1.7, DW - 0.2, 0.07, 0.045, C.ink, 'none', { cast: false }); for (const x of [DX + 0.3, DX + DW - 0.33]) box(x, 0, 1.71, 0.03, 0.2, 0.025, C.ink, 'none', { cast: false });
box(DX + 0.12, 0.262, 1.685, DW - 0.24, 0.012, 0.03, flat(LED), 'none', { cast: false });
const scr = drawTex(40, 23, (g, v) => {
  const R = (c, x, y, w, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; const lit = v > 0;
  R(lit ? '#123a33' : '#1b4a40', 0, 0, 40, 23); R(lit ? '#1f6a58' : '#2b7a66', 0, 0, 40, 3); R('#9fe6d0', 2, 1, 1); R('#9fe6d0', 4, 1, 1);
  const L = [[3, 9], [5, 14], [5, 11], [7, 17], [5, 8], [3, 12]]; const n = lit ? Math.min(6, Math.floor(v * 7)) : 2;
  for (let i = 0; i < n; i++) { R(i % 3 === 1 ? '#e8c46a' : '#8fe0c6', L[i][0], 5 + i * 3, 3); R('#5fae98', L[i][0] + 4, 5 + i * 3, L[i][1]); }
  if (lit && v > 0.55) { R('#4fc79a', 23, 6, 3, 4); R('#4fc79a', 36, 6, 3, 4); R('#d9d3ea', 25, 5, 12, 16); R('#f3efff', 26, 5, 10, 3); R('#f7dccb', 27, 10, 8, 7); R('#d9d3ea', 30, 9, 2, 3); R('#123a33', 28, 12, 2, 2); R('#123a33', 33, 12, 2, 2); R('#b4543f', 30, 15, 2); }   // 開機：ALICe 的臉與兩個蝴蝶結角
  else R('#9fe6d0', 3, 5 + n * 3, 2, 2); });
const mon = group(DX + 0.88, 0.25, DH, 4);
box(-0.1, -0.08, 0, 0.2, 0.18, 0.02, C.ink, 'none', { g: mon, spot: 'alice' }); box(-0.025, -0.05, 0.02, 0.05, 0.04, 0.14, C.ink, 'none', { g: mon, spot: 'alice' });
box(-0.36, -0.03, 0.13, 0.72, 0.03, 0.42, C.ink, 'none', { g: mon, spot: 'alice' });
{ const p = add(new THREE.PlaneGeometry(0.695, 0.395), new THREE.MeshBasicMaterial({ map: scr }), 0, 0.004, 0.34, { g: mon, spot: 'alice', cast: false }); p.receiveShadow = false; }
// 直立副螢幕：平常只有幾行字，碰到就跑出圖表
const scr2 = drawTex(14, 27, (g, v) => { const R = (c, x, y, w, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; R(v > 0 ? '#123a33' : '#16302b', 0, 0, 14, 27); const n = 4 + Math.floor(v * 5); for (let i = 0; i < n; i++) R(i % 4 === 1 ? '#e8c46a' : i % 2 ? '#5fae98' : '#8fe0c6', 2 + (i % 3), 2 + i * 2, 4 + (i * 5) % 6); if (v > 0.4) for (let i = 0; i < 5; i++) R('#4fc79a', 2 + i * 2, 25 - Math.round([2, 4, 3, 6, 5][i] * v), 1, 6); });
{ const g = group(DX + 0.3, 0.26, DH, -16), o = { g, spot: 'alice' }; box(-0.08, -0.07, 0, 0.16, 0.14, 0.015, C.ink, 'none', o); box(-0.02, -0.05, 0.015, 0.04, 0.03, 0.2, C.ink, 'none', o); box(-0.145, -0.03, 0.07, 0.29, 0.03, 0.52, C.ink, 'none', o); add(new THREE.PlaneGeometry(0.265, 0.495), new THREE.MeshBasicMaterial({ map: scr2 }), 0, 0.004, 0.33, { ...o, cast: false }).receiveShadow = false; }
box(DX + 0.6, 0.46, DH, 0.42, 0.12, 0.018, C.ink); for (let i = 0; i < 3; i++) box(DX + 0.62, 0.472 + i * 0.034, DH + 0.018, 0.38, 0.022, 0.008, C.panelD, 'none', { cast: false });
box(DX + 1.08, 0.49, DH, 0.05, 0.08, 0.022, C.white);
cyl(DX + 1.3, 0.5, DH, 0.042, 0.042, 0.09, C.green); box(DX + 1.34, 0.49, DH + 0.025, 0.03, 0.02, 0.045, C.green);   // 馬克杯
box(DX + 0.1, 0.36, DH, 0.3, 0.22, 0.012, C.paper); box(DX + 0.245, 0.36, DH + 0.012, 0.01, 0.22, 0.003, C.panelD, 'none', { cast: false }); for (let i = 0; i < 3; i++) box(DX + 0.13, 0.41 + i * 0.045, DH + 0.012, 0.09, 0.012, 0.003, C.steel, 'none', { cast: false }); box(DX + 0.27, 0.44, DH + 0.012, 0.13, 0.014, 0.014, C.red);   // 攤開的筆記本與筆
box(DX + 1.27, 0.12, DH, 0.2, 0.17, 0.075, C.ink); const pcLed = box(DX + 1.42, 0.29, DH + 0.028, 0.024, 0.006, 0.02, flat(C.mint), 'none', { cast: false });   // 小主機，一顆綠燈
cyl(DX + 1.37, 0.2, DH + 0.075, 0.045, 0.05, 0.07, C.white); for (const [a, b, c] of [[0, 0, 0.1], [0.04, 0.02, 0.07], [-0.03, 0.03, 0.07]]) add(new THREE.IcosahedronGeometry(0.045, 0), mat(C.leaf), DX + 1.37 + a, 0.2 + b, DH + 0.08 + c);
// 椅子：剛離開的樣子，斜斜拉開
{ const g = group(1.66, 1.02, 0, 16); cyl(0, 0, 0.42, 0.21, 0.21, 0.07, C.greenD, { g }); cyl(0, 0, 0.1, 0.025, 0.025, 0.32, C.ink, { g }); for (let i = 0; i < 5; i++) { const a = group(0, 0, 0.05, i * 72, g); box(0, -0.018, 0, 0.23, 0.036, 0.04, C.ink, 'none', { g: a }); box(0.2, -0.025, -0.05, 0.05, 0.05, 0.05, C.ink, 'none', { g: a }); }
  box(-0.17, 0.18, 0.56, 0.34, 0.05, 0.32, C.greenD, 'none', { g }); box(-0.02, 0.2, 0.44, 0.04, 0.03, 0.16, C.ink, 'none', { g }); }

// ---- 洞洞板上的名片 = 關於我（右牆，桌子右邊）-----------------------------------------------------------------
const PX = 2.5, PZ = 1.02, PW = 0.86, PH = 0.62;
box(PX, 0, PZ, PW, 0.03, PH, C.ink, 'none', { spot: 'about' }); box(PX + 0.02, 0.028, PZ + 0.02, PW - 0.04, 0.008, PH - 0.04, C.inkL, 'peg', { spot: 'about', cast: false });
for (const [x, z, w, h, c] of [[0.06, 0.4, 0.14, 0.14, C.mustard], [0.06, 0.12, 0.14, 0.18, C.panelD], [0.68, 0.4, 0.12, 0.14, C.greenL]]) box(PX + x, 0.036, PZ + z, w, 0.008, h, c, 'none', { spot: 'about', cast: false });
{ const o = { spot: 'about', cast: false }; box(PX + 0.67, 0.036, PZ + 0.1, 0.15, 0.09, 0.02, C.white, 'none', o); for (const [x, h, c] of [[0.69, 0.13, C.red], [0.725, 0.16, C.mint], [0.76, 0.11, C.white]]) box(PX + x, 0.06, PZ + 0.12, 0.018, 0.02, h, c, 'none', o); }   // 小層板插工具
const cardTex = drawTex(22, 15, (g) => { const R = (c, x, y, w, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; R('#fdfaf0', 0, 0, 22, 15); R('#3f7a5c', 0, 0, 22, 2); R('#cfe0d2', 2, 3, 8, 10); R('#e3c6a8', 4, 5, 4, 5); R('#5b3b29', 3, 4, 6, 2); R('#5b3b29', 3, 6, 1, 2); R('#55758c', 2, 10, 8, 3); R('#2b2d33', 12, 5, 8); R('#a9a39a', 12, 8, 7); R('#a9a39a', 12, 10, 5); });
const card = group(PX + 0.455, 0.05, PZ + 0.5); { const p = add(new THREE.PlaneGeometry(0.4, 0.27), new THREE.MeshBasicMaterial({ map: cardTex, color: NIGHT ? 0xe8d8c4 : 0xffffff }), 0, 0.008, -0.15, { g: card, spot: 'about', cast: false }); p.receiveShadow = false; box(-0.03, 0.008, -0.03, 0.06, 0.016, 0.024, C.ink, 'none', { g: card, spot: 'about', cast: false }); }
// 板子上面的軌道燈：一條黑軌、兩顆燈頭照名片
box(PX + 0.08, 0, PZ + PH + 0.17, PW - 0.16, 0.05, 0.03, C.ink, 'none', { cast: false });
for (const x of [0.28, 0.58]) { const g = group(PX + x, 0.1, PZ + PH + 0.12); const c = cyl(0, 0, -0.05, 0.045, 0.035, 0.1, C.ink, { g, cast: false }); c.rotation.x = 0.5; const l = cyl(0, 0, -0.065, 0.036, 0.036, 0.02, flat(LED), { g, cast: false }); l.position.set(0, -0.052, -0.028); l.rotation.x = 0.5; }
// 板子下面的矮櫃：喇叭、紙捲
box(2.52, 0.03, 0.1, 0.82, 0.4, 0.42, C.panel); for (const x of [2.53, 2.935]) box(x, 0.43, 0.11, 0.395, 0.012, 0.4, C.white, 'none', { cast: false }); box(2.52, 0.43, 0.4, 0.82, 0.018, 0.018, C.ink, 'none', { cast: false }); for (const x of [2.55, 3.27]) for (const y of [0.05, 0.36]) box(x, y, 0, 0.035, 0.035, 0.1, C.ink);
box(2.62, 0.12, 0.52, 0.17, 0.17, 0.26, C.ink); for (const [z, r] of [[0.6, 0.055], [0.71, 0.03]]) cyl(2.705, 0.292, z, r, r, 0.01, C.steel, { cast: false }).rotation.x = Math.PI / 2;
cyl(3.12, 0.2, 0.52, 0.07, 0.07, 0.17, C.green); for (const [a, b, r] of [[0.02, 0, 0.2], [-0.03, 0.02, -0.15], [0, -0.03, 0.05]]) { const c = cyl(3.12 + a, 0.2 + b, 0.56, 0.018, 0.018, 0.34, C.paper); c.rotation.z = -r; }

// ---- 黑金屬畫架上的繪圖螢幕 = 作品集（右前方，面向我們）---------------------------------------------------------------------------
const paint = drawTex(34, 28, (g, v) => { const R = (c, x, y, w, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; const s = 4 + (v <= 0 ? 0 : Math.min(4, Math.floor(v * 4) + 1));   // 平常是畫到一半的風景，碰到就把小路、房子、屋頂、樹畫完
  R('#f6f1e4', 0, 0, 34, 28); const step = (n, f, l) => (s >= n ? f() : l && l());
  step(1, () => { R('#a9d3e6', 1, 1, 32, 14); R('#c7e2ea', 1, 9, 32, 6); }, () => R('#cfe0e2', 1, 1, 20, 8));
  step(2, () => { R('#f6d98a', 23, 3, 5, 5); }, () => { R('#b9aea0', 23, 3, 5); R('#b9aea0', 23, 7, 5); R('#b9aea0', 23, 3, 1, 5); R('#b9aea0', 27, 3, 1, 5); });
  step(3, () => { R('#8fb2a4', 1, 11, 14, 5); R('#8fb2a4', 4, 9, 7, 2); }, () => { R('#b9aea0', 4, 9, 7); R('#b9aea0', 1, 11, 3); R('#b9aea0', 11, 11, 4); });
  step(4, () => R('#8fbf68', 1, 15, 32, 12), () => R('#b9aea0', 1, 15, 32)); step(5, () => { R('#dcb886', 14, 19, 6, 8); R('#dcb886', 16, 15, 5, 4); }, () => { R('#b9aea0', 14, 19, 1, 8); R('#b9aea0', 20, 19, 1, 8); });
  step(6, () => { R('#e8d2a0', 19, 11, 9, 6); R('#5e3c26', 22, 13, 2, 4); }, () => { R('#8f8579', 19, 11, 1, 6); R('#8f8579', 27, 11, 1, 6); R('#8f8579', 19, 16, 9); }); step(7, () => { R('#a84a3c', 18, 9, 11, 2); R('#a84a3c', 20, 7, 7, 2); }, () => { R('#8f8579', 18, 10, 11); R('#8f8579', 21, 7, 5); });
  step(8, () => { R('#4d7f4b', 3, 16, 6, 6); R('#6fa25a', 4, 15, 4, 3); R('#7d5644', 5, 22, 2, 3); }, () => { R('#b9aea0', 3, 16, 6); R('#b9aea0', 3, 16, 1, 6); R('#b9aea0', 8, 16, 1, 6); R('#b9aea0', 3, 22, 6); }); });
const easel = group(2.95, 1.72, 0, -14);   // 面向房間中間，留一點側面，和房間同一個透視
{ const o = { g: easel, spot: 'works' }; for (const s of [-1, 1]) { const l = box(-0.015, -0.015, 0, 0.03, 0.03, 1.5, C.ink, 'none', o); l.position.set(s * 0.26, 0.74, -0.03); l.rotation.z = s * 0.13; } const b = box(-0.015, -0.015, 0, 0.03, 0.03, 1.42, C.ink, 'none', o); b.position.set(0, 0.69, -0.24); b.rotation.x = 0.32;
  box(-0.4, 0.02, 0.61, 0.8, 0.08, 0.025, C.inkL, 'none', o); box(-0.05, 0.02, 1.33, 0.1, 0.05, 0.03, C.inkL, 'none', o); }
const canvasG = group(0, 0.09, 0.64, 0, easel); canvasG.rotation.x = -0.1;
box(-0.41, -0.025, 0, 0.82, 0.03, 0.66, C.ink, 'none', { g: canvasG, spot: 'works' }); box(0.425, -0.02, 0.2, 0.022, 0.022, 0.3, C.white, 'none', { g: canvasG, spot: 'works', cast: false }); box(0.425, -0.02, 0.47, 0.022, 0.024, 0.04, flat(C.mint), 'none', { g: canvasG, spot: 'works', cast: false }); { const p = add(new THREE.PlaneGeometry(0.73, 0.61), new THREE.MeshBasicMaterial({ map: paint, color: NIGHT ? 0x9aa9ac : 0xffffff }), 0, 0.008, 0.33, { g: canvasG, spot: 'works', cast: false }); p.receiveShadow = false; }
// 畫具小推車：兩層白盤、黑腳、輪子；筆筒和顏料
{ const g = group(2.36, 2.3, 0, 14); for (const x of [-0.17, 0.145]) for (const y of [-0.13, 0.105]) box(x, y, 0.03, 0.025, 0.025, 0.5, C.ink, 'none', { g }); for (const z of [0.12, 0.42]) { box(-0.17, -0.13, z, 0.34, 0.26, 0.02, C.panel, 'none', { g }); box(-0.17, 0.115, z, 0.34, 0.015, 0.06, C.white, 'none', { g }); box(0.155, -0.13, z, 0.015, 0.26, 0.06, C.white, 'none', { g }); } for (const x of [-0.16, 0.155]) for (const y of [-0.12, 0.115]) cyl(x, y, 0, 0.022, 0.022, 0.03, C.ink, { g });
  cyl(0.06, -0.04, 0.44, 0.045, 0.045, 0.11, C.green, { g }); for (const [a, b] of [[0.04, C.red], [0.07, C.white], [0.055, C.mustard]]) box(a, -0.05 + a / 3, 0.5, 0.014, 0.014, 0.17, b, 'none', { g }); for (const [x, y, c] of [[-0.11, 0.05, C.red], [-0.04, 0.06, C.mustard], [-0.11, -0.05, C.blue]]) cyl(x, y, 0.44, 0.028, 0.028, 0.06, c, { g }); box(-0.12, -0.08, 0.14, 0.22, 0.17, 0.05, C.mustard, 'none', { g }); }

// ---- 書架 = 冒險日誌（左牆前段）--------------------------------------------------------------------------------
const BY = 2.12, BW = 0.84, BD = 0.3, BH = 1.62; const books = [];
const shelfLed = [];
{ const o = { spot: 'blog' }; box(0, BY, 0, 0.02, BW, BH, C.inkL, 'none', o); for (const y of [BY, BY + BW - 0.03]) { for (const x of [0.02, BD - 0.01]) box(x, y, 0, 0.03, 0.03, BH, C.ink, 'none', o); box(0.02, y, BH - 0.03, BD, 0.03, 0.03, C.ink, 'none', o); }
  for (const z of [0.05, 0.45, 0.85, 1.25, BH - 0.03]) { box(0.02, BY + 0.03, z, BD - 0.01, BW - 0.06, 0.03, C.panel, 'none', o); if (z > 0.1) { const l = box(BD - 0.012, BY + 0.05, z - 0.014, 0.02, BW - 0.1, 0.014, flat(LED), 'none', { ...o, cast: false }); shelfLed.push(l); } }
  const pal = [C.green, C.paper, C.blue, C.greenL, C.mustard, C.greenD, C.steel, C.white, C.red]; let n = 0; const rnd = (i) => { const x = Math.sin(i * 91.7) * 4375.5; return x - Math.floor(x); };
  for (const [z, y0, y1] of [[1.28, 0.06, 0.5], [0.88, 0.28, 0.78], [0.48, 0.06, 0.56], [0.08, 0.4, 0.78]]) for (let y = y0; y < y1 - 0.04;) { const w = 0.045 + 0.03 * rnd(++n), h = 0.2 + 0.09 * rnd(n + 40); if (y + w > y1) break; const b = box(0.07, BY + y, z, 0.17 + 0.05 * rnd(n + 9), w - 0.006, h, pal[n % 9], 'none', o); if (n % 9 !== 1 && n % 9 !== 7) box(0.07 + b.geometry.parameters.width, BY + y + 0.012, z + h * 0.66, 0.006, w - 0.03, 0.03, C.paper, 'none', { ...o, cast: false }); books.push(b); y += w; }
  box(0.08, BY + 0.57, 1.28, 0.18, 0.2, 0.15, C.panelD, 'none', o); cyl(0.16, BY + 0.16, 0.88, 0.05, 0.05, 0.02, C.ink, o); add(new THREE.IcosahedronGeometry(0.075, 1), mat(C.blue), 0.16, BY + 0.16, 0.99, o);   // 地球儀
  box(0.06, BY + 0.6, 0.48, 0.2, 0.17, 0.2, C.white, 'none', o); box(0.05, BY + 0.07, 0.08, 0.22, 0.3, 0.24, C.panelD, 'none', o); box(0.27, BY + 0.17, 0.2, 0.01, 0.1, 0.04, C.ink, 'none', { ...o, cast: false });
  cyl(0.17, BY + 0.62, BH, 0.06, 0.075, 0.12, C.white, o); for (const [a, b, c, r] of [[0, 0, 0.17, 0.09], [0.06, 0.07, 0.13, 0.07], [0.09, 0.12, 0.02, 0.06], [0.1, 0.1, -0.1, 0.05], [0.02, -0.08, 0.14, 0.07]]) add(new THREE.IcosahedronGeometry(r, 0), mat(C.leaf), 0.17 + a, BY + 0.62 + b, BH + c, o); }
// 最顯眼那本日誌：平常露一截綠書背，碰到就抽出來翻開
const diary = group(0.08, BY + 0.55, 1.28); diary.visible = true;
const diaryIn = group(0, 0, 0, 0, diary); box(0, -0.035, 0, 0.23, 0.062, 0.27, C.green, 'none', { g: diaryIn, spot: 'blog' }); box(0.23, -0.02, 0.17, 0.006, 0.034, 0.05, C.mustard, 'none', { g: diaryIn, spot: 'blog', cast: false }); box(0.2, -0.012, -0.06, 0.012, 0.022, 0.08, C.red, 'none', { g: diaryIn, spot: 'blog', cast: false });
const pageTex = drawTex(30, 18, (g) => { const R = (c, x, y, w, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; R('#3f7a5c', 0, 0, 30, 18); R('#f8f2e2', 1, 1, 28, 16); R('#d9cdb4', 14, 1, 2, 16); for (let i = 0; i < 5; i++) R('#9b9184', 3, 4 + i * 2, 9 - (i % 3) * 2); R('#8fbf68', 18, 8, 9, 5); R('#a9d3e6', 18, 4, 9, 4); R('#a84a3c', 21, 6, 4, 2); R('#e8d2a0', 21, 8, 4, 3); });
const openBook = group(0.52, BY + 0.5, 1.4, -45); { const p = add(new THREE.PlaneGeometry(0.56, 0.34), new THREE.MeshBasicMaterial({ map: pageTex, color: NIGHT ? 0xd0c4c8 : 0xffffff }), 0, 0, 0, { g: openBook, spot: 'blog', cast: false }); p.rotation.x = -0.25; p.receiveShadow = false; }

// ---- 時鐘＋相框 = 時光屋（左牆，窗和書架中間）--------------------------------------------------------------------
box(0, 1.27, 0.84, 0.014, 0.53, 1.06, C.green, 'none', { spot: 'room', cast: false }); box(0, 1.265, 0.84, 0.018, 0.012, 1.06, C.ink, 'none', { spot: 'room', cast: false });   // 同一塊深綠背板，看得出是一組
const CY = 1.535, clock = group(0.02, CY, 1.66); const hand = [];
{ const o = { g: clock, spot: 'room', cast: false }; const rim = cyl(0, 0, 0, 0.17, 0.17, 0.04, C.ink, { ...o, seg: 20 }); rim.rotation.z = Math.PI / 2; rim.position.set(0.01, 0, 0); const f = cyl(0, 0, 0, 0.148, 0.148, 0.012, C.paper, { ...o, seg: 20 }); f.rotation.z = Math.PI / 2; f.position.set(0.036, 0, 0);
  for (let i = 0; i < 4; i++) { const t = box(0.043, -0.01, 0.1, 0.004, 0.02, 0.025, C.ink, 'none', { ...o, g: (() => { const g = new THREE.Group(); g.rotation.x = i * Math.PI / 2; clock.add(g); return g; })() }); }
  for (const [l, w] of [[0.075, 0.024], [0.11, 0.016]]) { const g = new THREE.Group(); clock.add(g); box(0.046, -w / 2, -0.01, 0.006, w, l, l < 0.1 ? C.ink : C.green, 'none', { ...o, g }); hand.push(g); } }
const frames = [], photos = []; const pics = [['#a9d3e6', '#7fae72', '#a84a3c'], ['#f0c79a', '#c4694a', '#f6e3a0'], ['#1d3238', '#13242a', '#ffc868']];
for (const [i, [y, z, w, h]] of [[1.33, 1.2, 0.2, 0.22], [1.57, 1.2, 0.2, 0.22], [1.33, 0.91, 0.44, 0.24]].entries()) { const g = group(0.012, y + w / 2 - 0.02, z + h); frames.push(g); box(0, -w / 2, -h, 0.03, w, h, C.ink, 'none', { g, spot: 'room', cast: false });
  const t = drawTex(10, 8, (c, v) => { const n = (i + v) % 3; c.fillStyle = pics[n][0]; c.fillRect(0, 0, 10, 8); c.fillStyle = pics[n][1]; c.fillRect(0, 5, 10, 3); c.fillStyle = pics[n][2]; c.fillRect(n === 0 ? 5 : 2, n === 0 ? 3 : 1, n === 0 ? 3 : 2, 2); }); photos.push(t); const p = add(new THREE.PlaneGeometry(w - 0.035, h - 0.035), new THREE.MeshBasicMaterial({ map: t, color: NIGHT ? 0xc4d4d0 : 0xffffff }), 0.034, 0, -h / 2, { g, spot: 'room', cast: false }); p.rotation.y = Math.PI / 2; p.receiveShadow = false; }

// ---- 生活感：大盆栽、一個坐墊、掃地機器人 ------------------------------------------------------------------
{ cyl(0.36, 0.34, 0, 0.13, 0.16, 0.28, C.white); cyl(0.36, 0.34, 0.28, 0.02, 0.015, 0.4, C.ink); for (const [a, b, c, r] of [[0, 0, 0.92, 0.17], [0.12, 0.08, 0.74, 0.14], [-0.1, 0.1, 0.76, 0.13], [0.08, -0.1, 0.8, 0.13], [0.02, 0.03, 1.1, 0.12], [0.14, 0.02, 0.95, 0.11]]) add(new THREE.IcosahedronGeometry(r, 0), mat(C.leaf), 0.36 + a, 0.34 + b, c); }
{ const g = group(3.12, 2.62, 0); cyl(0, 0, 0.015, 0.17, 0.17, 0.06, C.white, { g, seg: 18 }); cyl(0, 0, 0.075, 0.05, 0.05, 0.022, C.ink, { g }); box(-0.015, 0.1, 0.075, 0.03, 0.03, 0.006, flat(C.mint), 'none', { g, cast: false }); }

// ---- 夜晚的燈：每一處光都有看得到的燈具（桌上線燈、層板燈、軌道燈、螢幕）------------------------------------------------------
const monLight = lamp(DX + 0.82, 0.62, 0.98, 0x8fe8cc, NIGHT ? 0.8 : 0, 0.6); const shelfLight = [];
if (NIGHT) { blocked(lamp(DX + DW / 2, 0.24, 1.7, 0xffe9c4, 2.0, 2.6, 4)); for (const z of [1.55, 1.22, 0.82, 0.42]) shelfLight.push(lamp(0.27, BY + BW / 2, z, 0xffe9c4, 1.1, 0.62, 3)); lamp(PX + PW / 2, 0.2, PZ + PH + 0.1, 0xffe9c4, 1.6, 2, 5); }

// ---- ALICe：已定案的呼吸 4 格、走路 8 格，左右各一套，1 貼圖像素＝1 畫面像素，永遠面向鏡頭 --------------------------------
const HOME = [1.27, 1.72], SEQ = [0, 0, 0, 0, 0, 0, 1, 3, 2, 2, 3, 1], STRIDE = 7.25; let girl = null, girlFlat = null, girlReady = false;
const PLACE = { alice: [1.15, 1.3, 1], works: [1.72, 1.45, 1], blog: [0.95, 2.3, -1], room: [0.75, 1.55, -1], about: [3.0, 0.9, 1] };   // 站在物件旁邊、不擋住它：gx、gy、臉朝畫面右 1／左 -1
const toPx = ([x, y]) => [Math.round((x - y) * S * Math.SQRT1_2), Math.round((x + y) * S * Math.SQRT1_2 / 2)], toG = ([u, v]) => { const d = u / (S * Math.SQRT1_2), m = 2 * v / (S * Math.SQRT1_2); return [(m + d) / 2, (m - d) / 2]; };
const from = PLACE[start], me = { at: toPx(from ?? HOME), face: from ? from[2] : 1, walk: null, acc: 0 }, shade = add(new THREE.CircleGeometry(0.24, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b1a1c, transparent: true, opacity: NIGHT ? 0.45 : 0.34 }), HOME[0], HOME[1] - 0.01, 0.027, { cast: false });
const sheet = (f, n, w) => new Promise((ok) => new THREE.TextureLoader().load(`${base}/studio/${f}.png`, (t) => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / n, 1); ok({ t, n, w }); }, undefined, () => ok(null)));
const SH = {}; function pose(kind, f) {
  if (!girl) return; const a = SH[kind + me.face]; if (!a) return; a.t.offset.x = f / a.n; girl.material.map = girlFlat.map = a.t; girl.scale.set(a.w / S, 122 / S, 1);
  const g = toG(me.at); girl.position.set(g[0], 0.03, g[1]); shade.position.set(g[0], 0.027, g[1] - 0.01);
}
const setGirl = (f) => { if (!me.walk) pose('idle', f); };
// 走路：路上碰到椅子就從椅子前面繞；每格走一樣遠，最後一格剛好是兩腳併攏，接站著才不會跳
function goTo(k, done) {
  const p = PLACE[k], end = toPx(p), a = toG(me.at), dx = p[0] - a[0], dy = p[1] - a[1], q = Math.max(0, Math.min(1, ((1.66 - a[0]) * dx + (1.02 - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  const pts = [me.at, ...(Math.hypot(a[0] + dx * q - 1.66, a[1] + dy * q - 1.02) < 0.34 ? [toPx([1.9, 1.45])] : []), end], len = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])), L = len.reduce((x, y) => x + y, 0);
  if (L < STRIDE || CALM || !girl) { arrive(p, end); done?.(); return; }
  const n = Math.max(2, Math.round(L / STRIDE)); me.walk = { p, end, pts, len, L, n, i: 0, f0: (((3 - n) % 8) + 8) % 8, done }; me.acc = 1 / 8;
}
function arrive(p, end) { me.walk = null; me.at = end; me.face = p[2]; pose('idle', 0); }
function stepWalk(dt) {
  const w = me.walk; if (!w) return false; me.acc += dt; let moved = false;
  while (me.acc >= 1 / 8 - 1e-6) { me.acc -= 1 / 8; moved = true; if (w.i >= w.n) { arrive(w.p, w.end); w.done?.(); return true; }
    w.i++; let d = w.L * w.i / w.n, s = 0; while (s < w.len.length - 1 && d > w.len[s]) d -= w.len[s++];
    const [a, b] = [w.pts[s], w.pts[s + 1]], t = Math.min(1, d / w.len[s]); me.at = [0, 1].map((j) => Math.round(a[j] + (b[j] - a[j]) * t)); if (Math.abs(b[0] - a[0]) > 3) me.face = Math.sign(b[0] - a[0]); pose('walk', (w.f0 + w.i - 1) % 8); }
  return moved;
}
Promise.all([sheet('alice-idle', 4, 58), sheet('alice-idle-l', 4, 58), sheet('alice-walk', 8, 65), sheet('alice-walk-l', 8, 65)]).then(([a, b, c, d]) => {
  Object.assign(SH, { 'idle1': a, 'idle-1': b, 'walk1': c, 'walk-1': d }); girlReady = true; if (!a || dead) return;
  // 人是一張立著的板子：深度照直立算，頭才不會插進後面的書架；第二個材質只在法線那一趟用，後面傢俱的折線才不會印到她身上
  const upright = (flatN) => (o) => { o.vertexShader = o.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'mvPosition.z += rotatedPosition.y * 0.577;\n gl_Position = projectionMatrix * mvPosition;'); if (flatN) o.fragmentShader = o.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0.5, 0.5, 1.0, 0.5);').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''); };
  const m = new THREE.SpriteMaterial({ map: a.t, alphaTest: 0.5, color: NIGHT ? 0x9dabb2 : 0xffffff }); m.onBeforeCompile = upright(false); m.customProgramCacheKey = () => 'girl';
  girlFlat = new THREE.SpriteMaterial({ map: a.t, alphaTest: 0.5, blending: THREE.NoBlending }); girlFlat.onBeforeCompile = upright(true); girlFlat.customProgramCacheKey = () => 'girlFlat';
  girl = new THREE.Sprite(m); girl.center.set(0.5, 2 / 122); girl.layers.enable(9); scene.add(girl); pose('idle', 0); draw();
});

// ---- 每個物件的反應：v 由 0 到 1，每秒 12 格 --------------------------------------------------------------------------
const ease = (v) => 1 - (1 - v) ** 3, pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2);
let clockT = 0;
const ACT = {
  alice(v) { scr.redraw(v); scr2.redraw(v); pcLed.visible = v <= 0 || v >= 1 || Math.floor(v * 9) % 2 === 0; mon.scale.setScalar(1 + 0.06 * pop(v)); monLight.intensity = (NIGHT ? 0.8 : 0) + v * (NIGHT ? 2.0 : 1.2); },
  works(v) { paint.redraw(v); canvasG.position.y = 0.64 + 0.07 * Math.sin(Math.PI * Math.min(1, v * 2)); canvasG.rotation.z = 0.05 * Math.sin(v * Math.PI * 3) * (1 - v); },
  blog(v) { shelfLed.forEach((l, i) => { const on = v * 5 > 4 - i; l.scale.y = on && v > 0 ? 2.2 : 1; }); shelfLight.forEach((l, i) => { l.intensity = v * 5 > i + 1 ? 2.1 : 1.1; }); const a = Math.min(1, v / 0.45), b = Math.max(0, (v - 0.4) / 0.6); diaryIn.position.x = 0.3 * ease(a); diaryIn.visible = b <= 0; openBook.visible = b > 0; openBook.scale.set(Math.max(0.15, pop(b)), 0.7 + 0.3 * b, 1); },
  room(v) { const k = ease(v); clockT = v; hand[0].rotation.x = -1.05 + k * Math.PI * 2; hand[1].rotation.x = 0.6 + k * Math.PI * 6; clock.position.x = 0.02 + 0.12 * pop(v); clock.scale.setScalar(1 + 0.34 * pop(v)); photos.forEach((t) => t.redraw(v <= 0 ? 0 : v < 0.5 ? 1 : 2)); },
  about(v) { const k = pop(v); card.position.z = 0.05 + 0.34 * k; card.position.y = PZ + 0.5 + 0.06 * k; card.scale.setScalar(1 + 0.5 * k); card.rotation.z = 0.1 * Math.sin(v * Math.PI * 2) * (1 - v); },
};
for (const k in ACT) ACT[k](0);

// ---- 後製：1px 輪廓、內折線、選到的物件加亮邊 ------------------------------------------------------------------------
const mk = () => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rt = mk(), rtN = mk(), rtM = mk(); rt.depthTexture = new THREE.DepthTexture(4, 4);
const normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
const PU = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, tN: { value: rtN.texture }, tM: { value: rtM.texture }, uPx: { value: new THREE.Vector2() }, uL: { value: new THREE.Vector3() }, uNight: { value: NIGHT ? 1 : 0 }, uSel: { value: 0 } };
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: PU, depthTest: false, depthWrite: false, transparent: true,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tC, tD, tN, tM; uniform vec2 uPx; uniform vec3 uL; uniform float uNight, uSel;
  vec2 dir(int i){ return i == 0 ? vec2(uPx.x, 0.0) : (i == 1 ? vec2(-uPx.x, 0.0) : (i == 2 ? vec2(0.0, uPx.y) : vec2(0.0, -uPx.y))); }
  void main(){ vec4 c = texture2D(tC, vUv); float d = texture2D(tD, vUv).r; vec3 n = texture2D(tN, vUv).xyz * 2.0 - 1.0;
    bool lit = max(c.r, max(c.g, c.b)) > 0.8 && uNight > 0.5;
    if (c.a > 0.0) { float e = 0.0; for (int i = 0; i < 4; i++) { float nd = texture2D(tD, vUv + dir(i)).r; if (texture2D(tC, vUv + dir(i)).a == 0.0 || nd - d > 0.0016) e = 1.0; }
      if (e > 0.5) c.rgb *= uNight > 0.5 ? vec3(0.46, 0.52, 0.53) : vec3(0.55, 0.55, 0.62);
      else for (int i = 0; i < 4; i += 3) { vec3 nn = texture2D(tN, vUv + dir(i)).xyz * 2.0 - 1.0; if (dot(n, nn) < 0.75 && abs(texture2D(tD, vUv + dir(i)).r - d) < 0.0016) { c.rgb *= dot(n, uL) > dot(nn, uL) ? 1.1 : 0.86; break; } } }
    float who = texture2D(tN, vUv).a; if (uSel > 0.5 && texture2D(tM, vUv).a < 0.5 && !(who > 0.3 && who < 0.7)) { float m = 0.0; for (int i = 0; i < 4; i++) m = max(m, texture2D(tM, vUv + dir(i)).a); if (m > 0.5) c = vec4(0.42, 0.93, 0.74, 1.0); }
    if (uNight > 0.5 && c.a > 0.0) { float l = dot(c.rgb, vec3(0.3, 0.55, 0.15)); if (!(c.r > c.b * 1.5 && l > 0.16) && l < 0.6) c.rgb = mix(c.rgb, vec3(l) * vec3(0.88, 1.0, 1.12), 0.3); }
    gl_FragColor = c;
    #include <colorspace_fragment>
  }` }));
const postScene = new THREE.Scene(); postScene.add(post); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
let sel = null, draws = 0;
function draw() {
  if (dead) return; draws++; placeCamera(); if (girl) girl.visible = true;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = normalMat; if (girl) girl.visible = false; renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, camera);
  if (girl) { const m = girl.material, c = renderer.autoClear; scene.overrideMaterial = null; girl.visible = true; girl.material = girlFlat; camera.layers.set(9); renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = c; camera.layers.set(0); girl.material = m; girl.visible = false; }
  if (sel) { scene.overrideMaterial = white; camera.layers.set(SPOTS[sel].layer); renderer.setRenderTarget(rtM); renderer.clear(); renderer.render(scene, camera); camera.layers.set(0); }
  scene.overrideMaterial = null; PU.uSel.value = sel ? 1 : 0;
  PU.uL.value.copy(sun.position).sub(sun.target.position).normalize().transformDirection(camera.matrixWorldInverse);
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(postScene, postCam); placeName();
}

// ---- 版面：整數倍放大（以裝置像素算），照外框大小 ------------------------------------------------------------------------
let boxW = 0, boxH = 0;
function resize() {
  const dpr = devicePixelRatio || 1, dw = Math.round(frame.clientWidth * dpr), dh = Math.round(frame.clientHeight * dpr); if (!dw || !dh || dead) return;
  boxW = frame.clientWidth; boxH = frame.clientHeight;
  K = Math.max(1, Math.floor(Math.min(dw / 372, dh / 345))); W = Math.ceil(dw / K); H = Math.ceil(dh / K); W += W % 2; H += H % 2;
  renderer.setSize(W, H, false); for (const r of [rt, rtN, rtM]) r.setSize(W, H); PU.uPx.value.set(1 / W, 1 / H);
  canvas.style.width = W * K / dpr + 'px'; canvas.style.height = H * K / dpr + 'px';
  Object.assign(camera, { left: -W / 2 / S, right: W / 2 / S, top: H / 2 / S, bottom: -H / 2 / S }); camera.updateProjectionMatrix(); draw();
}

// ---- 熱點：先照畫面上的像素找，沒中再找附近（手指點得到）-------------------------------------------------------------------
const ray = new THREE.Raycaster(), all = Object.values(SPOTS).flatMap((s) => s.meshes);
function pickAt(px, py) { ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), camera); const h = ray.intersectObjects(all.filter((m) => m.visible && m.parent.visible), false)[0]; return h ? h.object.userData.spot : null; }
function pick(px, py, r = 0) { const h = pickAt(px, py); if (h || !r) return h; for (let q = 4; q <= r; q += 5) for (let a = 0; a < 8; a++) { const k = pickAt(px + Math.cos(a * Math.PI / 4) * q, py + Math.sin(a * Math.PI / 4) * q); if (k) return k; } return null; }
const local = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
const v3 = new THREE.Vector3(), bb = new THREE.Box3();
function rectOf(k) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const m of SPOTS[k].meshes) { if (!m.parent.visible || !m.visible) continue; bb.setFromObject(m); for (let i = 0; i < 8; i++) { v3.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).project(camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return [x0, y0, x1, y1]; }

// 名稱牌的位置（外框裡的 CSS px）：先看到物件反應，再出現名稱；沒變就不通知
let told = '';
function placeName() {
  let at = null;
  if (sel && SPOTS[sel].t >= 0.55) { const [x0, y0, x1] = rectOf(sel), s = K / (devicePixelRatio || 1), ox = (boxW - W * s) / 2, oy = (boxH - H * s) / 2;
    at = { x: Math.round(Math.min(boxW - 70, Math.max(70, ox + (x0 + x1) / 2 * s))), y: Math.round(Math.max(96, oy + y0 * s - 8)) }; }
  const now = `${sel}:${at?.x}:${at?.y}`; if (now !== told) { told = now; onSelect?.(sel, at); }
}
let last = 0, lastW = 0, opening = 0, raf = 0;
function select(k) { if (k === sel || dead) return; sel = k; for (const n in SPOTS) SPOTS[n].on = n === k; canvas.style.cursor = k ? 'pointer' : ''; if (CALM) for (const n in SPOTS) { const v = n === k ? 1 : 0; if (SPOTS[n].t !== v) { SPOTS[n].t = v; ACT[n](v); } } kick(); }
// 點一下：物件先有反應，她走過去，走到就開那一頁；最多等 2.4 秒，走到一半再點一次就直接開
let goal = null; const cancel = () => { clearTimeout(opening); opening = 0; goal = null; };
function show(k) { cancel(); if (dead) return; if (me.walk) arrive(me.walk.p, me.walk.end); draw(); onOpen?.(k); }
function open(k) {
  if (dead) return; if (goal === k) return show(k); cancel(); select(k); goal = k; if (CALM) return show(k); const t0 = performance.now(), least = (1 - SPOTS[k].t) * 700 + 350;
  opening = setTimeout(() => show(k), 2400); goTo(k, () => { if (goal !== k) return; clearTimeout(opening); opening = setTimeout(() => show(k), Math.max(250, least - (performance.now() - t0))); }); kick();
}
function stepSpots(dt) { let busy = false; for (const k in SPOTS) { const s = SPOTS[k], to = s.on ? 1 : 0; if (s.t === to) continue; s.t = s.on ? Math.min(1, s.t + dt / 0.75) : Math.max(0, s.t - dt / 0.3); ACT[k](s.t); busy = true; } return busy; }
function kick() { if (!raf) { last = lastW = performance.now(); raf = requestAnimationFrame(loop); } draw(); }
function loop(now) {   // 物件反應每秒 12 格；視差照螢幕更新；都停了就不再重畫
  raf = 0; if (dead) return; let go = false, dirty = false; const dx = view.taz - view.az, dy = view.tel - view.el;
  if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) { view.az += dx * 0.15; view.el += dy * 0.15; go = dirty = true; }
  if (now - last >= 1000 / 12) { const n = Math.floor((now - last) * 12 / 1000); last += n * 1000 / 12; if (stepSpots(n / 12)) dirty = true; }
  if (me.walk) { if (stepWalk(Math.min(0.25, (now - lastW) / 1000))) dirty = true; go = go || !!me.walk; } lastW = now;
  for (const k in SPOTS) if (SPOTS[k].t !== (SPOTS[k].on ? 1 : 0)) go = true;
  if (dirty) draw(); if (go) raf = requestAnimationFrame(loop);
}
const stop = new AbortController(), on = (type, f) => canvas.addEventListener(type, f, { signal: stop.signal });
on('pointermove', (e) => { if (e.pointerType === 'touch') return; if (!goal) select(pick(...local(e), 5)); if (!CALM) { view.taz = AZ0 + (e.clientX / innerWidth - 0.5) * 5; view.tel = EL0 - (e.clientY / innerHeight - 0.5) * 2.4; if (!raf) { last = lastW = performance.now(); raf = requestAnimationFrame(loop); } } });
on('pointerleave', () => { if (!goal) select(null); });
on('click', (e) => { const k = pick(...local(e), 14); if (k) open(k); else { cancel(); select(null); } });
const ro = new ResizeObserver(resize); ro.observe(frame); resize();
let beat = 0; const breath = CALM ? 0 : setInterval(() => { if (document.hidden) return; const a = SEQ[beat % 12]; beat++; if (SEQ[beat % 12] !== a) { setGirl(SEQ[beat % 12]); draw(); } }, 1000 / 6);
const waitGirl = setInterval(() => { if (girlReady) { clearInterval(waitGirl); if (!dead) onReady?.(); } }, 30);

return { select, open, rectOf, size: () => [W, H, K], me, spots: SPOTS,
  dispose() {
    if (dead) return; dead = true; cancel(); cancelAnimationFrame(raf); clearInterval(breath); clearInterval(waitGirl); stop.abort(); ro.disconnect();
    const used = new Set([normalMat, white, post.material]);
    for (const root of [scene, postScene]) root.traverse((o) => { o.geometry?.dispose(); if (o.material) used.add(o.material); o.shadow?.map?.dispose(); });
    for (const m of used) { m.map?.dispose(); m.dispose(); } for (const a of Object.values(SH)) a?.t.dispose();
    for (const r of [rt, rtN, rtM]) r.dispose(); grad.dispose(); renderer.dispose(); renderer.forceContextLoss();
  } };
}
