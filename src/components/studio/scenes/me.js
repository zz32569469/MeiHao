// 設計稿裡的房間＝關於我：牆上那張藍圖就是這間房間的平面圖。進來時鏡頭從正上方放斜，牆和傢俱一件件站起來，掃描線由下往上把線稿變成實物。
// 房間放在藍圖紙上，紙上的格線和尺寸線一直都在。四個地方各說一件事：桌上＝任務、層架＝技能、牆上＝狀態、手機＝聯絡。
// 由產生程式轉出來，不要直接改。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

const RX = 3.4, RY = 2.9, RH = 1.9, TH = 0.09;
export const PLAN = { az: 0, el: 89.6, look: new THREE.Vector3(RX / 2 - 0.05, 0, RY / 2 - 0.02), w: 4.5 };   // 藍圖：從正上方看

export function buildMe(kit) {
const { C, LED, NIGHT: N, makeWorld, drawTex, flat, painted } = kit;
const w = makeWorld({ look: [0.4, 0.18, 0], az: 45, el: 30, spots: { status: '狀態', skills: '技能', quests: '進行中的任務', contact: '聯絡' }, window: true });
const { scene, mat, box, cyl, add, group, lamp, WIN } = w; w.paper = N ? 0x17303c : 0x356a86; w.pencil = N ? 0x9fd0d6 : 0xe6f4f6; w.fill = 1;
w.grid = N ? 0x1f3e4b : 0x417995;
const parts = [], piece = (at) => { const g = group(0, 0, 0); parts.push([g, at]); return g; };
const R = (g) => (c, x, y, W, H = 1) => { g.fillStyle = c; g.fillRect(x, y, W, H); };
const pic = (tw, th, f, pw, ph, x, y, z, o = {}) => { const t = drawTex(tw, th, f), p = add(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.5 }), x, y, z, { ...o, cast: false }); p.receiveShadow = false; if (o.ghost) p.layers.set(0); if (o.ry) p.rotation.y = o.ry; if (o.rx) p.rotation.x = o.rx; return t; };

// ---- 藍圖紙上的尺寸線：平面圖裡看得到，變成房間之後留在紙上 ------------------------------------------------------------
{ const m = painted(flat(w.pencil)), ln = (x0, y0, x1, y1) => box(x0 - 0.007, y0 - 0.007, -0.19, x1 - x0 + 0.014, y1 - y0 + 0.014, 0.004, m, 'none', { cast: false });
  const a = -0.3, b = RY + 0.2, r = RX + 0.2; ln(-TH, a, RX, a); ln(a, -TH, a, RY); for (const x of [-TH, 0.95, 2.35, RX]) { ln(x, a - 0.06, x, a + 0.06); } for (const y of [-TH, WIN.y0, WIN.y1, RY]) ln(a - 0.06, y, a + 0.06, y);
  ln(r, RY - 0.62, r + 0.24, RY - 0.62); ln(r, RY, r + 0.24, RY); ln(r, RY - 0.62, r, RY); ln(r + 0.24, RY - 0.62, r + 0.24, RY); ln(r, RY - 0.42, r + 0.24, RY - 0.42); }

// ---- 牆、木地板、窗 ------------------------------------------------------------------------------------------
box(-TH, -TH, -0.07, RX + TH, RY + TH, 0.07, N ? 0xa59a86 : 0xc9bda5, 'plank', { cast: false }); box(-TH, -TH, -0.18, RX + TH, RY + TH, 0.11, C.slab, 'none', { cast: false });
{ const o = { g: piece(0), cast: false }, wx = (y0, y1, z0, z1) => box(-TH, y0, z0, TH, y1 - y0, z1 - z0, C.wall, 'wall', o); wx(-TH, WIN.y0, 0, RH); wx(WIN.y1, RY, 0, RH); wx(WIN.y0, WIN.y1, 0, WIN.z0); wx(WIN.y0, WIN.y1, WIN.z1, RH);
  box(0, -TH, 0, RX, TH, RH, C.wall, 'wall', o); box(0, 0, 0, 0.02, RY, 0.05, C.inkL, 'none', o); box(0, 0, 0, RX, 0.02, 0.05, C.inkL, 'none', o); box(-TH, -TH, RH, TH, RY + TH, 0.03, C.white, 'none', o); box(0, -TH, RH, RX, TH, 0.03, C.white, 'none', o);
  box(0, 0.0, RH - 0.09, 0.035, RY, 0.03, C.ink, 'none', o); box(0, 0, RH - 0.09, RX, 0.035, 0.03, C.ink, 'none', o); box(0.036, 0.036, RH - 0.085, 0.006, RY - 0.036, 0.02, flat(LED), 'none', o); box(0.036, 0.036, RH - 0.085, RX - 0.036, 0.006, 0.02, flat(LED), 'none', o);   // 牆頂一圈燈條
  const { y0, y1, z0, z1 } = WIN, f = 0.026; pic(24, 22, (g) => { const r = R(g); r(N ? '#1d3238' : '#a9d3e6', 0, 0, 24, 22); if (N) { r('#f3efd8', 16, 4, 3, 3); for (const [x, y] of [[3, 4], [9, 7], [12, 2], [21, 10]]) r('#dfeeee', x, y, 1); } else { r('#f4f7f2', 11, 5, 8, 2); r('#f4f7f2', 13, 4, 4); }
    for (const [x, h, k] of [[0, 9, 0], [4, 13, 1], [9, 7, 0], [13, 11, 1], [18, 8, 0], [21, 12, 1]]) { r(N ? ['#13242a', '#182d34'][k] : ['#86a9b4', '#9dbbc3'][k], x, 22 - h, 5, h); if (N) for (let i = 0; i < h - 2; i += 3) r('#ffc868', x + 1 + (i % 2) * 2, 23 - h + i, 1); } }, y1 - y0, z1 - z0, -TH + 0.005, (y0 + y1) / 2, (z0 + z1) / 2, { ...o, ry: Math.PI / 2 });
  for (const a of [[y0, z0, y1 - y0, f], [y0, z1 - f, y1 - y0, f], [y0, z0, f, z1 - z0], [y1 - f, z0, f, z1 - z0], [y0 + (y1 - y0) * 0.3 - 0.014, z0, 0.028, z1 - z0]]) box(-0.05, a[0], a[1], 0.07, a[2], a[3], C.ink, 'none', o);
  box(-0.02, y0 - 0.03, z0 - 0.035, 0.12, y1 - y0 + 0.06, 0.035, C.white, 'none', o); for (let i = 0; i < 4; i++) box(0.02, y0 - 0.02, z1 - 0.03 - i * 0.05, 0.05, y1 - y0 + 0.04, 0.016, C.white, 'none', o); }
{ const o = { g: piece(0.05), cast: false }; box(1.25, 1.05, 0, 1.75, 1.35, 0.018, C.greenD, 'rug', o); box(1.29, 1.09, 0.003, 1.67, 1.27, 0.018, C.green, 'rug', o); }
{ const g = piece(0.15); cyl(0.17, 0.17, 0, 0.1, 0.1, 0.03, C.ink, { g }); box(0.145, 0.145, 0.03, 0.05, 0.05, 1.52, C.ink, 'none', { g }); box(0.16, 0.196, 0.1, 0.03, 0.008, 1.4, flat(N ? C.mint : LED), 'none', { g, cast: false }); box(0.196, 0.16, 0.1, 0.008, 0.03, 1.4, flat(N ? C.mint : LED), 'none', { g, cast: false }); }   // 牆角的直立燈

// ---- 桌上＝進行中的任務：兩個投影盤，正在做的兩件事浮在上面 ------------------------------------------------------------------
const DX = 0.95, DW = 1.4, DH = 0.72, holo = [], disc = [], cards = [];
{ const g = piece(0.3), o = { g, spot: 'quests' }; box(DX, 0.04, DH - 0.035, DW, 0.62, 0.035, C.panel, 'none', o); for (const x of [DX + 0.02, DX + DW - 0.055]) { box(x, 0.07, 0, 0.035, 0.035, DH - 0.035, C.ink, 'none', o); box(x, 0.59, 0, 0.035, 0.035, DH - 0.035, C.ink, 'none', o); box(x, 0.07, 0, 0.035, 0.55, 0.03, C.ink, 'none', o); } box(DX + 0.05, 0.655, DH - 0.03, DW - 0.1, 0.006, 0.018, flat(N ? C.mint : LED), 'none', { ...o, cast: false });
  box(DX + 0.96, 0.1, 0.03, 0.34, 0.48, 0.52, C.panel, 'none', o); for (let i = 0; i < 2; i++) { box(DX + 0.97, 0.58, 0.045 + i * 0.255, 0.32, 0.012, 0.24, C.white, 'none', { ...o, cast: false }); box(DX + 0.97, 0.59, 0.27 + i * 0.255, 0.32, 0.008, 0.016, C.ink, 'none', { ...o, cast: false }); }
  box(DX + 0.5, 0.3, DH, 0.4, 0.27, 0.02, C.steel, 'none', o); for (let i = 0; i < 3; i++) box(DX + 0.53, 0.38 + i * 0.045, DH + 0.02, 0.34, 0.032, 0.006, C.ink, 'none', { ...o, cast: false });
  { const l = group(DX + 0.7, 0.3, DH + 0.02, 0, g); l.rotation.x = -0.22; const q = { ...o, g: l }; box(-0.2, -0.018, 0, 0.4, 0.018, 0.26, C.steel, 'none', q); w.lap = pic(26, 16, (c, v) => { const r = R(c); r('#123a33', 0, 0, 26, 16); for (let i = 0; i < 6; i++) { const n = [9, 14, 11, 16, 8, 12][(i + v) % 6]; r(['#8fe0c6', '#e8c46a', '#5fae98'][(i + v) % 3], 2 + ((i + v) % 3) * 2, 2 + i * 2, n); } }, 0.37, 0.235, 0, 0.004, 0.13, q); }
  cyl(DX + 1.26, 0.45, DH, 0.042, 0.042, 0.09, C.mustard, o); box(DX + 1.3, 0.44, DH + 0.025, 0.03, 0.02, 0.045, C.mustard, 'none', o);
  const M = '#7fe0bd', D = '#3fae8b', art = [(r) => { r(M, 3, 3, 3, 4); r(M, 10, 3, 3, 4); r(M, 2, 2, 2, 5); r(M, 12, 2, 2, 5); r('#d9f5ea', 6, 3, 4, 3); r(M, 5, 7, 2, 2); r(M, 9, 7, 2, 2); },   // 蝴蝶結＝ALICe
    (r) => { r(M, 2, 2, 12, 7); r('#143a33', 3, 4, 10, 4); r('#143a33', 3, 3); r('#143a33', 5, 3); r('#e8c46a', 4, 5, 3, 2); r(M, 8, 5, 4); }];   // 視窗＝這個網站
  // 任務卡：上面是哪一件事，下面兩行待辦，勾掉一行、還有一行沒做；碰到時才勾上去
  const card = (i) => (c, v) => { const r = R(c); r(M, 0, 0, 16, 21); r('#143a33', 1, 1, 14, 19); art[i](r); r(D, 1, 10, 14); for (const y of [12, 16]) { r('#d9f5ea', 2, y, 3, 3); r('#143a33', 3, y + 1); r(y < 14 && v > 0.5 ? D : '#d9f5ea', 7, y + 1, y < 14 ? 7 : 5); } if (v > 0.5) { r('#e8c46a', 2, 12, 3, 3); } };
  for (const [i, x] of [[0, 0.24], [1, 1.1]]) { cyl(DX + x, 0.27, DH, 0.12, 0.11, 0.03, C.ink, { ...o, seg: 16 }); disc.push(cyl(DX + x, 0.27, DH + 0.03, 0.08, 0.08, 0.006, flat(C.mint), { ...o, seg: 16, cast: false })); const h = group(DX + x, 0.27, DH + 0.24, -45, g); holo.push(h); cards.push(pic(16, 21, card(i), 0.2, 0.2625, 0, 0, 0, { ...o, g: h })); } }
{ const g0 = piece(0.42), g = group(1.95, 1.02, 0, -18, g0); cyl(0, 0, 0.42, 0.21, 0.21, 0.07, C.ink, { g }); cyl(0, 0, 0.1, 0.025, 0.025, 0.32, C.steel, { g }); for (let i = 0; i < 5; i++) { const a = group(0, 0, 0.05, i * 72, g); box(0, -0.018, 0, 0.23, 0.036, 0.04, C.ink, 'none', { g: a }); } box(-0.17, 0.17, 0.52, 0.34, 0.06, 0.4, C.ink, 'none', { g }); box(-0.03, 0.225, 0.54, 0.06, 0.012, 0.36, C.greenL, 'none', { g }); box(-0.02, 0.2, 0.44, 0.04, 0.03, 0.12, C.steel, 'none', { g }); }

// ---- 牆上＝狀態：像遊戲的狀態畫面，旁邊釘著最近在學的東西 -----------------------------------------------------------------------
const notes = []; let stat;
{ const g = piece(0.5), o = { g, spot: 'status', cast: false }; box(1.02, 0, 1.06, 0.98, 0.045, 0.62, C.ink, 'none', o); stat = pic(56, 34, (c, v) => { const r = R(c), on = v > 0; r('#123a33', 0, 0, 56, 34); r(on ? '#2b7a66' : '#1f5c4d', 0, 0, 56, 4); r('#9fe6d0', 2, 1, 7, 2); r('#1f5c4d', 3, 7, 18, 23); r('#7fe0bd', 8, 11, 8, 8); r('#7fe0bd', 5, 21, 14, 9); r('#123a33', 9, 14, 2, 2); r('#123a33', 13, 14, 2, 2);
    const full = [22, 27, 17], idle = [9, 12, 6]; for (let i = 0; i < 3; i++) { r('#8fe0c6', 25, 8 + i * 8, 6, 2); r('#1f5c4d', 25, 11 + i * 8, 28, 3); r(['#7fe0bd', '#e8c46a', '#7fb7d0'][i], 25, 11 + i * 8, Math.round(idle[i] + (full[i] - idle[i]) * Math.min(1, v * 1.4))); r(['#7fe0bd', '#e8c46a', '#7fb7d0'][i], 25, 12 + i * 8, Math.round(idle[i] + (full[i] - idle[i]) * Math.min(1, v * 1.4)), 2); } }, 0.94, 0.58, 1.51, 0.05, 1.37, o);
  for (const [i, [x, z, c]] of [[2.08, 1.42, C.mustard], [2.08, 1.12, C.paper]].entries()) { const n = group(x + 0.11, 0.012, z + 0.24, 0, g); notes.push(n); box(-0.11, 0, -0.24, 0.22, 0.01, 0.24, c, 'none', { ...o, g: n }); for (let k = 0; k < 3; k++) box(-0.075, 0.011, -0.09 - k * 0.05, 0.15 - k * 0.03, 0.004, 0.018, C.inkL, 'none', { ...o, g: n }); box(-0.02, 0.008, -0.03, 0.04, 0.02, 0.03, i ? C.red : C.green, 'none', { ...o, g: n }); } }

// ---- 層架＝技能：網頁、遊戲、AI 協作，一層一樣 ------------------------------------------------------------------------
const SX = 2.5, SW = 0.84, SD = 0.34, ZS = [1.0, 0.54, 0.08], hero = [], led = [], led2 = [];
{ const g = piece(0.62), o = { g, spot: 'skills' }; box(SX, 0, 0, SW, 0.02, 1.5, C.inkL, 'none', o); for (const x of [SX, SX + SW - 0.03]) for (const y of [0.02, SD - 0.03]) box(x, y, 0, 0.03, 0.03, 1.5, C.ink, 'none', o);
  for (const z of [0.05, 0.51, 0.97, 1.47]) { box(SX + 0.03, 0.02, z, SW - 0.06, SD - 0.02, 0.03, C.panel, 'none', o); if (z > 0.1) led.push(box(SX + 0.05, SD - 0.004, z - 0.014, SW - 0.1, 0.014, 0.016, flat(LED), 'none', { ...o, cast: false })); }
  const h = ZS.map((z, i) => { const k = group(SX + [0.33, 0.36, 0.33][i], 0.19, z, 0, g); hero.push(k); return { ...o, g: k }; });
  box(-0.23, -0.04, 0, 0.46, 0.05, 0.34, C.white, 'none', h[0]); pic(24, 17, (c) => { const r = R(c); r('#f3f7f5', 0, 0, 24, 17); r('#5b7d8e', 0, 0, 24, 3); r('#f3f7f5', 1, 1, 1); r('#f3f7f5', 3, 1, 1); r('#7fe0bd', 2, 5, 9, 9); r('#2d6352', 13, 5, 9); r('#a9b4b1', 13, 7, 7); r('#a9b4b1', 13, 9, 8); r('#cfa552', 13, 12, 5, 2); }, 0.43, 0.305, 0, 0.014, 0.172, h[0]);   // 網頁
  box(-0.21, -0.06, 0.05, 0.42, 0.12, 0.16, C.steel, 'none', h[1]); for (const s of [-1, 1]) box(s * 0.17 - 0.055, -0.06, 0, 0.11, 0.12, 0.12, C.steel, 'none', h[1]); const q = { ...h[1], cast: false }; box(-0.18, 0.06, 0.12, 0.1, 0.012, 0.03, C.ink, 'none', q); box(-0.145, 0.06, 0.085, 0.03, 0.012, 0.1, C.ink, 'none', q); for (const [x, z, c] of [[0.08, 0.1, C.mustard], [0.14, 0.13, C.red], [0.08, 0.16, C.green]]) box(x, 0.06, z, 0.035, 0.014, 0.035, flat(c), 'none', q); box(-0.03, 0.06, 0.13, 0.06, 0.012, 0.03, flat(C.mint), 'none', q);   // 手把
  box(-0.13, -0.09, 0.04, 0.26, 0.18, 0.13, C.white, 'none', h[2]); box(-0.17, -0.1, 0.17, 0.34, 0.2, 0.2, C.panel, 'none', h[2]); box(-0.14, 0.1, 0.2, 0.28, 0.008, 0.14, C.ink, 'none', h[2]); for (const x of [-0.08, 0.04]) box(x, 0.108, 0.24, 0.04, 0.006, 0.06, flat(C.mint), 'none', { ...h[2], cast: false }); for (const s of [-1, 1]) box(s * 0.09 - 0.04, -0.06, 0, 0.08, 0.12, 0.05, C.ink, 'none', h[2]);   // 小機器人
  for (const [x, z, c, e] of [[0.63, 1.0, C.green, 0.3], [0.69, 1.0, C.paper, 0.26], [0.74, 1.0, C.blue, 0.32], [0.68, 0.08, C.mustard, 0.28], [0.74, 0.08, C.greenD, 0.32]]) box(SX + x, 0.05, z, 0.05, 0.2, e, c, 'none', o); box(SX + 0.65, 0.06, 0.54, 0.14, 0.2, 0.13, C.panelD, 'none', o);
  cyl(SX + 0.62, 0.18, 1.5, 0.06, 0.075, 0.12, C.white, o); for (const [a, b, c, r] of [[0, 0, 0.18, 0.09], [0.08, 0.04, 0.12, 0.06], [-0.07, 0.05, 0.13, 0.065], [0.02, 0.0, 0.3, 0.06]]) add(new THREE.IcosahedronGeometry(r, 0), mat(C.leaf), SX + 0.62 + a, 0.18 + b, 1.5 + c, o); box(SX + 0.1, 0.06, 1.5, 0.3, 0.2, 0.09, C.panelD, 'none', o); }

// ---- 床、床頭櫃上的手機＝聯絡 --------------------------------------------------------------------------------
{ const g = piece(0.35); box(0.05, 1.26, 0.06, 1.0, 1.56, 0.12, C.ink, 'none', { g }); box(1.051, 1.3, 0.07, 0.006, 1.48, 0.02, flat(N ? C.mint : LED), 'none', { g, cast: false }); box(0.08, 1.29, 0.18, 0.94, 1.5, 0.15, C.white, 'none', { g }); box(0.05, 1.2, 0, 1.0, 0.06, 0.62, C.inkL, 'none', { g }); box(0.065, 1.78, 0.2, 0.97, 1.025, 0.15, C.greenD, 'none', { g }); box(0.065, 1.72, 0.2, 0.97, 0.16, 0.165, C.greenL, 'none', { g }); box(0.2, 1.34, 0.33, 0.66, 0.3, 0.1, C.paper, 'none', { g }); for (const [x, y] of [[0.08, 2.74], [0.96, 2.74]]) box(x, y, 0, 0.05, 0.05, 0.06, C.ink, 'none', { g }); }
let phone, mail, ph;
{ const g = piece(0.45), o = { g, spot: 'contact' }; box(0.05, 0.72, 0.08, 0.42, 0.42, 0.4, C.panel, 'none', o); box(0.47, 0.73, 0.1, 0.012, 0.4, 0.17, C.white, 'none', { ...o, cast: false }); box(0.47, 0.73, 0.29, 0.012, 0.4, 0.17, C.white, 'none', { ...o, cast: false }); for (const [x, y] of [[0.07, 0.74], [0.4, 0.74], [0.07, 1.07], [0.4, 1.07]]) box(x, y, 0, 0.035, 0.035, 0.08, C.ink, 'none', o);
  cyl(0.27, 0.93, 0.48, 0.13, 0.12, 0.03, C.ink, { ...o, seg: 16 }); phone = group(0.27, 0.93, 0.5, -45, g); const p = { ...o, g: phone }; box(-0.03, -0.05, 0, 0.06, 0.03, 0.16, C.steel, 'none', p); box(-0.085, -0.02, 0.04, 0.17, 0.026, 0.31, C.ink, 'none', p);
  ph = pic(14, 27, (c, v) => { const r = R(c); r(v > 0 ? '#1f6a58' : '#1b4a40', 0, 0, 14, 27); r('#9fe6d0', 5, 1, 4); if (v > 0) { r('#7fe0bd', 2, 8, 10, 7); r('#1f6a58', 3, 9, 1); r('#1f6a58', 4, 10, 1); r('#1f6a58', 5, 11, 4); r('#1f6a58', 9, 10, 1); r('#1f6a58', 10, 9, 1); r('#d0705a', 11, 6, 3, 3); r('#8fe0c6', 3, 19, 8); r('#5fae98', 4, 21, 6); } else { r('#8fe0c6', 3, 7, 3, 3); r('#8fe0c6', 3, 11, 8); r('#5fae98', 3, 13, 6); r('#e8c46a', 3, 20, 3, 3); r('#8fe0c6', 8, 20, 3, 3); } }, 0.148, 0.284, 0, 0.012, 0.195, p);
  mail = group(0.27, 0.93, 1.06, -45, g); pic(20, 14, (c) => { const r = R(c); r('#f3f7f5', 0, 0, 20, 14); r('#5fae98', 0, 0, 20); r('#5fae98', 0, 13, 20); r('#5fae98', 0, 0, 1, 14); r('#5fae98', 19, 0, 1, 14); for (let i = 1; i < 9; i++) { r('#5fae98', i, i, 1, 2); r('#5fae98', 19 - i, i, 1, 2); } r('#5fae98', 9, 8, 2, 2); }, 0.34, 0.24, 0, 0, 0, { ...o, g: mail, ghost: true }); }

// ---- 和室椅和掌機：在地毯前面，玩遊戲的地方 ----------------------------------------------------------------------------
{ const g = piece(0.72); const c = group(2.74, 2.0, 0, 160, g), q = { g: c }; box(-0.3, -0.26, 0, 0.6, 0.56, 0.12, C.mustard, 'none', q); box(-0.27, -0.23, 0.12, 0.54, 0.5, 0.035, 0xdab662, 'none', { ...q, cast: false }); const k = group(0, 0.24, 0.1, 0, c); k.rotation.x = 0.28; box(-0.3, 0, 0, 0.6, 0.11, 0.46, C.mustard, 'none', { g: k }); box(-0.27, -0.016, 0.06, 0.54, 0.018, 0.36, 0xdab662, 'none', { g: k, cast: false });   // 和室椅，坐墊朝我們
  box(2.02, 2.52, 0, 0.42, 0.24, 0.03, C.ink, 'none', { g }); box(2.09, 2.545, 0.03, 0.28, 0.19, 0.006, flat(N ? 0x2d8a70 : 0x5fae98), 'none', { g, cast: false }); box(2.035, 2.6, 0.03, 0.035, 0.035, 0.012, C.white, 'none', { g, cast: false }); box(2.39, 2.6, 0.03, 0.035, 0.035, 0.012, C.red, 'none', { g, cast: false }); }

// ---- 夜晚的燈：直立燈、桌燈條、層架燈條、床底燈，都看得到燈具 -----------------------------------------------------------------
const deskL = lamp(DX + 0.7, 0.75, 1.0, 0x8fe8cc, N ? 1.2 : 0, 0.95), phoneL = lamp(0.5, 1.15, 0.8, 0x8fe8cc, 0, 0.7);
if (N) { lamp(0.45, 0.45, 1.0, 0x8fe8cc, 1.1, 1.5, 6); lamp(1.25, 2.0, 0.06, 0x8fe8cc, 1.1, 0.6); lamp(1.6, 1.2, 1.5, 0xffe9c4, 1.3, 1.3, 7); for (const z of [1.36, 0.9, 0.44]) led2.push(lamp(SX + SW / 2, 0.24, z, 0xffe9c4, 0.9, 0.5)); }

// ---- 反應 ------------------------------------------------------------------------------------------------
const pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2), part = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
const ACT = {
  quests(v) { holo.forEach((h, i) => { const k = pop(part(v, i * 0.2, 0.6 + i * 0.2)); h.position.y = DH + 0.2 + 0.2 * k; h.scale.setScalar(1 + 0.6 * k); cards[i].redraw(part(v, 0.45 + i * 0.2, 0.75 + i * 0.2)); h.rotation.y = Math.PI / 4 + (v < 1 ? Math.PI * 2 * part(v, i * 0.2, 0.6 + i * 0.2) : 0); }); disc.forEach((d) => { d.scale.set(1 + 0.35 * v, 1, 1 + 0.35 * v); }); w.lap.redraw(Math.floor(v * 6)); deskL.intensity = N ? 1.2 + v * 1.3 : 0; },
  status(v) { stat.redraw(v); notes.forEach((n, i) => { n.rotation.x = -0.55 * Math.sin(Math.PI * part(v, 0.25 + i * 0.2, 0.7 + i * 0.2)); }); },
  skills(v) { hero.forEach((h, i) => { const k = part(v, i * 0.22, 0.5 + i * 0.22); h.position.z = 0.19 + 0.16 * pop(k); h.position.y = ZS[i] + 0.05 * Math.sin(Math.PI * k); h.scale.setScalar(1 + 0.1 * pop(k)); }); led.forEach((l, i) => { l.scale.y = v > (2 - i) * 0.22 ? 2 : 1; }); led2.forEach((l, i) => { l.intensity = v > i * 0.22 ? 2 : 1.1; }); },
  contact(v) { ph.redraw(v); phone.rotation.z = v < 0.6 ? 0.16 * Math.sin(v * Math.PI * 14) : 0; const k = pop(part(v, 0.4, 0.95)); mail.visible = k > 0; mail.scale.setScalar(Math.max(0.01, k)); mail.position.y = 0.9 + 0.17 * k; phoneL.intensity = N ? v * 1.4 : 0; },
};
for (const k in ACT) ACT[k](0);
w.setAct(ACT); w.girlTint = 0xb4bcbe; w.dye = w.paper;
w.beat = (n) => { if (!w.SPOTS.quests.on) holo.forEach((h, i) => { h.position.y = DH + 0.2 + (Math.floor(n / 6 + i) % 2) * 0.0127; }); };
w.rise = (v) => { for (const [g, at] of parts) g.scale.y = 0.3 + 0.7 * pop(part(v, at * 0.5, 0.5 + at * 0.5)); };   // 正上方看不出高度，所以平面圖和房間接得起來
w.girl = { home: [1.95, 1.72, 1], entry: [2.35, 2.12, -1], places: { quests: [1.34, 1.36, 1], status: [1.34, 1.36, 1], skills: [3.12, 1.12, -1], contact: [1.22, 1.05, -1] }, around: { at: [1.95, 1.02], r: 0.3, via: [1.75, 1.55] } };
w.below = 'quests';
return w;
}
