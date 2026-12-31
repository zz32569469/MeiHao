// 工作室：五個可以點的物件。畫布、設計稿、電腦螢幕上的畫、書架那本日誌的書頁，就是各自場景的即時畫面。由產生程式轉出來，不要直接改。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

export function buildRoom(kit, { townPainting, planSheet, monitor, bookPages }) {
const { C, LED, NIGHT, S, makeWorld, drawTex, flat, painted } = kit;
const RX = 3.6, RY = 3.05, RH = 2.0;
const w = makeWorld({ look: [0.5, 0.23, 0], az: 45, el: 30, spots: { alice: 'ALICe', works: '作品集', blog: '冒險日誌', room: '時光屋', about: '關於我' }, window: true });
const { scene, SPOTS, WIN, mat, add, box, cyl, group, lamp, blocked } = w;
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
const mon = group(DX + 0.88, 0.25, DH, 4);
box(-0.1, -0.08, 0, 0.2, 0.18, 0.02, C.ink, 'none', { g: mon, spot: 'alice' }); box(-0.025, -0.05, 0.02, 0.05, 0.04, 0.14, C.ink, 'none', { g: mon, spot: 'alice' });
box(-0.36, -0.03, 0.13, 0.72, 0.03, 0.42, C.ink, 'none', { g: mon, spot: 'alice' });
const screen = add(new THREE.PlaneGeometry(0.695, 0.395), new THREE.MeshBasicMaterial({ map: monitor.tex }), 0, 0.004, 0.34, { g: mon, spot: 'alice', cast: false }); screen.receiveShadow = false;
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
const chair = group(1.66, 1.02, 0, 16);
{ const g = chair; cyl(0, 0, 0.42, 0.21, 0.21, 0.07, C.greenD, { g }); cyl(0, 0, 0.1, 0.025, 0.025, 0.32, C.ink, { g }); for (let i = 0; i < 5; i++) { const a = group(0, 0, 0.05, i * 72, g); box(0, -0.018, 0, 0.23, 0.036, 0.04, C.ink, 'none', { g: a }); box(0.2, -0.025, -0.05, 0.05, 0.05, 0.05, C.ink, 'none', { g: a }); }
  box(-0.17, 0.18, 0.56, 0.34, 0.05, 0.32, C.greenD, 'none', { g }); box(-0.02, 0.2, 0.44, 0.04, 0.03, 0.16, C.ink, 'none', { g }); }

// ---- 牆上釘著的藍圖 = 關於我（右牆，桌子右邊）；畫的就是那間房間的平面圖-----------------------------------------------------------------
const PX = 2.42, PZ = 0.94, PW = 0.94, PH = 0.72, PLANPIC = { w: 0.76, h: 0.575 };
box(PX, 0, PZ, PW, 0.03, PH, C.ink, 'none', { spot: 'about' }); box(PX + 0.02, 0.028, PZ + 0.02, PW - 0.04, 0.008, PH - 0.04, C.inkL, 'peg', { spot: 'about', cast: false });
const sheetG = group(PX + PW / 2, 0.042, PZ + PH - 0.05); const plan = add(new THREE.PlaneGeometry(PLANPIC.w, PLANPIC.h), new THREE.MeshBasicMaterial({ map: planSheet.tex }), 0, 0.004, -0.3, { g: sheetG, spot: 'about', cast: false }); plan.receiveShadow = false;
for (const s of [-1, 1]) box(s * 0.33 - 0.03, 0.004, -0.035, 0.06, 0.022, 0.04, C.white, 'none', { g: sheetG, spot: 'about', cast: false });   // 兩個夾子
const pen = group(0, 0.035, 0, 0, sheetG); { const o = { g: pen, spot: 'about', cast: false }, b = box(-0.016, 0, 0.03, 0.032, 0.032, 0.26, C.mustard, 'none', o); box(-0.01, 0.006, 0, 0.02, 0.02, 0.035, C.ink, 'none', o); box(-0.016, 0, 0.29, 0.032, 0.032, 0.04, C.red, 'none', o); pen.rotation.z = -0.6; }
// 板子上面的軌道燈：一條黑軌、兩顆燈頭照名片
box(PX + 0.08, 0, PZ + PH + 0.17, PW - 0.16, 0.05, 0.03, C.ink, 'none', { cast: false });
for (const x of [0.28, 0.58]) { const g = group(PX + x, 0.1, PZ + PH + 0.12); const c = cyl(0, 0, -0.05, 0.045, 0.035, 0.1, C.ink, { g, cast: false }); c.rotation.x = 0.5; const l = cyl(0, 0, -0.065, 0.036, 0.036, 0.02, flat(LED), { g, cast: false }); l.position.set(0, -0.052, -0.028); l.rotation.x = 0.5; }
// 板子下面的矮櫃：喇叭、紙捲
box(2.52, 0.03, 0.1, 0.82, 0.4, 0.42, C.panel); for (const x of [2.53, 2.935]) box(x, 0.43, 0.11, 0.395, 0.012, 0.4, C.white, 'none', { cast: false }); box(2.52, 0.43, 0.4, 0.82, 0.018, 0.018, C.ink, 'none', { cast: false }); for (const x of [2.55, 3.27]) for (const y of [0.05, 0.36]) box(x, y, 0, 0.035, 0.035, 0.1, C.ink);
box(2.62, 0.12, 0.52, 0.17, 0.17, 0.26, C.ink); for (const [z, r] of [[0.6, 0.055], [0.71, 0.03]]) cyl(2.705, 0.292, z, r, r, 0.01, C.steel, { cast: false }).rotation.x = Math.PI / 2;
cyl(3.12, 0.2, 0.52, 0.07, 0.07, 0.17, C.green); for (const [a, b, r] of [[0.02, 0, 0.2], [-0.03, 0.02, -0.15], [0, -0.03, 0.05]]) { const c = cyl(3.12 + a, 0.2 + b, 0.56, 0.018, 0.018, 0.34, C.paper); c.rotation.z = -r; }

// ---- 黑金屬畫架上的繪圖螢幕 = 作品集（右前方，面向我們）---------------------------------------------------------------------------
const paint = townPainting;   // 平常畫到一半，碰到就畫完；進場時換成小鎮的即時畫面
const easel = group(2.95, 1.72, 0, -14);   // 面向房間中間，留一點側面，和房間同一個透視
{ const o = { g: easel, spot: 'works' }; for (const s of [-1, 1]) { const l = box(-0.015, -0.015, 0, 0.03, 0.03, 1.5, C.ink, 'none', o); l.position.set(s * 0.26, 0.74, -0.03); l.rotation.z = s * 0.13; } const b = box(-0.015, -0.015, 0, 0.03, 0.03, 1.42, C.ink, 'none', o); b.position.set(0, 0.69, -0.24); b.rotation.x = 0.32;
  box(-0.4, 0.02, 0.61, 0.8, 0.08, 0.025, C.inkL, 'none', o); box(-0.05, 0.02, 1.33, 0.1, 0.05, 0.03, C.inkL, 'none', o); }
const PIC = { w: 0.73, h: 0.61 }, canvasG = group(0, 0.09, 0.64, 0, easel); canvasG.rotation.x = -0.1;
box(-0.41, -0.025, 0, 0.82, 0.03, 0.66, C.ink, 'none', { g: canvasG, spot: 'works' }); box(0.425, -0.02, 0.2, 0.022, 0.022, 0.3, C.white, 'none', { g: canvasG, spot: 'works', cast: false }); box(0.425, -0.02, 0.47, 0.022, 0.024, 0.04, flat(C.mint), 'none', { g: canvasG, spot: 'works', cast: false }); const picture = add(new THREE.PlaneGeometry(PIC.w, PIC.h), new THREE.MeshBasicMaterial({ map: paint.tex }), 0, 0.008, 0.33, { g: canvasG, spot: 'works', cast: false }); picture.receiveShadow = false;
// 畫具小推車：兩層白盤、黑腳、輪子；筆筒和顏料
{ const g = group(3.35, 1.42, 0, 14); for (const x of [-0.17, 0.145]) for (const y of [-0.13, 0.105]) box(x, y, 0.03, 0.025, 0.025, 0.5, C.ink, 'none', { g }); for (const z of [0.12, 0.42]) { box(-0.17, -0.13, z, 0.34, 0.26, 0.02, C.panel, 'none', { g }); box(-0.17, 0.115, z, 0.34, 0.015, 0.06, C.white, 'none', { g }); box(0.155, -0.13, z, 0.015, 0.26, 0.06, C.white, 'none', { g }); } for (const x of [-0.16, 0.155]) for (const y of [-0.12, 0.115]) cyl(x, y, 0, 0.022, 0.022, 0.03, C.ink, { g });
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
const openBook = group(0.52, BY + 0.5, 1.4, -45), tilt = group(0, 0, 0, 0, openBook), coverL = group(0, 0, 0, 0, tilt); tilt.rotation.x = -0.25;   // 攤開的兩頁就是立體書場景從正上方看的畫面；翻開時分成左右兩片
const pageMat = painted(new THREE.MeshBasicMaterial({ map: bookPages.tex })), leaf = (w, u0, u1, x, g) => { const q = new THREE.PlaneGeometry(w, 0.34), uv = q.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, u0 + (u1 - u0) * uv.getX(i)); const p = add(q, pageMat, x, 0, 0, { g, spot: 'blog', cast: false }); p.receiveShadow = false; return p; };
const pages = add(new THREE.PlaneGeometry(0.56, 0.34), new THREE.MeshBasicMaterial({ map: bookPages.tex }), 0, 0, 0, { g: tilt, spot: 'blog', cast: false }), halfR = leaf(0.28, 0.5, 1, 0.14, tilt), halfL = leaf(0.28, 0, 0.5, -0.14, coverL); pages.receiveShadow = false;
const cover = box(-0.285, 0.004, -0.175, 0.285, 0.014, 0.35, C.green, 'none', { g: coverL, spot: 'blog', cast: false }), badge = box(-0.2, -0.004, -0.02, 0.11, 0.008, 0.09, C.mustard, 'none', { g: coverL, spot: 'blog', cast: false });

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

// ---- 每個物件的反應：v 由 0 到 1，每秒 12 格 --------------------------------------------------------------------------
const ease = (v) => 1 - (1 - v) ** 3, pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2);
const part = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a))); let clockT = 0;
const ACT = {
  alice(v) { monitor.redraw(v); scr2.redraw(v); pcLed.visible = v <= 0 || v >= 1 || Math.floor(v * 9) % 2 === 0; mon.scale.setScalar(1 + 0.06 * pop(v)); monLight.intensity = (NIGHT ? 0.8 : 0) + v * (NIGHT ? 2.0 : 1.2); },
  works(v) { paint.redraw(v); canvasG.position.y = 0.64 + 0.07 * Math.sin(Math.PI * Math.min(1, v * 2)); canvasG.rotation.z = 0.05 * Math.sin(v * Math.PI * 3) * (1 - v); },
  blog(v) { shelfLed.forEach((l, i) => { const on = v * 5 > 4 - i; l.scale.y = on && v > 0 ? 2.2 : 1; }); shelfLight.forEach((l, i) => { l.intensity = v * 5 > i + 1 ? 2.1 : 1.1; }); const a = Math.min(1, v / 0.45), b = Math.max(0, (v - 0.4) / 0.6); diaryIn.position.x = 0.3 * ease(a); diaryIn.visible = b <= 0; openBook.visible = b > 0; openBook.position.x = 0.42 + 0.1 * ease(Math.min(1, b * 1.6)); const flat = b >= 1, o = ease(Math.max(0, (b - 0.12) / 0.88)); pages.visible = flat; halfR.visible = coverL.visible = !flat; coverL.rotation.y = Math.PI * (1 - o); coverL.position.z = 0.006 * (1 - o); },
  room(v) { const k = ease(v); clockT = v; hand[0].rotation.x = -1.05 + k * Math.PI * 2; hand[1].rotation.x = 0.6 + k * Math.PI * 6; clock.position.x = 0.02 + 0.12 * pop(v); clock.scale.setScalar(1 + 0.34 * pop(v)); photos.forEach((t) => t.redraw(v <= 0 ? 0 : v < 0.5 ? 1 : 2)); },
  about(v) { planSheet.redraw(v); const k = part(v, 0.08, 0.92), up = Math.sin(Math.PI * Math.min(1, v * 1.02)); pen.position.set(v <= 0 || v >= 1 ? 0.24 : -0.3 + 0.6 * k, v <= 0 || v >= 1 ? -0.5 : -0.3 + 0.2 * Math.sin(k * Math.PI * 7), 0.035 + 0.05 * up); sheetG.rotation.x = -0.05 * up; },   // 筆把剩下的線畫完；做完回到原位，轉場才接得上
};
for (const k in ACT) ACT[k](0);
w.setAct(ACT);
w.girl = { home: [1.27, 1.72, 1], places: { alice: [1.15, 1.3, 1], works: [1.72, 1.45, 1], blog: [0.95, 2.3, -1], room: [0.75, 1.55, -1], about: [3.0, 0.9, 1] }, around: { at: [1.66, 1.02], r: 0.34, via: [1.9, 1.45] } };
// 走近的時候把擋在前面的收掉：藍圖＝畫架縮小；螢幕＝椅子滑開。她先走進去（變成那一頭的顏色）
const DYE = { about: NIGHT ? 0x17303c : 0x356a86, alice: 0xcff7e8, blog: NIGHT ? 0xb9ae97 : 0xf6efdd }; w.clear = (v, id) => { if (DYE[id]) w.uDye?.value.set(DYE[id]); chair.position.x = 1.66 + (id === 'alice' ? 0.62 * v : 0); if (id === 'alice') v = Math.min(1, v * 1.6); easel.visible = v < 1; easel.scale.setScalar(Math.max(0.01, 1 - v * v)); if (w.uShow) { w.uShow.value = 1 - v; w.showGirl(v < 1); } };
return Object.assign(w, { picture, PIC, plan, PLANPIC, screen, pages });
}
