// 時鐘裡的場景＝時光屋：以前住過的房間。這面牆、這個時鐘和工作室的在同一個位置，所以指針倒轉、掃過的地方換成以前的房間時，只有時鐘和她沒有變。
// 房間立在一個很大的鐘面上，十二個刻度，一間房間一個亮點。傢俱照指針掃過的順序一件件出現；拖時鐘往回轉就一件件收起來，回到搬進來以前。
// 由產生程式轉出來，不要直接改。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

const RX = 5.4, RY = 2.7, RH = 2.0, TH = 0.09, CLOCK = [0.02, 1.535, 1.66];
export const DIAL = { at: [RX / 2, RY / 2, -0.185], r: 3.32, half: 1.2 };   // 地上的大鐘面：中心、半徑、線的半寬（格）
const pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2), part = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
// 從鐘面正上方開始逆時針轉到這個位置要轉幾圈（畫面上的角度）
const turn = (x, y, z = 0.3) => { const dx = x - RX / 2, dy = y - RY / 2, sx = (dx - dy) * Math.SQRT1_2, sy = (-(dx + dy) * Math.SQRT1_2 / 2 + z * 0.866) * 2; return ((-Math.atan2(sx, sy) / (Math.PI * 2)) % 1 + 1) % 1; };

export function buildPast(kit, { rooms }) {
const { C, NIGHT: N, S, makeWorld, drawTex, flat } = kit;
const PX = S * Math.SQRT1_2, PZ = S * Math.cos(Math.PI / 6), LK = [(0.5 - 0.23) * PX, (0.5 + 0.23) * PX / 2];
const w = makeWorld({ look: [0.5, 0.23, 0], az: 45, el: 30, spots: { timeline: '房間時間軸', hobby: '興趣收藏', wip: '筆電', monitor: '外接螢幕' }, window: N ? false : { y0: 0.1, y1: 0.6, z0: 2.88, z1: 3.53, gain: 0.8 } });   // 白天的太陽從左邊斜斜照到床上和地上，和像素房間一樣
const { mat, box, cyl, add, group, lamp } = w; w.paper = w.grid = N ? 0x2a2422 : 0xb7a48f; w.pencil = N ? 0xd8c4a8 : 0x5a4636; w.fill = 1.3;
w.sun.position.x += 2.2; w.sun.target.position.x += 2.2; w.sun.position.z += 1.1; w.sun.target.position.z += 1.1;   // 房間比工作室長，影子的範圍跟著移到房間中間
w.BOX = [[-(RY + TH) * PX - LK[0], (RX + TH) * PX - LK[0]], [-(RH + 0.03) * PZ - LK[1], (RX + RY) * PX / 2 + 0.18 * PZ - LK[1]]];   // 整間在畫面上的範圍（格，從鏡頭看的那一點算起）
const K = N ? { wall: 0x8f8785, floor: 0xa8977a, base: 0x4a2f20, oak: 0xa8693a, oakD: 0x7a4726, wal: 0x7d4a2c, walD: 0x5a3320, pine: 0xb98750, red: 0x7e3b2a, blue: 0x5a6a88, blueD: 0x3c4a66, pil: 0x7f8ca6, cream: 0xcfc8ba, tan: 0xc39a6a }
  : { wall: 0xb9b0ac, floor: 0xc9b58f, base: 0x4a2f20, oak: 0xb87643, oakD: 0x85502c, wal: 0x8a5433, walD: 0x633a24, pine: 0xcf9d62, red: 0x91452f, blue: 0x66789a, blueD: 0x46567a, pil: 0x9fabc2, cream: 0xf0eadf, tan: 0xd2aa78 };
const parts = [], piece = (x, y, z, ox = 0, oy = 0) => { const g = group(ox, oy, 0); parts.push([g, turn(x, y, z)]); return g; };
const R = (g) => (c, x, y, W, H = 1) => { g.fillStyle = c; g.fillRect(x, y, W, H); };
const pic = (tw, th, f, pw, ph, x, y, z, o = {}) => { const t = drawTex(tw, th, f), p = add(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t, color: o.tint ?? 0xffffff, side: THREE.DoubleSide, alphaTest: 0.5 }), x, y, z, { ...o, cast: false }); p.receiveShadow = false; if (o.ry) p.rotation.y = o.ry; if (o.rx) p.rotation.x = o.rx; return t; };

// ---- 地上的大鐘面：外圈、十二個刻度、年份 ------------------------------------------------------------------------------
const ringC = flat(N ? 0xcdb491 : 0x4c3b2e), years = [];
const dial = group(0, 0, 0); w.dial = dial;
{ const [cx, cy, z] = DIAL.at, r = DIAL.r, o = { cast: false, g: dial }, ring = add(new THREE.RingGeometry(r - 0.016, r + 0.016, 96), ringC, cx, cy, z, o); ring.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 12; i++) { const l = i % 3 ? 0.13 : 0.24, g = group(cx, cy, z - 0.002, i * 30 + 45, dial); box(-0.013, r - 0.04 - l, 0, 0.026, l, 0.003, ringC, 'none', { ...o, g }); }
  rooms.forEach((room, i) => {   // 一間一塊年份牌，躺在圈內、字朝我們；最新的在左前方，舊的往上排
    const u = -1.89 - i * 0.12, v = 1.79 - i * 0.62, g = group(cx + (u + v) * Math.SQRT1_2, cy + (v - u) * Math.SQRT1_2, z + 0.004, -45, dial);
    years.push(pic(23, 9, (c, v) => { const q = R(c), D = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 1, 1], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
      c.clearRect(0, 0, 23, 9); q(v > 0 ? '#2d8a70' : N ? '#cdb491' : '#4c3b2e', 0, 0, 23, 9); const ink = v > 0 ? '#eafff7' : N ? '#2a2422' : '#f3e9da'; [...room.id.replace(/\D/g, '').slice(0, 4)].forEach((d, k) => D[d].forEach((row, yy) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) q(ink, 2 + k * 5 + b, 2 + yy, 1); })); }, 46 / 79.4, 36 / 79.4, 0, 0, 0, { g, rx: -Math.PI / 2 })); }); }

// ---- 牆、地磚、踢腳板、門 ------------------------------------------------------------------------------------------
box(-TH, -TH, -0.07, RX + TH, RY + TH, 0.07, K.floor, 'floor', { cast: false }); box(-TH, -TH, -0.18, RX + TH, RY + TH, 0.11, K.walD, 'none', { cast: false });
{ const o = { cast: false }; box(-TH, -TH, 0, TH, RY + TH, RH, K.wall, 'wall', o); box(0, -TH, 0, RX, TH, RH, K.wall, 'wall', o); box(0, 0, 0, 0.022, RY, 0.08, K.base, 'none', o); box(0, 0, 0, RX, 0.022, 0.08, K.base, 'none', o); box(-TH, -TH, RH, TH, RY + TH, 0.03, K.walD, 'none', o); box(0, -TH, RH, RX, TH, 0.03, K.walD, 'none', o);
  box(0.05, 0, 0, 0.62, 0.035, 1.56, K.base, 'none', o); box(0.1, 0.03, 0, 0.52, 0.02, 1.5, K.walD, 'none', o); for (const [z, h] of [[0.12, 0.58], [0.82, 0.58]]) box(0.17, 0.048, z, 0.38, 0.008, h, K.base, 'none', o); box(0.16, 0.05, 0.76, 0.05, 0.04, 0.03, C.steel, 'none', o);
  box(0.82, 0, 0.98, 0.15, 0.014, 0.22, K.cream, 'none', o); box(0.87, 0.014, 1.06, 0.05, 0.008, 0.04, K.tan, 'none', o); }

// ---- 同一個時鐘 ------------------------------------------------------------------------------------------------
const clock = group(...CLOCK), hand = [];
{ const o = { g: clock, spot: 'timeline', cast: false }, rim = cyl(0, 0, 0, 0.17, 0.17, 0.04, C.ink, { ...o, seg: 20 }); rim.rotation.z = Math.PI / 2; rim.position.set(0.01, 0, 0); const f = cyl(0, 0, 0, 0.148, 0.148, 0.012, C.paper, { ...o, seg: 20 }); f.rotation.z = Math.PI / 2; f.position.set(0.036, 0, 0);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.rotation.x = i * Math.PI / 2; clock.add(g); box(0.043, -0.01, 0.1, 0.004, 0.02, 0.025, C.ink, 'none', { ...o, g }); }
  for (const [l, t] of [[0.075, 0.024], [0.11, 0.016]]) { const g = new THREE.Group(); clock.add(g); box(0.046, -t / 2, -0.01, 0.006, t, l, l < 0.1 ? C.ink : C.green, 'none', { ...o, g }); hand.push(g); } }
let big = 0, spin = 0, whirl = 0; const setClock = () => { hand[0].rotation.x = -1.05 + spin * Math.PI / 6 + whirl * Math.PI * 2; hand[1].rotation.x = 0.6 + (spin + whirl * 3) * Math.PI * 2; clock.position.x = 0.02 + 0.12 * big; clock.scale.setScalar(1 + 0.34 * big); };

// ---- 牆上的便條、掛鉤和背包 ----------------------------------------------------------------------------------------
{ const g = piece(0, 1.16, 1.4), o = { g, cast: false }; pic(9, 13, (c) => { const r = R(c); r('#efe6d2', 0, 1, 9, 12); r('#efe6d2', 0, 0, 2); r('#efe6d2', 4, 0, 2); r('#efe6d2', 8, 0); r('#b8604c', 2, 4, 2, 2); r('#cfa552', 5, 3, 2, 2); r('#b8604c', 4, 7, 2, 2); r('#8c8272', 2, 11, 5); }, 0.2, 0.29, 0.012, 1.17, 1.46, { ...o, ry: Math.PI / 2, tint: N ? 0x6d7480 : 0xffffff }); }
{ const g = piece(0.1, 0.7, 1.0, 0, 0.2), o = { g }; box(0.02, 0.2, 1.24, 0.05, 0.66, 0.03, C.steel, 'none', o); for (let i = 0; i < 5; i++) box(0.05, 0.25 + i * 0.13, 1.2, 0.03, 0.02, 0.05, C.steel, 'none', { ...o, cast: false });
  box(0.03, 0.24, 0.72, 0.16, 0.3, 0.46, C.ink, 'none', o); box(0.19, 0.27, 0.76, 0.05, 0.24, 0.2, C.inkL, 'none', o); box(0.19, 0.27, 1.0, 0.012, 0.24, 0.02, C.steel, 'none', { ...o, cast: false }); box(0.03, 0.6, 0.86, 0.12, 0.2, 0.28, K.tan, 'none', o); box(0.05, 0.65, 1.14, 0.03, 0.1, 0.08, K.oakD, 'none', { ...o, cast: false }); box(0.15, 0.62, 1.03, 0.012, 0.16, 0.04, K.oakD, 'none', { ...o, cast: false }); }

// ---- 書桌、桌上的書架＝興趣收藏 --------------------------------------------------------------------------------------
const DX = 0.108, DY = 1.62, DW = 0.972, DD = 0.756, DH = 0.68, SZ = DH + 0.035, toys = [], shelfL = [];
{ const g = piece(0.45, DY + DW / 2, 0.4, DX), o = { g }; box(0, DY, DH, DD, DW, 0.035, K.oak, 'plank', o); box(0.02, DY + 0.02, 0, DD - 0.05, 0.3, DH, K.oakD, 'none', o); for (let i = 0; i < 4; i++) { box(DD - 0.03, DY + 0.03, 0.05 + i * 0.155, 0.012, 0.28, 0.14, K.oak, 'none', { ...o, cast: false }); box(DD - 0.018, DY + 0.13, 0.12 + i * 0.155, 0.014, 0.08, 0.02, K.base, 'none', { ...o, cast: false }); } box(0.02, DY + DW - 0.05, 0, DD - 0.05, 0.035, DH, K.oakD, 'none', o); box(0.02, DY + 0.3, 0.3, 0.03, DW - 0.34, DH - 0.3, K.oakD, 'none', o); }
{ const g = piece(0.45, DY + DW / 2, 0.4, DX), o = { g, spot: 'hobby' }, SD = 0.24, SH = 0.66, n = 4, cw = (DW - 0.03) / n; box(0, DY, SZ, 0.02, DW, SH, K.walD, 'none', o); for (let i = 0; i <= n; i++) box(0.02, DY + i * cw, SZ, SD - 0.02, 0.03, SH, K.wal, 'none', o); for (const z of [0, SH / 2 - 0.012, SH - 0.03]) box(0.02, DY, SZ + z, SD - 0.02, DW, 0.03, K.wal, 'none', o);
  // 四台模型：身體、頭、腳、肩膀、背後的翼片，顏色各自不同
  const kit = [[0x3c5a8c, 0xf0eadf, 0xd8b24a, 1], [0xf0eadf, 0x4a6ea0, 0xb8604c, 0], [0xf0eadf, 0x4f9068, 0xcfa552, 0], [0xb23f34, 0xf0eadf, 0x2a3231, 0]];
  kit.forEach(([a, b, c, wing], i) => { const q = group(0.14, DY + 0.03 + (i + 0.5) * cw - 0.015, SZ + SH / 2 + 0.02, 0, g), p = { ...o, g: q, cast: false }; toys.push(q); for (const s of [-1, 1]) { box(-0.025, s * 0.03 - 0.018, 0, 0.055, 0.036, 0.09, a, 'none', p); box(-0.03, s * 0.07 - 0.02, 0.1, 0.055, 0.04, 0.08, b, 'none', p); if (wing) box(-0.045, s * 0.075 - 0.012, 0.15, 0.014, 0.05, 0.09, a, 'none', p); } box(-0.03, -0.045, 0.085, 0.06, 0.09, 0.085, a, 'none', p); box(0.03, -0.02, 0.13, 0.01, 0.04, 0.03, c, 'none', p); box(-0.02, -0.025, 0.17, 0.045, 0.05, 0.05, b, 'none', p); box(0.024, -0.035, 0.205, 0.008, 0.07, 0.018, c, 'none', p); box(0.024, -0.016, 0.185, 0.006, 0.032, 0.012, flat(C.mint), 'none', p); });
  const row = (i, l) => { let y = DY + 0.04 + i * cw; for (const [t, h, c] of l) { box(0.05, y, SZ + 0.03, 0.15, t, h, c, 'none', { ...o, cast: false }); y += t + 0.006; } }; row(0, [[0.045, 0.22, C.blue], [0.035, 0.19, K.cream], [0.05, 0.24, C.red], [0.04, 0.2, C.greenD]]); row(1, [[0.17, 0.12, C.ink]]); row(2, [[0.04, 0.2, K.tan], [0.05, 0.23, C.greenD], [0.04, 0.18, C.mustard]]); row(3, [[0.18, 0.15, K.cream]]);
  if (N) for (const y of [0.3, 0.75]) shelfL.push(lamp(DX + 0.36, DY + y * DW, SZ + 0.55, 0xffd9a0, 0.5, 0.42)); }
{ const g = piece(0.45, DY + DW / 2, 0.4, DX), o = { g }; cyl(0.6, DY + 0.82, SZ, 0.075, 0.07, 0.025, C.ink, o); cyl(0.6, DY + 0.82, SZ + 0.02, 0.016, 0.016, 0.24, C.ink, o); cyl(0.6, DY + 0.82, SZ + 0.24, 0.12, 0.075, 0.1, N ? flat(0xffd89a) : K.cream, { ...o, cast: false }); }   // 檯燈

// ---- 筆電：碰到就跑起正在做的像素遊戲，方塊地圖從螢幕前面冒出來 -------------------------------------------------------------------
let lap; const tiles = [];
{ const g = piece(0.45, DY + DW / 2, 0.4, DX), o = { g, spot: 'wip' }, L = group(0.42, DY + 0.38, SZ, 0, g), q = { ...o, g: L }; box(-0.1, -0.2, 0, 0.25, 0.4, 0.022, C.inkL, 'none', q); for (let i = 0; i < 3; i++) box(-0.05 + i * 0.05, -0.17, 0.022, 0.034, 0.34, 0.005, C.ink, 'none', { ...q, cast: false });
  const lid = group(-0.1, 0, 0.02, 0, L); lid.rotation.z = 0.2; box(-0.016, -0.2, 0, 0.016, 0.4, 0.27, C.inkL, 'none', { ...q, g: lid });
  lap = pic(26, 17, (c, v) => { const r = R(c); if (v < 0.3) { r('#123a33', 0, 0, 26, 17); for (let i = 0; i < 6; i++) r(['#8fe0c6', '#e8c46a', '#5fae98'][i % 3], 2 + (i % 3) * 2, 2 + i * 2, [9, 14, 11, 16, 8, 12][i]); } else { r('#7fb7d0', 0, 0, 26, 17); r('#f3f7f5', 4, 3, 6, 2); r('#f3f7f5', 17, 5, 5); r('#4f9068', 0, 12, 26, 5); r('#85502c', 0, 14, 26, 3); r('#cfa552', 16, 9, 4); r('#4f9068', 3, 9, 3, 3); r('#e8c46a', 21, 8, 1, 4); r('#b8604c', 22, 8, 2, 2); const x = 7 + Math.floor((v - 0.3) * 14); r('#d8dce4', x, 9, 2); r('#2b7a66', x, 10, 2, 2); } }, 0.37, 0.24, 0.003, 0, 0.135, { ...q, g: lid, ry: Math.PI / 2 });
  for (const [i, y] of [0.17, 0, -0.17].entries()) { const t = group(0.16, y, 0, 0, L), p = { ...q, g: t, cast: false }; tiles.push([t, i * 0.09]); box(-0.055, -0.055, 0, 0.11, 0.11, 0.05, K.oakD, 'none', p); box(-0.055, -0.055, 0.05, 0.11, 0.11, 0.028, C.leaf, 'none', p); if (i === 1) box(-0.02, -0.02, 0.15, 0.04, 0.04, 0.04, flat(C.mustard), 'none', p); if (i === 2) { box(-0.01, -0.01, 0.078, 0.02, 0.02, 0.2, C.white, 'none', p); box(-0.005, 0.01, 0.2, 0.012, 0.1, 0.07, C.red, 'none', p); } } }   // 三階、一枚金幣、終點的旗子
{ const g = piece(1.53, 2.2, 0.4), c = group(1.53, 2.17, 0, 90, g), q = { g: c }; for (const [x, y] of [[-0.15, -0.16], [-0.15, 0.13], [0.13, -0.16], [0.13, 0.13]]) box(x, y, 0, 0.035, 0.035, 0.36, K.red, 'none', q); box(-0.17, -0.18, 0.34, 0.35, 0.36, 0.045, K.red, 'none', q); box(-0.13, -0.14, 0.385, 0.26, 0.28, 0.02, C.steel, 'none', { ...q, cast: false }); box(0.135, -0.18, 0.38, 0.035, 0.035, 0.32, K.red, 'none', q); box(0.135, 0.145, 0.38, 0.035, 0.035, 0.32, K.red, 'none', q); box(0.14, -0.18, 0.56, 0.028, 0.36, 0.14, K.red, 'none', q); }   // 椅子

// ---- 白色推車＝外接螢幕、鍵盤、滑鼠 ------------------------------------------------------------------------------------
const TX = 0.972, TY = 1.296, TW = 1.08, TD = 0.432, TZ = 0.46, keys = []; let mon, monG, monL;
{ const g = piece(TX + TW / 2, TY + TD / 2, 0.6), o = { g, spot: 'monitor' }; box(TX, TY, 0.04, TW, TD, TZ - 0.04, K.cream, 'none', o); box(TX + 0.02, TY + TD, 0.24, TW - 0.04, 0.006, 0.014, C.steel, 'none', { ...o, cast: false }); for (const [x, y] of [[0.03, 0.03], [TW - 0.08, 0.03], [0.03, TD - 0.08], [TW - 0.08, TD - 0.08]]) box(TX + x, TY + y, 0, 0.05, 0.05, 0.04, C.ink, 'none', o); box(TX + 0.12, TY + 0.2, TZ, 0.86, 0.2, 0.008, 0xe3b3b4, 'none', { ...o, cast: false });
  box(TX + 0.16, TY + 0.24, TZ + 0.008, 0.5, 0.13, 0.025, C.ink, 'none', o); for (let i = 0; i < 8; i++) { const m = flat(C.steel); keys.push(m); box(TX + 0.175 + i * 0.06, TY + 0.255, TZ + 0.033, 0.05, 0.1, 0.006, m, 'none', { ...o, cast: false }); } box(TX + 0.8, TY + 0.26, TZ + 0.008, 0.06, 0.1, 0.03, C.ink, 'none', o); box(TX + 0.82, TY + 0.27, TZ + 0.038, 0.02, 0.03, 0.006, flat(C.mint), 'none', { ...o, cast: false });
  cyl(TX + 0.09, TY + 0.1, TZ, 0.035, 0.035, 0.19, K.cream, o); cyl(TX + 0.09, TY + 0.1, TZ + 0.19, 0.022, 0.022, 0.03, C.steel, { ...o, cast: false }); box(TX + 0.85, TY + 0.05, TZ, 0.17, 0.11, 0.08, C.white, 'none', o); box(TX + 0.91, TY + 0.09, TZ + 0.08, 0.05, 0.03, 0.04, K.cream, 'none', { ...o, cast: false });   // 水瓶、面紙盒
  monG = group(TX + 0.47, TY + 0.1, TZ, 0, g); const q = { ...o, g: monG }; box(-0.12, -0.07, 0, 0.24, 0.14, 0.018, C.ink, 'none', q); box(-0.025, -0.035, 0, 0.05, 0.03, 0.2, C.ink, 'none', q); box(-0.3, -0.02, 0.13, 0.6, 0.035, 0.37, C.ink, 'none', q);
  mon = pic(38, 23, (c, v) => { const r = R(c); r('#123a33', 0, 0, 38, 23); if (v < 0.25) { for (let i = 0; i < 5; i++) r(['#8fe0c6', '#5fae98', '#e8c46a'][i % 3], 3 + (i % 2) * 4, 3 + i * 4, [18, 12, 22, 15, 9][i], 2); } else { r('#1b2436', 0, 0, 38, 23); r('#2b3a55', 0, 0, 9, 23); for (let i = 0; i < 3; i++) r(i ? '#66789a' : '#7fe0bd', 2, 2 + i * 7, 5, 5); const n = Math.floor((v - 0.25) * 5.4); for (let i = 0; i < Math.min(3, n); i++) { r('#7fe0bd', 12, 3 + i * 6, 4, 4); r('#dfe8f4', 18, 3 + i * 6, [12, 9, 14][i]); r('#8fa3c4', 18, 5 + i * 6, [15, 13, 8][i]); } if (n > 2) { r('#4fd08a', 15, 6, 2, 2); r('#4fd08a', 30, 18, 4, 3); } } }, 0.56, 0.335, 0, 0.0165, 0.315, q);
  monL = lamp(TX + 0.47, TY + 0.42, 0.9, 0xa9d6f0, 0, 1.0); }

// ---- 鐵架、白色抽屜櫃、高櫃 ------------------------------------------------------------------------------------------
{ const g = piece(2.67, 0.25, 0.8), o = { g }, X = 2.106, W = 1.134, D = 0.486; for (const x of [X, X + W - 0.03]) for (const y of [0.02, D - 0.03]) box(x, y, 0, 0.03, 0.03, 1.34, C.steel, 'none', o); [0.06, 0.48, 0.9, 1.3].forEach((z) => box(X, 0.02, z, W, D, 0.025, C.steel, 'none', o));
  [[0x2c3a58, K.wal], [C.ink, 0x5b6340], [K.cream, K.tan]].forEach(([a, b], i) => { box(X + 0.05, 0.05, 0.085 + i * 0.42, 0.5, 0.41, 0.3, a, 'none', o); box(X + 0.59, 0.05, 0.085 + i * 0.42, 0.49, 0.41, 0.26, b, 'none', o); }); box(X + 0.05, 0.05, 1.325, 0.87, 0.42, 0.11, K.tan, 'none', o); box(X + 0.07, 0.08, 1.435, 0.8, 0.35, 0.07, K.cream, 'none', o); }
{ const g = piece(3.64, 0.22, 0.4), o = { g }, X = 3.348; box(X, 0.02, 0, 0.594, 0.412, 0.76, K.cream, 'none', o); for (let i = 0; i < 4; i++) { box(X + 0.02, 0.432, 0.04 + i * 0.18, 0.554, 0.01, 0.16, C.white, 'none', { ...o, cast: false }); box(X + 0.272, 0.442, 0.11 + i * 0.18, 0.05, 0.016, 0.03, 0xd98f92, 'none', { ...o, cast: false }); } }
{ const g = piece(4.72, 0.3, 0.6), o = { g }, X = 4.05, W = 1.335, D = 0.574; box(X, 0.02, 0.05, W, D, 1.14, K.wal, 'none', o); box(X - 0.015, 0.01, 1.19, W + 0.03, D + 0.03, 0.035, K.walD, 'none', o); box(X, 0.02, 0, W, D - 0.02, 0.05, K.base, 'none', o); for (let i = 0; i < 3; i++) { box(X + 0.03, D + 0.02, 0.08 + i * 0.2, W - 0.06, 0.01, 0.18, K.walD, 'none', { ...o, cast: false }); box(X + W / 2 - 0.15, D + 0.03, 0.16 + i * 0.2, 0.3, 0.012, 0.02, K.base, 'none', { ...o, cast: false }); } for (const x of [X + 0.03, X + W / 2 + 0.01]) box(x, D + 0.02, 0.7, W / 2 - 0.04, 0.01, 0.46, K.walD, 'none', { ...o, cast: false }); for (const x of [-0.05, 0.03]) box(X + W / 2 + x, D + 0.03, 0.88, 0.02, 0.016, 0.1, C.steel, 'none', { ...o, cast: false }); }

// ---- 床、床頭櫃 ------------------------------------------------------------------------------------------------
{ const g = piece(3.89, 2.05, 0.3), o = { g }, X = 2.538, Y = 1.458, W = 2.7, D = 1.188; box(X, Y, 0, W, D, 0.2, K.pine, 'plank', o); box(X + W - 0.08, Y, 0.2, 0.08, D, 0.32, K.pine, 'none', o); box(X - 0.02, Y, 0, 0.05, D, 0.3, K.pine, 'none', o); box(X + 0.03, Y + 0.04, 0.2, W - 0.08, D - 0.08, 0.14, K.cream, 'none', o); box(X + 0.03, Y + 0.025, 0.22, W - 0.5, D - 0.05, 0.14, K.blue, 'none', o); for (let i = 1; i < 9; i++) box(X + 0.03 + i * 0.25, Y + 0.022, 0.22, 0.028, D - 0.044, 0.1425, K.blueD, 'none', { ...o, cast: false }); for (let i = 1; i < 5; i++) box(X + 0.028, Y + 0.02 + i * 0.23, 0.22, W - 0.495, 0.028, 0.1425, K.blueD, 'none', { ...o, cast: false }); box(X + 0.03, Y + 0.02, 0.22, 0.44, D - 0.04, 0.2, K.pil, 'none', o); box(X + W - 0.5, Y + 0.17, 0.34, 0.38, D - 0.34, 0.09, K.pil, 'none', o); }
{ const g = piece(5.07, 1.25, 0.4), o = { g }, X = 4.752, Y = 1.026; box(X, Y, 0.03, 0.63, 0.42, 0.4, K.red, 'none', o); for (let i = 0; i < 2; i++) { box(X + 0.02, Y + 0.42, 0.06 + i * 0.18, 0.59, 0.01, 0.16, K.walD, 'none', { ...o, cast: false }); box(X + 0.28, Y + 0.43, 0.13 + i * 0.18, 0.06, 0.014, 0.02, K.base, 'none', { ...o, cast: false }); } box(X + 0.36, Y + 0.14, 0.43, 0.14, 0.14, 0.03, C.ink, 'none', o); box(X + 0.35, Y + 0.13, 0.46, 0.16, 0.16, 0.13, N ? flat(0xffd89a) : K.cream, 'none', { ...o, cast: false }); }

// ---- 夜晚的燈：檯燈、床頭小夜燈、螢幕 ------------------------------------------------------------------------------------
const wipL = lamp(DX + 0.77, DY + 0.38, 0.95, 0x8fe8cc, 0, 0.8);
if (N) { lamp(DX + 0.62, DY + 0.76, 1.02, 0xffcf8a, 2.2, 1.25, true); lamp(DX + 0.56, DY + 0.74, 1.0, 0xffcf8a, 0.8, 0.75); lamp(5.18, 1.24, 0.78, 0xffcf8a, 1.7, 1.15); }

// ---- 反應 ------------------------------------------------------------------------------------------------
const RGB = [0xd0705a, 0xe8a24a, 0xe8c46a, 0x7fe0bd, 0x5fc7c4, 0x7fb7d0, 0x9a8fd8, 0xd98fb4].map((c) => new THREE.Color(c)), GREY = new THREE.Color(C.steel);
const ACT = {
  timeline(v) { big = pop(v); whirl = 1 - (1 - v) ** 3; setClock(); years.forEach((t) => t.redraw(v > 0.4 ? 1 : 0)); },
  hobby(v) { toys.forEach((t, i) => { const k = part(v, i * 0.14, 0.45 + i * 0.14); t.position.x = 0.14 + 0.2 * pop(k); t.position.y = SZ + 0.35 + 0.1 * Math.sin(Math.PI * k) + 0.02 * pop(k); t.scale.setScalar(1 + 0.5 * pop(k)); t.rotation.y = k < 1 ? Math.PI * 2 * k : 0; }); shelfL.forEach((l, i) => { l.intensity = 0.5 + v * 0.9; }); },
  wip(v) { lap.redraw(v); tiles.forEach(([t, z], i) => { const k = pop(part(v, 0.3 + i * 0.16, 0.62 + i * 0.16)); t.visible = k > 0; t.position.y = 0.08 + (z + 0.06) * k; t.scale.setScalar(Math.max(0.01, k)); }); wipL.intensity = v * (N ? 1.6 : 0.5); },
  monitor(v) { mon.redraw(v); monG.scale.setScalar(1 + 0.14 * pop(v)); keys.forEach((m, i) => { m.color.copy(v > i * 0.1 ? RGB[(i + Math.floor(v * 12)) % 8] : GREY); }); monL.intensity = (N ? 0.6 : 0) + v * (N ? 1.4 : 0.5); },
};
for (const k in ACT) ACT[k](0);
w.setAct(ACT);
const END = 1.32;
w.rise = (v) => { for (const [g, at] of parts) { const k = v >= END ? 1 : pop(part(v, at, at + 0.3)); g.visible = k > 0; g.scale.y = Math.max(0.01, k); } }; w.END = END;
// 拖時鐘：turns＝往回轉了幾圈（0～1）。轉滿一圈，傢俱全部收掉，剩下空房間
w.rewind = (turns) => { spin = turns; setClock(); w.rise((1 - turns) * END); };
w.big = (v) => { big = pop(v); setClock(); };
w.girlTint = 0xb9b2aa; w.dye = w.paper; w.girl = { home: [1.75, 0.72, 1], entry: [0.75, 1.55, -1], places: { timeline: [0.62, 1.1, -1], hobby: [0.62, 1.1, -1], wip: [0.62, 1.1, -1], monitor: [2.25, 1.05, -1] } };
return w;
}
