// 電腦螢幕裡面＝ALICe 工作的地方：螢幕上的像素就是這裡的地磚（23×13 塊，從正上方看是她的蝴蝶結）。
// 沒有牆，是一塊浮在螢幕裡的平台：前緣的地磚散開、視窗自己浮著，所以看得出不是另一間房間；顏色、輪廓、鏡頭和工作室同一套。
// 四樣東西各說一件事：任務板、分派工作的台子、站上去會動的圓台、她打瞌睡的桌子。
// 由產生程式轉出來，不要直接改。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

const T = 0.17, NX = 23, NY = 13, FX = NX * T, FY = NY * T;
export const PIXELS = { az: 0, el: 89.6, look: new THREE.Vector3(FX / 2, 0, FY / 2), w: FX };   // 螢幕上的畫面：從正上方看地磚
const BOW = ['bb.......bb', 'bbbb...bbbb', 'bdbbbkbbbdb', 'bbdbkkkbdbb', 'bbbb.k.bbbb', 'bb..b.b..bb', '...bb.bb...'];

export function buildAlice(kit) {
const { C, NIGHT: N, makeWorld, drawTex, flat } = kit;
const w = makeWorld({ look: [FX / 2 + 0.12, FY / 2 + 0.12, 0.4], az: 45, el: 30, spots: { board: '任務板', send: '分派工作', stage: '像素動作', desk: '她在哪裡' } });
const { mat, box, cyl, add, group, lamp } = w; w.paper = N ? 0x10302a : 0x2f7462; w.grid = N ? 0x17403a : 0x3a8470; w.pencil = 0x9fe6d0; w.cell = T * 2; w.fill = 1;
const R = (g) => (c, x, y, W, H = 1) => { g.fillStyle = c; g.fillRect(x, y, W, H); }, rnd = (i) => { const x = Math.sin(i * 91.7) * 4375.5; return x - Math.floor(x); };
const clamp = (v) => Math.max(0, Math.min(1, v)), part = (v, a, b) => clamp((v - a) / (b - a)), pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2);
const face = (tw, th, f, pw, ph, x, y, z, o) => { const t = drawTex(tw, th, f), p = add(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.5 }), x, y, z, { ...o, cast: false }); p.receiveShadow = false; if (o.ry) p.rotation.y = o.ry; return t; };

// ---- 地磚：平的時候剛好是螢幕畫面；站起來時從中間往外推一圈波浪，前緣幾排散開 -------------------------------------------------
const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(T, 0.07, T), mat(0xffffff, 'none', N ? 0x10302a : 0), NX * NY), cells = [], M = new THREE.Matrix4(), col = new THREE.Color();
tiles.receiveShadow = true; tiles.castShadow = false; tiles.frustumCulled = false; w.scene.add(tiles);
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const n = j * NX + i, k = BOW[j - 3]?.[i - 6] ?? '.', far = Math.max(i - (NX - 4), j - (NY - 3)), loose = far > 0 && !(i < 5 && j < NY - 1) && rnd(n + 5) < [0, 0.22, 0.45, 0.6][far];
  const base = N ? [0xbfd4cd, 0xaec6be, 0xcde0d9] : [0xe6edeb, 0xd9e3df, 0xf1f5f3]; col.set(j === 0 ? (i < 3 ? [C.red, C.mustard, C.mint][i] : C.green) : k === 'b' ? (N ? 0x7fe0bd : 0x4f9a80) : k === 'd' ? (N ? 0x5fae98 : 0x3b7b66) : k === 'k' ? C.greenD : base[Math.floor(rnd(n) * 3)]); tiles.setColorAt(n, col);
  cells.push({ x: (i + 0.5) * T, y: (j + 0.5) * T, d: Math.hypot(i - 11, (j - 6) * 1.5) / 14, loose, out: [far > 0 && i > NX - 5 ? 0.05 + 0.34 * rnd(n + 11) : 0, far > 0 && j > NY - 4 ? 0.05 + 0.34 * rnd(n + 23) : 0], drop: 0.1 + 0.42 * rnd(n + 31), r: rnd(n + 7) }); }
function lay(v, beat = 0) { cells.forEach((c, n) => { const wave = 0.3 * Math.sin(Math.PI * part(v, c.d * 0.45, c.d * 0.45 + 0.5)) * (0.4 + 0.6 * c.r), k = c.loose ? pop(part(v, 0.45, 1)) : 0, s = 1 - k * (0.08 + 0.3 * c.r); M.makeScale(s, 1, s).setPosition(c.x + c.out[0] * k, -0.035 + wave - c.drop * k + (c.loose && beat ? 0.0127 * (Math.floor(beat / 7 + c.r * 2) % 2) : 0), c.y + c.out[1] * k); tiles.setMatrixAt(n, M); }); tiles.instanceMatrix.needsUpdate = true; }
box(0.01, 0.01, -0.13, (NX - 3) * T - 0.02, (NY - 2) * T - 0.02, 0.07, N ? 0x5f7d74 : 0xa9bab4, 'none', { cast: false });

// ---- 浮著的視窗：黑邊、一條標題列、三個點；等地磚停平才從中間打開 ----------------------------------------------------------------------
const pops = [], item = (x, y, z, deg, at, how = 'up') => { const g = group(x, y, z, deg); pops.push([g, at, how]); return g; };
const frame = (g, W, H, o, dots = true) => { box(-W / 2, -0.05, -H / 2, W, 0.05, H, C.ink, 'none', { ...o, g }); box(-W / 2 + 0.02, 0, H / 2 - 0.075, W - 0.04, 0.008, 0.055, C.greenL, 'none', { ...o, g, cast: false }); if (dots) [C.red, C.mustard, C.mint].forEach((c, i) => box(-W / 2 + 0.045 + i * 0.05, 0.008, H / 2 - 0.062, 0.028, 0.004, 0.028, flat(c), 'none', { ...o, g, cast: false })); };

// ---- 任務板：三欄卡片，碰到時一張往前走一欄、打勾 -----------------------------------------------------------------------------------
const cards = [], slotAt = (c, r) => [-0.5125 + c * 0.51, 0.012, 0.19 - r * 0.21];
{ const g = item(1.12, 0.12, 1.06, 0, 0.1, 'win'), o = { g, spot: 'board' }; frame(g, 1.62, 1.12, o); box(-0.78, 0, -0.53, 1.56, 0.006, 0.99, flat(0x123a33), 'none', { ...o, cast: false });
  for (let c = 0; c < 3; c++) { const x = -0.755 + c * 0.51; box(x, 0.006, -0.5, 0.485, 0.004, 0.93, flat(0x1b4e44), 'none', { ...o, cast: false }); box(x + 0.03, 0.01, 0.355, [0.16, 0.22, 0.13][c], 0.004, 0.03, flat([0x8fb8ad, 0xe8c46a, 0x7fe0bd][c]), 'none', { ...o, cast: false }); }
  const card = (c, r, tone, done) => { const k = group(...slotAt(c, r), 0, g), tex = face(27, 11, (q, v) => { const p = R(q); p('#f3f7f5', 0, 0, 27, 11); p(['#5fae98', '#cfa552', '#5b7d8e', '#b8604c'][tone], 0, 0, 2, 11); p('#465250', 5, 3, 12 - tone); p('#a9b4b1', 5, 6, 14 - tone * 2); if (done || v > 0) { p('#2d6352', 19, 2, 6, 6); p('#7fe0bd', 20, 5); p('#7fe0bd', 21, 6); p('#7fe0bd', 22, 5); p('#7fe0bd', 23, 4); p('#7fe0bd', 24, 3); } else { p('#c2cbc8', 19, 2, 6, 6); p('#f3f7f5', 20, 3, 4, 4); } }, 0.43, 0.175, 0, 0.012, 0, { ...o, g: k }); box(-0.215, 0, -0.0875, 0.43, 0.01, 0.175, C.white, 'none', { ...o, g: k, cast: false }); return { k, tex }; };
  for (const [c, r, t, d] of [[0, 0, 2], [0, 1, 3], [1, 1, 2], [2, 0, 0, 1], [2, 1, 1, 1]]) card(c, r, t, d);
  cards.push(card(1, 0, 1), card(0, 2, 0)); }

// ---- 分派工作：她在台子上放三包工作，飛進三個對話；做完打勾、飛回台子 ----------------------------------------------------------------------
const packs = [], chats = []; const DESK = [3.02, 0.42, 0.5], CHAT = [[2.4, 0.12, 1.14], [3.02, 0.12, 1.42], [3.64, 0.12, 1.1]];
{ const g = item(DESK[0], DESK[1], 0, 0, 0.35), o = { g, spot: 'send' }; box(-0.36, -0.17, 0, 0.72, 0.34, 0.06, C.ink, 'none', o); box(-0.3, -0.13, 0.06, 0.6, 0.26, 0.36, C.panel, 'none', o); box(-0.36, -0.17, 0.42, 0.72, 0.34, 0.05, C.white, 'none', o); box(-0.3, 0.131, 0.2, 0.6, 0.006, 0.025, flat(C.mint), 'none', { ...o, cast: false }); for (let i = 0; i < 3; i++) box(-0.3 + i * 0.22, -0.1, 0.47, 0.16, 0.16, 0.008, C.greenL, 'none', { ...o, cast: false });
  CHAT.forEach(([x, y, z], i) => { const c = item(x, y, z, 0, 0.45 + i * 0.12, 'win'); const q = { g: c, spot: 'send' }; frame(c, 0.56, 0.48, q, false); chats.push(face(28, 20, (p, v) => { const r = R(p); r('#123a33', 0, 0, 28, 20); r('#7fe0bd', 2, 2, 15, 6); r('#143a33', 4, 4, 10); r('#143a33', 4, 6, 6); if (v < 0.5) { for (let k = 0; k < 3; k++) r('#2b7a66', 19 + k * 2, 13); } else if (v < 1) { r('#e8c46a', 12, 9, 14, 8); r('#6b4f1d', 14, 11, 8); r('#6b4f1d', 14, 14, 5); } else { r('#7fe0bd', 12, 9, 14, 8); for (const [a, b] of [[16, 13], [17, 14], [18, 15], [19, 14], [20, 13], [21, 12], [22, 11]]) r('#143a33', a, b, 1, 1); } }, 0.51, 0.364, 0, 0.004, -0.034, q));
    const p = group(0, 0, 0); box(-0.06, -0.06, 0, 0.12, 0.12, 0.09, [C.mustard, C.mint, C.blue][i], 'none', { g: p, spot: 'send' }); box(-0.06, -0.012, 0.09, 0.12, 0.024, 0.006, C.white, 'none', { g: p, spot: 'send', cast: false }); packs.push(p); pops.push([p, 0.5, 'up']); }); }

// ---- 圓台：她站上來就打一個哈欠，後面五張格子一格一格亮 --------------------------------------------------------------------------------
const SX = 2.5, SY = 1.46, film = [], ring = [];
{ const g = item(SX, SY, 0, 0, 0.3), o = { g, spot: 'stage' }; cyl(0, 0, 0, 0.42, 0.42, 0.012, C.ink, { ...o, seg: 24 }); ring.push(cyl(0, 0, 0.0121, 0.39, 0.39, 0.003, flat(C.mint), { ...o, seg: 24, cast: false })); cyl(0, 0, 0.0155, 0.35, 0.35, 0.005, C.white, { ...o, seg: 24, cast: false });
  for (let i = 0; i < 5; i++) { const a = (-2.53 + (i - 2) * 0.46), c = group(Math.cos(a) * 0.61, Math.sin(a) * 0.61, 0.36, 0, g); c.rotation.y = -a - Math.PI / 2; const q = { ...o, g: c }; box(-0.13, -0.02, -0.2, 0.26, 0.02, 0.4, C.ink, 'none', q);
    film.push(face(12, 19, (p, v) => { const r = R(p), up = [0, 1, 3, 4, 2][i]; r(v > 0 ? '#7fe0bd' : '#1b4e44', 0, 0, 12, 19); const k = v > 0 ? '#143a33' : '#5fae98'; r(k, 4, 3, 4, 4); r(k, 4, 8, 4, 5); r(k, 4, 13, 1, 4); r(k, 7, 13, 1, 4); if (up < 2) { r(k, 3, 8, 1, 4 - up); r(k, 8, 8, 1, 4 - up); } else { r(k, 2, 8 - up, 1, up); r(k, 9, 8 - up, 1, up); r(k, 3, 8); r(k, 8, 8); } }, 0.22, 0.35, 0, 0.004, 0, q)); } }

// ---- 她的桌子：筆電、冒煙的杯子，後面一扇看得到夜景的視窗；放著不動，她坐下來趴著睡著就冒 Z ----------------------------------------------------
const zs = [], steam = [], cup = []; let clock, puff = 0;
{ const g = item(0.79, 1.09, 0, 0, 0.2), o = { g, spot: 'desk' }; box(-0.3, -0.56, 0.66, 0.6, 1.12, 0.035, C.panel, 'none', o); for (const y of [-0.54, 0.505]) for (const x of [-0.27, 0.235]) box(x, y, 0, 0.035, 0.035, 0.66, C.ink, 'none', o); box(0.29, -0.52, 0.665, 0.012, 1.04, 0.018, flat(C.mint), 'none', { ...o, cast: false });
  { const l = group(-0.02, -0.34, 0.695, -90, g), q = { ...o, g: l }; box(-0.2, -0.13, 0, 0.4, 0.27, 0.02, C.steel, 'none', q); for (let i = 0; i < 3; i++) box(-0.17, -0.08 + i * 0.05, 0.02, 0.34, 0.035, 0.005, C.ink, 'none', { ...q, cast: false }); const s = group(0, -0.13, 0.015, 0, l); s.rotation.x = -0.25; box(-0.2, -0.018, 0, 0.4, 0.018, 0.27, C.steel, 'none', { ...o, g: s }); face(26, 16, (c) => { const r = R(c); r('#123a33', 0, 0, 26, 16); for (let i = 0; i < 6; i++) r(['#8fe0c6', '#e8c46a', '#5fae98'][i % 3], 2 + (i % 3) * 2, 2 + i * 2, [9, 14, 11, 16, 8, 12][i]); }, 0.37, 0.235, 0, 0.004, 0.137, { ...o, g: s }); }
  box(-0.08, -0.13, 0.695, 0.24, 0.34, 0.05, C.green, 'none', o); box(-0.05, -0.1, 0.745, 0.18, 0.28, 0.03, C.greenL, 'none', { ...o, cast: false });   // 趴著用的小抱枕
  cup.push(cyl(0.21, 0.27, 0.695, 0.045, 0.045, 0.09, C.mustard, o), box(0.25, 0.26, 0.72, 0.03, 0.02, 0.045, C.mustard, 'none', o)); for (let i = 0; i < 2; i++) steam.push(box(0.19 + (i % 2) * 0.03, 0.26, 0.81, 0.016, 0.016, 0.04, flat(0xf3f7f5), 'none', { ...o, cast: false }));
  for (let i = 0; i < 3; i++) { const z = group(0.02 + i * 0.05, 0.35 - i * 0.05, 1.12 + i * 0.2, -45, g); face(7, 7, (c) => { const r = R(c); c.clearRect(0, 0, 7, 7); const Z = [[1, 1, 5], [4, 2, 1], [3, 3, 1], [2, 4, 1], [1, 5, 5]]; for (const [x, y, n] of Z) r('#143a33', x - 1, y - 1, n + 2, 3); for (const [x, y, n] of Z) r('#e8c46a', x, y, n); }, [0.0882, 0.1764, 0.1764][i], [0.1018, 0.2037, 0.2037][i], 0, 0, 0, { ...o, g: z }); zs.push(z); }
  const v = item(0.1, 1.36, 1.36, 90, 0.35, 'win'), q = { g: v, spot: 'desk' }; v.rotation.y = Math.PI / 2; frame(v, 0.92, 0.64, q); clock = face(50, 30, (c, t) => { const r = R(c); r('#13242e', 0, 0, 50, 30); for (const [x, y] of [[4, 4], [12, 8], [20, 3], [27, 9], [44, 5], [38, 11]]) r('#dfeeee', x, y); r('#f3efd8', 42, 3, 4, 4); for (const [x, h, k] of [[0, 11, 0], [6, 17, 1], [13, 9, 0], [19, 14, 1], [27, 10, 0], [33, 18, 1], [41, 12, 0]]) { r(['#0d1a20', '#182d34'][k], x, 30 - h, 7, h); for (let i = 0; i < h - 2; i += 3) { r('#ffc868', x + 1 + (i % 2) * 2, 32 - h + i, 1); if (i % 2) r('#ffc868', x + 5, 32 - h + i, 1); } }
    r('#123a33', 12, 8, 26, 13); r('#7fe0bd', 12, 8, 26); r('#7fe0bd', 12, 20, 26); const s = Math.round(clamp(t) * 120), txt = [Math.floor(s / 60), Math.floor(s % 60 / 10), s % 10], D = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 1, 1], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]]; txt.forEach((d, i) => D[d].forEach((m, y) => { for (let b = 0; b < 3; b++) if (m >> (2 - b) & 1) r(s >= 120 ? '#e8c46a' : '#d9f5ea', [14, 24, 32][i] + b * 2, 10 + y * 2, 2, 2); })); r('#d9f5ea', 21, 12, 2, 2); r('#d9f5ea', 21, 16, 2, 2); }, 0.87, 0.52, 0, 0.004, -0.035, q);
  // 和桌凳的互動，跟著她的格走：凳子分段滑到身後；坐下那一下坐墊壓低 2 格、再彈回 1 格，起身才恢復；頭落到手臂上時杯子跳 1 格
  const c = item(0.4, 1.8, 0, 104, 0.3), spin = c.rotation.y, PX = 1 / 68.8, SLIDE = { 12: 2, 13: 2, 14: 2, 17: 1.5, 15: 1, 18: 0.33 }, cushion = cyl(0, 0, 0.4, 0.2, 0.2, 0.06, C.greenD, { g: c }), cupY = cup.map((m) => m.position.y); let last = -1;
  w.onPose = (kind, f) => { const nap = kind === 'nap', k = nap ? SLIDE[f] ?? 0 : 2; c.position.x = 0.4 - 0.09 * k; c.position.z = 1.8 + 0.09 * k; c.rotation.y = spin - k * Math.PI / 10;
    cushion.position.y = 0.43 - PX * (nap && k < 1 ? (f === 18 ? 2 : 1) : 0); const hop = nap && f === 9 && last === 8; cup.forEach((m, i) => { m.position.y = cupY[i] + (hop ? PX : 0); }); puff = hop ? 2 : nap && f === 10 && last !== 9 ? 1 : 0; last = f; };
  cyl(0, 0, 0.1, 0.025, 0.025, 0.3, C.ink, { g: c }); for (let i = 0; i < 5; i++) { const a = group(0, 0, 0.05, i * 72, c); box(0, -0.018, 0, 0.21, 0.036, 0.04, C.ink, 'none', { g: a }); } }
function css(n) { return '#' + n.toString(16).padStart(6, '0'); }

// ---- 她走出來的那道光：地磚往上射出一圈光柱，收細就不見 ----------------------------------------------------------------------------
const EX = SX, EY = SY, beam = group(EX, EY, 0), rays = [];
for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 0.33 + 0.05 * (i % 2); rays.push([box(-0.022, -0.022, 0, 0.044, 0.044, 1, flat(i % 3 ? 0x9ff0d4 : 0xf3fffa), 'none', { g: group(Math.cos(a) * r, Math.sin(a) * r, 0, 0, beam), cast: false }).parent, 0.9 + 0.95 * rnd(i + 60), rnd(i + 80)]); }
const glow = cyl(0, 0, 0.0208, 0.32, 0.32, 0.002, flat(0xcff7e8), { g: beam, seg: 20, cast: false });
const beamL = lamp(EX, EY, 0.5, 0x8fe8cc, 0, 1.1);
w.beam = (v) => { const up = part(v, 0, 0.35), off = part(v, 0.6, 1); beam.visible = v > 0 && v < 1; for (const [g, h, r] of rays) { const k = clamp(up * 1.4 - r * 0.4), q = clamp(off * 1.5 - r * 0.5); g.scale.set(1 - q || 0.001, Math.max(0.01, h * k), 1 - q || 0.001); g.position.y = q * 0.5; } glow.scale.set(1 - off || 0.001, 1, 1 - off || 0.001); beamL.intensity = 1.6 * up * (1 - off); };

// ---- 夜晚：光只從視窗和燈條來 --------------------------------------------------------------------------------------------------
const boardL = lamp(1.12, 0.5, 1.1, 0x8fe8cc, N ? 1.1 : 0, 1.1), sendL = lamp(3.02, 0.5, 1.2, 0x8fe8cc, N ? 0.8 : 0, 0.9), stageL = lamp(SX, SY, 0.5, 0x8fe8cc, N ? 0.7 : 0, 0.8), deskL = lamp(0.87, 0.7, 1.05, 0xffe9c4, N ? 1.1 : 0, 0.8);

// ---- 反應 ------------------------------------------------------------------------------------------------
const MOVE = [[slotAt(1, 0), slotAt(2, 2)], [slotAt(0, 2), slotAt(1, 0)]], arc = (p, a, b, t, up) => p.position.set(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t + up * Math.sin(Math.PI * t), a[1] + (b[1] - a[1]) * t);
const doze = () => { const n = w.slept?.() ?? 0; zs.forEach((z, i) => { const k = pop(part(n, 2 + i * 4, 5 + i * 4)); z.visible = k > 0; z.scale.setScalar(Math.max(0.01, k)); }); };   // 她真的睡著了才冒 Z
const ACT = {
  board(v) { cards.forEach(({ k, tex }, i) => { const p = part(v, i * 0.45, 0.45 + i * 0.45), [a, b] = MOVE[i], t = pop(p), up = Math.sin(Math.PI * p); k.position.set(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, 0.012 + 0.14 * up); k.scale.setScalar(1 + 0.12 * up); tex.redraw(!i && p >= 1 ? 1 : 0); }); boardL.intensity = N ? 1.1 + v * 0.9 : 0; },
  send(v) { packs.forEach((p, i) => { const slot = [DESK[0] - 0.22 + i * 0.22, DESK[1] - 0.02, 0.48], in_ = [CHAT[i][0], CHAT[i][1] + 0.04, CHAT[i][2] - 0.1], a = part(v, i * 0.08, 0.32 + i * 0.08), b = part(v, 0.6 + i * 0.06, 0.88 + i * 0.06); arc(p, b > 0 ? in_ : slot, b > 0 ? slot : in_, b > 0 ? b : a, 0.18); p.visible = !(a >= 1 && b <= 0); chats[i].redraw(b > 0 ? 1 : a >= 1 ? 0.6 : 0); }); sendL.intensity = N ? 0.8 + v * 0.9 : 0; },
  stage(v) { film.forEach((t, i) => t.redraw(v >= 1 ? 1 : v > 0 && Math.floor(v * 5) === i ? 1 : 0)); ring[0].scale.set(1 + 0.05 * pop(v), 1, 1 + 0.05 * pop(v)); stageL.intensity = N ? 0.7 + v * 0.9 : 0; },
  desk(v) { clock.redraw(v / 0.55); doze(); deskL.intensity = N ? 1.1 - v * 0.6 : 0; },
};
w.setAct(ACT); w.doze = doze; w.girlTint = 0xb4bcbe; w.dye = 0xcff7e8;
w.beat = (n) => { lay(1, n); doze(); steam.forEach((s, i) => { s.position.y = 0.825 + ((n + i * 6) % 12) * 0.014; s.scale.setScalar(1 - ((n + i * 6) % 12) / 16); const h = ((n + i * 6) % 12) / 11, lean = Math.round(puff * h * 1.5) / 79.4; s.position.x = 0.198 + i * 0.03 + lean * 0.7; s.position.z = 0.268 - lean * 0.7; }); };
w.rise = (v) => { lay(v); for (const [g, at, how] of pops) { const win = how === 'win', k = win ? part(v, 0.66 + at * 0.28, 0.84 + at * 0.28) : part(v, 0.44 + at * 0.42, 0.72 + at * 0.42), p = pop(k); g.visible = k > (win ? 0.15 : 0); if (win) g.scale.set(Math.max(0.01, p), Math.max(0.01, p), 1); else g.scale.y = Math.max(0.01, p); } };
for (const k in ACT) ACT[k](0); w.rise(1); w.beam(1);
w.girl = { home: [1.6, 1.8, 1], entry: [EX, EY, 1], places: { board: [1.35, 0.7, 1], send: [2.78, 0.96, 1], stage: [SX, SY, 1], desk: [0.56, 1.71, 1] }, act: { stage: 1, desk: 'nap' }, around: { at: [0.79, 1.09], r: 0.6, via: [1.22, 1.82] } };
return w;
}
