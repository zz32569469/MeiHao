// 畫裡的小鎮＝作品集：畫布上那張畫的裡面。紙上刷出一塊圓形草地、後面一片弧形的天空，三件作品是三棟看得出內容的小建築，還沒做的只有鉛筆稿。
// 平常從 PAINT 這個低角度看是一張平的風景畫（就是畫架上那張），進來後鏡頭抬到和工作室一樣的角度，才看出是立體的。
// 位置用 P(r, f)：r 往畫面右、f 往我們這邊，圓心在 0,0；半徑約 2.15。
// 由產生程式轉出來，不要直接改。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

export const PAINT = { az: 30, el: 12, look: new THREE.Vector3(0, 1.0, 0), w: 4.4 };   // 畫布上的畫：看的角度、中心、寬（單位）
// works：作品清單的 slug。前三件有自己的房子；清單上沒有的不蓋，多出來的（最多三件）蓋成小攤子
const OWN = ['story-editor', 'alice', 'mini-games'];

export function buildTown(kit, { works = OWN } = {}) {
const { C, LED, NIGHT, S, makeWorld, drawTex, flat, painted, css } = kit;
const N = NIGHT, P = (r, f) => [(f + r) * Math.SQRT1_2, (f - r) * Math.SQRT1_2], rnd = (i) => { const x = Math.sin(i * 91.7) * 4375.5; return x - Math.floor(x); };
const noise = (t, k) => { const i = Math.floor(t), u = t - i, e = u * u * (3 - 2 * u); return rnd(i * 7.3 + k) * (1 - e) + rnd((i + 1) * 7.3 + k) * e; };
const T = N ? { sky: ['#20404a', '#274a54', '#1b363f'], cloud: '#3a6068', sun: '#f3efd8', hill: '#1c3b3a', hill2: '#265047', grass: ['#3f7560', '#467f68', '#396b58'], path: ['#a9b3a2', '#b5bfad'], dot: '#8fa89a' }
  : { sky: ['#a9d3e6', '#b5dae9', '#9fcbe0'], cloud: '#f4f7f2', sun: '#f6d98a', hill: '#8fb2a4', hill2: '#7fae8a', grass: ['#86b98a', '#8fc092', '#7db083'], path: ['#e6ddc4', '#efe8d4'], dot: '#f4f1dc' };
const extra = works.filter((k) => !OWN.includes(k)).slice(0, 3);
const w = makeWorld({ look: [0, 0, 1.03], az: 45, el: 30, spots: { 'story-editor': 'StoryEditor', alice: 'ALICe', 'mini-games': '網頁小遊戲', ...Object.fromEntries(extra.map((k) => [k, k])) } });
const { scene, mat, box, cyl, add, group, lamp } = w; w.paper = N ? 0x232f31 : 0xe3e8e4; w.pencil = N ? 0x5f7674 : 0x8b9592;
const pic = (tw, th, f, pw, ph, x, y, z, o = {}) => { const t = drawTex(tw, th, f), p = add(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }), x, y, z, { ...o, cast: false }); p.receiveShadow = false; if (o.ry) p.rotation.y = o.ry; if (o.rx) p.rotation.x = o.rx; return t; };
const R = (g) => (c, x, y, W, H = 1) => { g.fillStyle = c; g.fillRect(x, y, W, H); };

// ---- 地面：一刷一刷的草地、一條路 ------------------------------------------------------------------------------
{ const n = 264, u = 4.6 / n, t = drawTex(n, n, (g) => { const im = g.createImageData(n, n), put = (i, c) => { im.data[i] = parseInt(c.slice(1, 3), 16); im.data[i + 1] = parseInt(c.slice(3, 5), 16); im.data[i + 2] = parseInt(c.slice(5), 16); im.data[i + 3] = 255; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const gx = (x + 0.5) * u - 2.3, gy = (y + 0.5) * u - 2.3, r = (gx - gy) * Math.SQRT1_2, f = (gx + gy) * Math.SQRT1_2, row = Math.floor(f / 0.09), lim = Math.sqrt(Math.max(0, 4.45 - (row * 0.09) ** 2)), L = -lim - 0.02 + rnd(row + 50) * 0.26 * (f > -0.4 ? 1 : 0.2), Rr = lim + 0.02 - rnd(row + 90) * 0.26 * (f > -0.4 ? 1 : 0.2);
      if (r < L || r > Rr || f > 2.05) continue; const i = (y * n + x) * 4; put(i, T.grass[Math.floor(noise(r * 1.6 + row * 3.1, row) * 2.99)]);
      const seg = (x0, y0, x1, y1, wd) => { const dx = x1 - x0, dy = y1 - y0, q = Math.max(0, Math.min(1, ((r - x0) * dx + (f - y0) * dy) / (dx * dx + dy * dy))); return Math.hypot(r - x0 - dx * q, f - y0 - dy * q) < wd + (noise(r * 5 + f * 5, 3) - 0.5) * 0.07; };
      if (seg(0.3, 2.0, 0, 1.1, 0.2) || seg(0, 1.1, 0, 0.35, 0.23) || seg(0, 0.35, 0.2, -0.75, 0.2) || seg(0, 0.45, -0.85, 0.1, 0.17) || seg(0, 0.45, 0.95, 0.35, 0.17) || Math.hypot(r, (f - 0.45) * 1.15) < 0.42) put(i, T.path[Math.floor(noise((r + f) * 3, 11) * 1.99)]);
      else if (rnd(Math.floor(x / 2) * 131 + Math.floor(y / 2) * 7) > 0.992) put(i, T.dot); }
    g.putImageData(im, 0, 0); });
  const m = painted(new THREE.MeshToonMaterial({ map: t, gradientMap: w.grad, alphaTest: 0.5 })), p = add(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), m, 0, 0, 0, { cast: false }); p.receiveShadow = true; }

// ---- 天空：弧形的一片，雲、太陽（夜晚是月亮）、遠山，邊緣是刷子留下的毛邊 ----------------------------------------------------------
{ const W = 468, H = 140, t = drawTex(W, H, (g) => { g.translate(W, 0); g.scale(-1, 1); const r = R(g);
    for (let y = 0; y < H; y += 5) { const k = y / 5, a = Math.round(rnd(k + 3) * 26 + (y < 20 ? (20 - y) * 3 : 0)), b = Math.round(rnd(k + 33) * 26 + (y < 20 ? (20 - y) * 4 : 0)); for (let x = a; x < W - b; x += 13) r(T.sky[Math.floor(noise(x / 60 + k * 2.3, k) * 2.99)], x, y, Math.min(13, W - b - x), 5); }
    const blob = (c, cx, cy, q) => { for (const [dx, dy, ww] of q) r(c, cx + dx, cy + dy, ww, 5); };
    blob(T.cloud, 95, 44, [[0, 0, 62], [10, -5, 34], [-10, 5, 58]]); blob(T.cloud, 196, 26, [[0, 0, 44], [8, -5, 20], [-6, 5, 34]]); blob(T.cloud, 388, 66, [[0, 0, 52], [12, -5, 26]]);
    for (let y = -13; y < 13; y++) { const h = Math.round(Math.sqrt(169 - y * y)); r(T.sun, 352 - h, 36 + y, h * 2, 1); } if (N) { for (let y = -10; y < 9; y++) { const h = Math.round(Math.sqrt(100 - y * y)) || 0; r(T.sky[0], 347 - h, 32 + y, h * 2, 1); } for (let i = 0; i < 26; i++) r('#cfe2de', Math.round(30 + rnd(i + 5) * 400), Math.round(14 + rnd(i + 80) * 70), 2, 2); }
    for (let x = 0; x < W; x += 4) { const a = 34 + 26 * noise(x / 74, 2) + 5 * noise(x / 17, 5), b = 20 + 18 * noise(x / 52 + 9, 4) + 4 * noise(x / 13, 6); if (x < 12 || x > W - 14) continue; r(T.hill, x, Math.round(H - a), 4, a); r(T.hill2, x, Math.round(H - b), 4, b); } });
  const m = painted(new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide })); add(new THREE.CylinderGeometry(2.16, 2.16, 2.0, 40, 1, true, 150 * Math.PI / 180, 150 * Math.PI / 180), m, 0, 0, 1.0, { cast: false }).receiveShadow = false; }

const gable = (x, y, z, dx, dy, h, c, o = {}) => { const s = new THREE.Shape([[0, 0], [dx, 0], [dx / 2, h]].map((q) => new THREE.Vector2(...q))), m = add(new THREE.ExtrudeGeometry(s, { depth: dy, bevelEnabled: false }), typeof c === 'number' ? mat(c) : c, x, y, z, o); return m; };

// ---- StoryEditor＝小劇場：拉開布幕，台詞的分支從屋頂長出來 ---------------------------------------------------------------------
const th = group(...[-1.12, -1.42], 0); const curtains = [], nodes = [], actors = [];
{ const o = { g: th, spot: 'story-editor' }; box(-0.07, -0.02, 0, 1.36, 0.94, 0.05, C.white, 'none', o); box(0.2, 0.82, 0, 0.82, 0.2, 0.05, C.panelD, 'none', o);
  box(0, 0, 0.05, 1.22, 0.05, 1.0, C.wall, 'none', o); box(0, 0, 0.05, 0.05, 0.74, 1.0, C.wall, 'none', o); box(1.17, 0, 0.05, 0.05, 0.74, 1.0, C.wall, 'none', o);
  box(0.05, 0.05, 0.05, 1.12, 0.64, 0.12, C.panelD, 'none', o); box(0.05, 0.05, 0.17, 1.12, 0.02, 0.62, N ? flat(0xb98a4e) : 0xe8d9ae, 'none', o);
  box(0, 0.7, 0.05, 0.15, 0.06, 1.0, C.white, 'none', o); box(1.07, 0.7, 0.05, 0.15, 0.06, 1.0, C.white, 'none', o); box(0.15, 0.7, 0.05, 0.92, 0.05, 0.12, C.ink, 'none', o);
  box(0, 0.7, 0.8, 1.22, 0.09, 0.25, C.ink, 'none', o); box(0.05, 0.795, 0.82, 1.12, 0.012, 0.025, flat(LED), 'none', { ...o, cast: false });
  pic(44, 9, (g) => { const r = R(g); r('#2a3231', 0, 0, 44, 9); r('#7fe0bd', 3, 2, 10, 5); r('#2a3231', 5, 4, 6); r('#e9eeec', 17, 2, 10, 5); r('#e9eeec', 31, 2, 10, 5); r('#8c979a', 13, 4, 4); r('#8c979a', 27, 4, 4); r('#2a3231', 19, 4, 5); r('#2a3231', 33, 4, 6); }, 0.86, 0.17, 0.61, 0.797, 0.95, o);
  gable(-0.08, -0.05, 1.05, 1.38, 0.9, 0.4, C.red, o); // 三角牆上的對話框招牌
  box(0.44, 0.86, 1.12, 0.34, 0.02, 0.18, flat(N ? 0xf3e6c4 : C.white), 'none', { ...o, cast: false }); box(0.5, 0.86, 1.07, 0.06, 0.02, 0.05, flat(N ? 0xf3e6c4 : C.white), 'none', { ...o, cast: false }); for (const x of [0.5, 0.59, 0.68]) box(x, 0.882, 1.19, 0.04, 0.006, 0.04, flat(C.greenD), 'none', { ...o, cast: false });
  for (const s of [0, 1]) { const g = group(s ? 1.07 : 0.15, 0.62, 0.17, 0, th); curtains.push(g); for (let i = 0; i < 4; i++) box(s ? -0.115 * (i + 1) : 0.115 * i, i % 2 ? 0 : 0.02, 0, 0.115, 0.05, 0.63, i % 2 ? 0xa3503f : C.red, 'none', { ...o, g }); }
  for (const [x, c] of [[0.42, C.mint], [0.8, C.mustard]]) { const g = group(x, 0.4, 0.17, 0, th); actors.push(g); cyl(0, 0, 0, 0.1, 0.05, 0.26, c, { ...o, g }); add(new THREE.IcosahedronGeometry(0.09, 1), mat(C.paper), 0, 0, 0.32, { ...o, g }); }
  const card = (x, z, c, k) => { const g = group(x, 0.36, z, 0, th); nodes.push(g); box(-0.19, 0, 0, 0.38, 0.04, 0.2, C.ink, 'none', { ...o, g }); pic(17, 9, (q) => { const r = R(q); r(c, 0, 0, 17, 9); r(k ? '#2a3231' : '#20483c', 2, 2, 10); r(k ? '#8c979a' : '#2d6352', 2, 4, 13); r(k ? '#8c979a' : '#2d6352', 2, 6, 8); }, 0.34, 0.165, 0, 0.044, 0.1, { ...o, g }); return g; };
  card(0.61, 1.56, '#7fe0bd', 0); card(0.28, 1.92, '#f3f7f5', 1); card(0.94, 1.92, '#f3f7f5', 1);
  for (const [x, z, dx, dz] of [[0.6, 1.44, 0.02, 0.12], [0.6, 1.76, 0.02, 0.07], [0.27, 1.83, 0.68, 0.02], [0.27, 1.83, 0.02, 0.09], [0.93, 1.83, 0.02, 0.09]]) { const g = group(0, 0.38, z, 0, th); nodes.push(g); box(x, 0, 0, dx, 0.02, dz, C.ink, 'none', { ...o, g }); } }

// ---- ALICe＝有大蝴蝶結的工作室：窗裡是工作台，任務卡一張張排出來 ------------------------------------------------------------------
const sh = group(-1.5, 0.28, 0); const tasks = []; let bow, win;
{ const o = { g: sh, spot: 'alice' }; box(-0.04, -0.04, 0, 0.98, 1.06, 0.05, C.white, 'none', o); box(0, 0, 0.05, 0.84, 0.98, 0.86, C.wall, 'none', o);
  for (const y of [0, 0.945]) box(0.815, y, 0.05, 0.035, 0.035, 0.86, C.ink, 'none', o); box(-0.04, -0.04, 0.91, 0.94, 1.06, 0.06, C.ink, 'none', o); box(0.9, 0, 0.925, 0.012, 0.98, 0.025, flat(LED), 'none', { ...o, cast: false });
  box(0.84, 0.08, 0.3, 0.02, 0.58, 0.5, C.ink, 'none', o); win = pic(28, 24, (g, v) => { const r = R(g); r('#143a33', 0, 0, 28, 24); if (v <= 0) { const m = '#8ff0cf', h = v < 0 ? 1 : 6, y = v < 0 ? 11 : 7; r(m, 7, y, 3, h); r(m, 18, y, 3, h); r(m, 11, 16); r(m, 12, 17, 4); r(m, 16, 16); r('#2d8a70', 4, 14, 3); r('#2d8a70', 21, 14, 3); return; } r('#2b7a66', 0, 0, 28, 3); const n = Math.round(v * 3); for (let i = 0; i < 3; i++) { r(i < n ? '#7fe0bd' : '#2b7a66', 3, 6 + i * 6, 4, 4); if (i < n) { r('#143a33', 4, 8 + i * 6, 1); r('#143a33', 5, 7 + i * 6, 1); } r('#8fe0c6', 9, 6 + i * 6, [14, 10, 12][i]); r('#3f8f7a', 9, 8 + i * 6, [9, 13, 7][i]); } }, 0.52, 0.44, 0.863, 0.37, 0.55, { ...o, ry: Math.PI / 2 });
  box(0.84, 0.72, 0.05, 0.02, 0.2, 0.5, C.green, 'none', o); box(0.86, 0.75, 0.28, 0.012, 0.025, 0.05, C.mustard, 'none', o); box(0.84, 0.68, 0.0, 0.18, 0.28, 0.05, C.panelD, 'none', o);
  bow = group(0.5, 0.49, 0.97, -45, sh); const b = { ...o, g: bow }; for (const s of [-1, 1]) { const c = add(new THREE.ConeGeometry(0.2, 0.36, 4), mat(0x3b8068), s * 0.2, 0, 0.24, b); c.rotation.z = s * Math.PI / 2; c.scale.z = 0.55; const t = box(-0.05, -0.02, -0.2, 0.1, 0.05, 0.28, C.green, 'none', b); t.position.x = s * 0.1; t.position.y = 0.09; t.rotation.z = s * 0.42; } box(-0.06, -0.08, 0.17, 0.12, 0.16, 0.14, 0x5a9c84, 'none', b);
  for (let i = 0; i < 3; i++) { const g = group(1.02, 0.14 + i * 0.35, 0.9, 0, sh); tasks.push(g); box(-0.02, -0.13, 0, 0.03, 0.26, 0.3, C.ink, 'none', { ...o, g }); pic(12, 14, (q) => { const r = R(q); r('#f3f7f5', 0, 0, 12, 14); r(['#7fe0bd', '#cfa552', '#5b7d8e'][i], 0, 0, 12, 3); r('#465250', 2, 5, 8); r('#a9b4b1', 2, 7, 6); r('#a9b4b1', 2, 9, 7); r('#2d6352', 7, 11, 1); r('#2d6352', 8, 12, 1); r('#2d6352', 9, 10, 1, 2); }, 0.23, 0.27, 0.014, 0, 0.15, { ...o, g, ry: Math.PI / 2 }); } }

// ---- 網頁小遊戲＝大型電玩機台：平常自己播小恐龍，碰到就輪播三個遊戲 -------------------------------------------------------------
const ar = group(0.78, -1.2, 0); let game, stick, sign, frame = 0;
const play = (g, v) => { const r = R(g), k = Math.floor(v / 100), t = v % 100; r('#143a33', 0, 0, 30, 26);
  if (k === 0) { r('#5fae98', 0, 21, 30); const x = 30 - (t * 3) % 38, up = x > 4 && x < 15 ? 5 : 0; r('#e8c46a', x, 17, 2, 4); r('#e8c46a', x + 3, 18, 1, 3); r('#d9f5ea', 6, 14 - up, 5, 4); r('#d9f5ea', 9, 11 - up, 4, 3); r('#143a33', 11, 12 - up, 1); r('#d9f5ea', 4, 15 - up, 2, 2); r('#d9f5ea', 6 + (t % 2) * 2, 18 - up, 1, 3); r('#8fe0c6', 19, 3, 8); }
  if (k === 1) { const h = t % 20; for (let i = 0; i < 7; i++) { const s = h - i, q = s < 0 ? 0 : s; r(i ? '#7fe0bd' : '#d9f5ea', q < 9 ? 3 + q * 2 : 21, q < 9 ? 8 : 8 + (q - 9) * 2, 2, 2); } r('#d0705a', 21, 20, 2, 2); }
  if (k === 2) { const x = 2 + (t * 2) % 24; for (let i = 3; i < 28; i += 4) if (i > x + 4) r('#e8c46a', i, 13, 1, 1); r('#e8c46a', x, 10, 6, 7); if (t % 2) r('#143a33', x + 4, 12, 2, 3); r('#7fe0bd', Math.max(0, x - 8), 10, 5, 7); r('#143a33', Math.max(0, x - 7), 12, 1); r('#143a33', Math.max(0, x - 5), 12, 1); r('#2b7a66', 0, 6, 30); r('#2b7a66', 0, 20, 30); } };
{ const o = { g: ar, spot: 'mini-games' }; box(-0.06, -0.03, 0, 0.8, 0.86, 0.05, C.white, 'none', o); for (const x of [0, 0.62]) { box(x, 0, 0.05, 0.05, 0.7, 0.72, C.white, 'none', o); box(x, 0, 0.77, 0.05, 0.46, 0.78, C.white, 'none', o); }
  box(0.05, 0.02, 0.05, 0.57, 0.6, 0.66, C.ink, 'none', o); box(0.05, 0.02, 0.71, 0.57, 0.32, 0.8, C.ink, 'none', o); box(0.05, 0.3, 0.7, 0.57, 0.4, 0.05, C.panelD, 'none', o);
  box(0.05, 0.3, 1.33, 0.57, 0.14, 0.2, C.green, 'none', o); sign = box(0.05, 0.442, 1.33, 0.57, 0.012, 0.03, flat(C.mint), 'none', { ...o, cast: false }); pic(24, 7, (g) => { const r = R(g); r('#2d6352', 0, 0, 24, 7); r('#f3f7f5', 3, 1, 1, 5); r('#f3f7f5', 4, 2, 1, 3); r('#f3f7f5', 5, 3, 1); r('#e8c46a', 10, 1, 4, 5); r('#e8c46a', 9, 2, 6, 3); r('#d0705a', 18, 1, 4, 5); }, 0.5, 0.14, 0.335, 0.455, 1.45, o);
  game = pic(30, 26, play, 0.5, 0.44, 0.335, 0.375, 1.05, { ...o, rx: -0.12 }); stick = group(0.18, 0.55, 0.75, 0, ar); cyl(0, 0, 0, 0.012, 0.012, 0.1, C.ink, { ...o, g: stick }); add(new THREE.IcosahedronGeometry(0.038, 1), mat(C.red), 0, 0, 0.12, { ...o, g: stick }); for (const [x, c] of [[0.38, C.mustard], [0.5, C.mint]]) cyl(x, 0.55, 0.75, 0.035, 0.035, 0.025, c, o); box(0.24, 0.622, 0.3, 0.18, 0.012, 0.2, C.inkL, 'none', o); box(0.27, 0.634, 0.42, 0.025, 0.006, 0.05, flat(C.mint), 'none', { ...o, cast: false }); }

// ---- 前面一條顏料管，路就是從那裡擠出來的 ----------------------------------------------------------
{ const g = group(...P(0.72, 1.62), 0.02, 0); const b = cyl(0, 0, 0, 0.12, 0.12, 0.42, C.white, { g }); b.rotation.x = Math.PI / 2; b.position.set(0, 0.11, 0); const l = cyl(0, 0, 0, 0.124, 0.124, 0.16, C.green, { g }); l.rotation.x = Math.PI / 2; l.position.set(0, 0.11, 0.02); const n = cyl(0, 0, 0, 0.05, 0.05, 0.09, C.ink, { g }); n.rotation.x = Math.PI / 2; n.position.set(0, 0.11, 0.255); for (const [x, y, r] of [[0, 0.35, 0.075], [-0.06, 0.45, 0.095], [-0.17, 0.5, 0.08]]) { const m = add(new THREE.IcosahedronGeometry(r, 1), mat(parseInt(T.path[1].slice(1), 16)), x, y, 0.03, { g }); m.scale.y = 0.6; } box(-0.13, -0.27, 0, 0.26, 0.07, 0.22, C.steel, 'none', { g }); }
for (const [r, f, s] of [[-1.72, 0.92, 1], [1.72, 0.95, 0.85], [1.3, -1.25, 0.95]]) { const [x, y] = P(r, f); cyl(x, y, 0, 0.03, 0.025, 0.4 * s, C.ink); for (const [a, b, c, q] of [[0, 0, 0.72, 0.2], [0.12, 0.08, 0.52, 0.15], [-0.1, 0.1, 0.55, 0.14], [0.04, -0.08, 0.92, 0.13]]) add(new THREE.IcosahedronGeometry(q * s, 0), mat(C.leaf), x + a * s, y + b * s, c * s); }
// 路燈：夜晚照亮路口
{ const [x, y] = P(0.62, 0.98); box(x - 0.06, y - 0.06, 0, 0.12, 0.12, 0.05, C.ink); cyl(x, y, 0.05, 0.02, 0.02, 0.86, C.ink); box(x - 0.06, y - 0.06, 0.91, 0.12, 0.12, 0.13, flat(N ? 0xffe2a6 : C.paper), 'none', { cast: false }); box(x - 0.08, y - 0.08, 1.04, 0.16, 0.16, 0.035, C.ink); if (N) { lamp(x, y, 0.8, 0xffd79a, 2.6, 1.7, 1); lamp(-0.5, -0.9, 0.7, 0xffd9a0, 2.4, 1.15, 1); lamp(-0.4, 0.62, 0.6, 0x8fe8cc, 1.8, 0.9, 1); lamp(1.15, -0.35, 1.0, 0x8fe8cc, 1.8, 0.8, 1); } }

// ---- 反應 ------------------------------------------------------------------------------------------------
const pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2), part = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const ACT = {
  'story-editor'(v) { curtains.forEach((c) => { c.scale.x = 0.5 - 0.24 * pop(part(v, 0, 0.45)); }); actors.forEach((a, i) => { a.position.y = 0.17 + 0.07 * Math.sin(Math.PI * part(v, 0.35 + i * 0.12, 0.7 + i * 0.12)); });
    [-1, 0.6, 0.6, -1, 0.25, 0.35, 0.45, 0.45].forEach((at, i) => { const k = at < 0 ? 1 : part(v, at, at + 0.22); nodes[i].visible = k > 0; nodes[i].scale.setScalar(Math.max(0.01, i < 3 ? pop(k) : 1)); if (i >= 3) nodes[i].scale.set(1, Math.max(0.05, k), 1); }); },
  alice(v) { win.redraw(v); const b = pop(v); bow.scale.setScalar(1 + 0.16 * Math.sin(Math.PI * Math.min(1, v * 1.4))); bow.rotation.z = 0.1 * Math.sin(v * Math.PI * 4) * (1 - v); tasks.forEach((g, i) => { const k = pop(part(v, 0.2 + i * 0.18, 0.55 + i * 0.18)); g.visible = k > 0; g.position.y = 0.75 + 0.33 * k; g.scale.setScalar(Math.max(0.01, k)); }); return b; },
  'mini-games'(v) { stick.rotation.z = 0.35 * Math.sin(v * Math.PI * 6) * (v < 1 ? 1 : 0); sign.scale.y = v > 0 ? 2.4 : 1; ar.position.y = 0.05 * Math.abs(Math.sin(v * Math.PI * 2)) * (1 - v); },
};
for (const k in ACT) ACT[k](0);
// ---- 多出來的作品：同一種小攤子，棚子換顏色；反應是遮陽棚往上掀、櫃台上的箱子打開、冒出一張卡 ---------------------------------------------
const STALL = [[-1.05, 0.98], [1.22, 0.78], [-0.66, -1.55]], stalls = extra.map((k, i) => { const [x, y] = P(...STALL[i]), g = group(x - 0.36, y - 0.3, 0), o = { g, spot: k }, c = [C.mustard, C.blue, C.greenL][i];
  box(-0.03, -0.03, 0, 0.78, 0.66, 0.04, C.white, 'none', o); box(0, 0.06, 0.04, 0.72, 0.5, 0.34, C.wall, 'none', o); box(-0.02, 0.04, 0.38, 0.76, 0.56, 0.035, C.white, 'none', o); box(0.06, 0.562, 0.1, 0.6, 0.012, 0.2, c, 'none', o);
  for (const q of [0.0, 0.69]) box(q, 0.02, 0.04, 0.03, 0.03, 0.96, C.ink, 'none', o); const top = group(0, 0.02, 1.0, 0, g); for (let j = 0; j < 6; j++) box(-0.03 + j * 0.13, 0, 0, 0.13, 0.6, 0.035, j % 2 ? C.white : c, 'none', { ...o, g: top }); top.rotation.x = 0.3;
  const lid = group(0.24, 0.14, 0.56, 0, g); box(0.24, 0.14, 0.415, 0.24, 0.2, 0.14, C.panelD, 'none', o); box(0, 0, 0, 0.24, 0.2, 0.03, c, 'none', { ...o, g: lid }); const card = group(0.36, 0.26, 0.5, 0, g); pic(13, 10, (q) => { const r = R(q); r('#2a3231', 0, 0, 13, 10); r('#f3f7f5', 1, 1, 11, 8); r(css(c), 2, 2, 9, 2); r('#8c979a', 2, 5, 7); r('#8c979a', 2, 7, 5); }, 0.26, 0.2, 0, 0, 0.1, { ...o, g: card });
  ACT[k] = (v) => { const b = pop(part(v, 0, 0.5)), a = pop(part(v, 0.3, 0.9)); top.rotation.x = 0.3 - 0.34 * b; lid.rotation.x = -1.5 * b; lid.position.y = 0.56 + 0.02 * b; card.visible = a > 0; card.position.y = 0.5 + 0.2 * a; card.scale.setScalar(Math.max(0.01, a)); }; return g; });
for (const [k, g] of [['story-editor', th], ['alice', sh], ['mini-games', ar]]) if (!works.includes(k)) { g.visible = false; delete ACT[k]; delete w.SPOTS[k]; }
for (const k of extra) ACT[k](0);
w.setAct(ACT); w.girlTint = 0xc2c6c0;   // 夜晚站在路燈旁，比在房間裡亮一點
w.beat = (n) => { frame = n; if (!(w.SPOTS.alice?.t > 0)) win.redraw(n % 26 === 25 ? -1 : 0); const on = w.SPOTS['mini-games']?.on; game.redraw(on ? (Math.floor(n / 14) % 3) * 100 + n % 14 : n % 100); };
w.girl = { home: [...P(-0.3, 1.12), 1], entry: [...P(0.12, 1.72), 1], places: { 'story-editor': [...P(-0.42, 0.05), 1], alice: [...P(-0.36, 0.72), -1], 'mini-games': [...P(0.16, 0.6), 1], ...Object.fromEntries(extra.map((k, i) => [k, [[...P(-0.52, 1.24), -1], [...P(0.62, 1.22), 1], [...P(-0.1, -0.35), 1]][i]])) } };
return w;
}
