// 書架上那本日誌的裡面＝冒險日誌：一本攤開的立體書，書頁上畫著地圖，紙做的山、樹和路標從頁面折起來。
// 一篇文章是路上的一站，由左到右、由舊到新，最新的那一站亮著；再過去還沒走到，只有鉛筆畫的虛線。
// 紙片都是一層一層的厚紙板，邊上留一圈白；全部往前折平就是一本合得起來的書。
// 由產生程式轉出來，不要直接改。
/* eslint-disable @typescript-eslint/no-unused-vars */
import * as THREE from "three";

const FX = 3.9, FY = 2.37, MID = FX / 2;
export const PAGE = { az: 0, el: 89.6, look: new THREE.Vector3(FX / 2, 0, FY / 2), w: FX };   // 房間裡那本書的樣子：從正上方看攤開的兩頁
// 幾篇文章就用哪一組位置；最新的都在右邊山腳下
const SLOTS = { 1: [[2.95, 0.95]], 2: [[1.14, 1.04], [2.98, 0.95]], 3: [[0.86, 1.06], [1.96, 1.0], [2.98, 0.95]] };
const KIND = { 'ai-prompt-library': 'styles', 'pixel-redesign': 'town' };   // 有自己樣子的文章；其他的輪流用帳篷和燈塔
// posts：文章的 slug，新的在前；最多放三站，其他的在〈全部文章〉裡

export function buildBook(kit, { posts = ['ai-prompt-library', 'pixel-redesign'], names = {} } = {}) {
const { C, NIGHT: N, S, makeWorld, drawTex, flat } = kit;
const shown = posts.slice(0, 3).reverse(), slots = SLOTS[shown.length] ?? [];
const w = makeWorld({ look: [FX / 2 + 0.1, FY / 2 + 0.1, 0.36], az: 45, el: 30, spots: { ...Object.fromEntries(shown.map((k) => [k, names[k] ?? k])), all: '全部文章' } });
const { mat, box, cyl, add, group, lamp } = w; w.paper = N ? 0x1b2a2c : 0x4c726d; w.grid = N ? 0x263a3b : 0x5d837d; w.pencil = 0xf3e6c8; w.cell = 0.34; w.fill = 1;
const R = (g) => (c, x, y, W, H = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), W, H); }, rnd = (i) => { const x = Math.sin(i * 91.7) * 4375.5; return x - Math.floor(x); };
const clamp = (v) => Math.max(0, Math.min(1, v)), part = (v, a, b) => clamp((v - a) / (b - a)), pop = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2);
const PAPER = 0xf6efdd, EDGE = 0xfffaf0, INK = 0x5a4632;

// ---- 路：起點的路標 → 每一站 → 還沒走到的地方 --------------------------------------------------------------------------
const START = [0.56, 1.72], END = [3.66, 1.5], stops = [START, ...slots.map(([x, y]) => [x, y + 0.2])], road = [];   // road：[x, y, 屬於第幾段]
{ const all = [...stops, END], at = (i) => all[Math.max(0, Math.min(all.length - 1, i))], q = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); let left = 0.1, last = null;
  for (let s = 0; s < all.length - 1; s++) for (let i = 0; i <= 80; i++) { const p = [0, 1].map((k) => q(at(s - 1)[k], at(s)[k], at(s + 1)[k], at(s + 2)[k], i / 80)), d = last ? Math.hypot(p[0] - last[0], p[1] - last[1]) : 0; left -= d; if (left <= 0) { road.push([...p, s, Math.atan2(p[1] - last[1], p[0] - last[0])]); left += 0.13; } last = p; } }

// ---- 書：綠封面、兩疊書頁、紅書籤；頁面上的地圖 ----------------------------------------------------------------------------
box(0, 0, -0.17, FX, FY, 0.045, C.green, 'none'); box(0.03, 0.03, -0.125, FX - 0.06, FY - 0.06, 0.006, C.greenD, 'none', { cast: false });
for (const [x, W] of [[0.08, MID - 0.09], [MID + 0.01, MID - 0.09]]) for (let i = 0; i < 4; i++) box(x + (x < 1 ? 0.012 * (3 - i) - 0.03 : 0), 0.07, -0.12 + i * 0.027, W + 0.03 - 0.012 * (3 - i), FY - 0.14, 0.024, i % 2 ? PAPER : 0xdccfb2, 'none');
box(MID - 0.012, 0.07, -0.012, 0.024, FY - 0.14, 0.008, 0xcdbd9b, 'none', { cast: false });
box(MID - 0.05, FY - 0.02, -0.12, 0.1, 0.3, 0.012, C.red, 'none'); box(MID - 0.05, 0, -0.045, 0.1, 0.075, 0.03, C.red, 'none', { cast: false });
const PW = FX - 0.16, PH = FY - 0.14, TW = 148, TH = 88, tx = (x) => (x - 0.08) / PW * TW, ty = (y) => (y - 0.07) / PH * TH;
const map = drawTex(TW, TH, (g) => { const r = R(g), D = { base: '#f6efdd', dot: '#e9dec4', land: '#cbdcae', land2: '#b6cd9a', sea: '#b5d8de', wave: '#8fbfca', sand: '#ecd9a8', pen: '#b9a582' }; r(D.base, 0, 0, TW, TH);
  const edge = (x) => 17 + 5 * Math.sin(x / 13) + 3 * Math.sin(x / 5.3 + 1), shore = (x) => 88 - Math.max(0, (x - 74) * 0.52) - 3 * Math.sin(x / 6) + (x < 74 ? 20 : 0);
  for (let x = 3; x < TW - 3; x++) for (let y = 3; y < TH - 3; y++) { const low = Math.abs(x - 74) < 2; if (y > shore(x)) { r(y < shore(x) + 2 ? D.sand : D.sea, x, y, 1); if (y > shore(x) + 5 && y % 6 === 0 && (x + y) % 11 < 4) r(D.wave, x, y, 1); } else if (y < edge(x) + 22 + 7 * Math.sin(x / 9 + 2)) r(y < edge(x) + 8 ? D.land2 : D.land, x, y, 1); else if (x % 6 === 0 && y % 6 === 0) r(D.dot, x, y, 1); if (low) r('#e2d5b7', x, y, 1); }
  for (const i of [0, 1]) { const o = i * 74; r(D.pen, o + 2, 2, 70); r(D.pen, o + 2, TH - 3, 70); r(D.pen, o + 2, 2, 1, TH - 4); r(D.pen, o + 71, 2, 1, TH - 4); }   // 每頁一圈細框
  { const X = 131, Y = 71; for (let a = 0; a < 48; a++) r('#f6efdd', X + 0.5 + 8 * Math.cos(a / 48 * 6.283), Y + 0.5 + 8 * Math.sin(a / 48 * 6.283)); for (let i = 1; i < 7; i++) { const q = i < 3 ? 1 : 0; r('#b8604c', X - q, Y - i, 1 + 2 * q); r('#f6efdd', X - q, Y + i, 1 + 2 * q); } r('#f6efdd', X - 5, Y, 11); }   // 羅盤
  for (let i = 0; i < 4; i++) r('#c9b891', 9, 66 + i * 4, [30, 36, 26, 33][i]);   // 左頁下面幾行字
  for (let a = 0; a < 20; a++) if (a % 5 < 3) r('#9b8862', tx(END[0]) - 4 + 6 * Math.cos(a / 20 * 6.283), ty(END[1]) + 6 * Math.sin(a / 20 * 6.283)); });   // 還沒寫的下一站：鉛筆圈
{ const m = mat(0xfffffe); m.map = map; const p = add(new THREE.PlaneGeometry(PW, PH).rotateX(-Math.PI / 2), m, FX / 2, FY / 2, 0.0005, { cast: false }); p.receiveShadow = true; }
const inkM = flat(N ? 0xa06a50 : 0xb8604c), litM = flat(N ? 0x9fe6d0 : 0x2f8f72), dimM = flat(N ? 0x8d7f62 : 0xb9a582); const dashes = road.map(([x, y, s, a]) => { const g = group(x, y, 0.002); g.rotation.y = -a; const far = s >= shown.length; const m = box(-0.041, -0.025, 0, far ? 0.05 : 0.082, far ? 0.024 : 0.05, 0.004, far ? dimM : inkM, 'none', { g, cast: false }); return { m, s, far }; });
const seg = Array.from({ length: shown.length }, (_, s) => dashes.filter((d) => d.s === s)), run = (s, v) => seg[s]?.forEach((d, i, a) => { d.m.material = v > 0 && i < v * a.length ? litM : inkM; });

// ---- 折起來的紙片：平的時候往前躺在頁面上，站起來時多折過頭一點再回來 --------------------------------------------------------------
const pops = [], fold = (x, y, deg, at, parent) => { const g = group(x, y, 0, deg, parent), h = group(0, 0, 0, 0, g); pops.push([h, at, g]); return h; };
const shape = (p) => { const s = new THREE.Shape(); p.forEach(([x, z], i) => (i ? s.lineTo(x, z) : s.moveTo(x, z))); return s; }, plate = (p, t, c, y, o) => add(new THREE.ExtrudeGeometry(shape(p), { depth: t, bevelEnabled: false }), typeof c === 'number' ? mat(c) : c, 0, y, 0, o);
function card(p, c, y, o, rim = 0.028) { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, hw = (Math.max(...xs) - Math.min(...xs)) / 2 || 1, top = Math.max(...zs); if (rim) plate(p.map(([x, z]) => [cx + (x - cx) * (1 + rim / hw), z <= 0.001 ? z : z + rim * (0.4 + 0.6 * z / top)]), 0.014, EDGE, y - 0.014, o); return plate(p, 0.014, c, y, o); }
const face = (tw, th, f, pw, ph, x, y, z, o) => { const t = drawTex(tw, th, f), p = add(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, alphaTest: 0.5 }), x, y, z, { ...o, cast: false }); p.receiveShadow = false; return t; };

// ---- 山、樹、雲、小船 -------------------------------------------------------------------------------------------------
const M1 = N ? 0x5d8079 : 0x8fb2a8, M2 = N ? 0x55806a : 0x78a888, M3 = N ? 0x4c7459 : 0x6a9a72;
const peak = (h, c, y, x, wd, ht, snow) => { const g = { g: h }; card([[x - wd / 2, 0], [x - wd * 0.2, ht * 0.66], [x - wd * 0.08, ht * 0.62], [x + wd * 0.05, ht], [x + wd * 0.2, ht * 0.7], [x + wd * 0.27, ht * 0.6], [x + wd / 2, 0]], c, y, g); if (snow) plate([[x - wd * 0.045, ht * 0.74], [x + wd * 0.05, ht], [x + wd * 0.16, ht * 0.78], [x + wd * 0.1, ht * 0.72], [x + wd * 0.05, ht * 0.79], [x, ht * 0.7]], 0.006, EDGE, y + 0.014, { ...g, cast: false }); };
{ const a = fold(0.98, 0.24, 6, 0.02); peak(a, M1, 0, -0.32, 1.0, 0.98, true); peak(a, M1, 0.03, 0.42, 0.86, 0.72, true); const b = fold(0.95, 0.46, 6, 0.1); card([[-0.78, 0], [-0.72, 0.2], [-0.5, 0.33], [-0.24, 0.26], [0, 0.38], [0.3, 0.28], [0.52, 0.34], [0.8, 0.16], [0.86, 0]], M2, 0, { g: b });
  const c = fold(2.92, 0.24, -6, 0.06); peak(c, M1, 0, 0.3, 1.1, 1.12, true); peak(c, M1, 0.03, -0.42, 0.84, 0.78, true); const d = fold(2.95, 0.46, -6, 0.14); card([[-0.86, 0], [-0.78, 0.2], [-0.5, 0.3], [-0.2, 0.4], [0.12, 0.27], [0.4, 0.38], [0.7, 0.3], [0.84, 0]], M2, 0, { g: d }); }
const pine = (x, y, s, at) => { const h = fold(x, y, 0, at), p = [[-0.025, 0], [-0.025, 0.07], [-0.13, 0.07], [-0.055, 0.2], [-0.1, 0.2], [-0.035, 0.32], [-0.07, 0.32], [0, 0.46], [0.07, 0.32], [0.035, 0.32], [0.1, 0.2], [0.055, 0.2], [0.13, 0.07], [0.025, 0.07], [0.025, 0]].map((q) => q.map((v) => v * s)); card(p, M3, 0, { g: h }, 0.018); };
for (const [x, y, s, t] of [[0.3, 0.78, 1, 0.2], [0.52, 0.66, 0.8, 0.24], [2.14, 0.66, 0.95, 0.2], [2.36, 0.78, 0.75, 0.26], [3.66, 0.72, 0.9, 0.22], [1.2, 1.98, 0.85, 0.3], [0.98, 2.1, 0.65, 0.33]]) pine(x, y, s, t);
const clouds = [[0.62, 0.62, 0.98, 1, 0.3], [2.5, 0.6, 1.16, 0.85, 0.36]].map(([x, y, z, s, at]) => { const h = fold(x, y, 0, at); box(-0.008, -0.004, 0, 0.016, 0.008, z, EDGE, 'none', { g: h }); const g = group(0, 0, z, 0, h); card([[-0.26, 0], [-0.3, 0.07], [-0.2, 0.13], [-0.12, 0.12], [-0.04, 0.21], [0.09, 0.19], [0.14, 0.12], [0.25, 0.1], [0.28, 0.03], [0.24, 0]].map((q) => q.map((v) => v * s)), N ? 0xaebfc2 : 0xe6f0f0, 0.012, { g }); return [g, z]; });
const boat = fold(2.86, 2.1, 0, 0.36), hull = group(0, 0, 0, 0, boat); card([[-0.16, 0.02], [-0.21, 0.13], [0.21, 0.13], [0.15, 0.02]], C.red, 0.02, { g: hull }, 0.016); card([[-0.012, 0.14], [-0.012, 0.42], [0.17, 0.17], [0.17, 0.14]], C.white, 0, { g: hull }, 0); plate([[-0.03, 0.17], [-0.03, 0.36], [-0.13, 0.17]], 0.014, C.mustard, 0, { g: hull });
{ const g = group(3.3, FY + 0.28, -0.13, -14); const p = (r, L, x, c, r1 = r) => { const m = cyl(0, 0, 0, r, r1, L, c, { g, seg: 6 }); m.rotation.z = Math.PI / 2; m.position.set(x, 0.045, 0); }; p(0.045, 0.78, 0, C.greenL); p(0.045, 0.08, 0.43, C.steel); p(0.045, 0.07, 0.505, C.red); p(0.012, 0.13, -0.455, 0xe9cf9b, 0.045); }   // 畫路線的鉛筆

// ---- 每一站 -------------------------------------------------------------------------------------------------------
const flags = [], ACT = {}, glow = [], wobble = (h, v) => { h.userData.tip = v <= 0 || v >= 1 ? 0 : 0.5 * Math.sin(Math.PI * part(v, 0, 0.4)) - 0.16 * Math.sin(Math.PI * part(v, 0.4, 0.75)); h.rotation.x = h.userData.tip; };
function flag(h, x, z0, top, o, c) { box(x - 0.01, -0.01, z0, 0.02, 0.02, top - z0, C.ink, 'none', { ...o, g: h }); const g = group(x + 0.01, 0.0, z0, 0, h); plate([[0, 0], [0.19, 0.055], [0, 0.12]], 0.012, c, 0, { ...o, g }); flags.push(g); return (v) => { g.position.y = z0 + (top - 0.13 - z0) * pop(v); }; }
shown.forEach((slug, n) => {
  const [x, y] = slots[n], latest = n === shown.length - 1, kind = KIND[slug] ?? ['tent', 'tower'][n % 2], o = { spot: slug }, at = 0.4 + n * 0.09, base = group(x, y, 0);
  cyl(0, 0.1, 0.002, 0.43, 0.43, 0.008, latest ? flat(C.mint) : flat(N ? 0x7f9a86 : 0x9aa77f), { ...o, g: base, seg: 20, cast: false }); cyl(0, 0.1, 0.0105, 0.395, 0.395, 0.003, PAPER, { ...o, g: base, seg: 20, cast: false });
  const h = fold(x, y, kind === 'styles' ? -30 : 0, at); let up, show = () => {};
  if (kind === 'styles') {   // 四折的紙屏風：同一張臉，四種畫風；碰到時一格一格上色
    const face4 = []; for (let i = 0; i < 4; i++) { const q = group(-0.315 + i * 0.21, i % 2 ? 0.02 : -0.02, 0, i % 2 ? -14 : 14, h), z = { ...o, g: q }; box(-0.107, -0.018, 0, 0.214, 0.018, 0.54, EDGE, 'none', z); box(-0.107, -0.02, 0.54, 0.214, 0.022, 0.022, C.ink, 'none', z);
      face4.push(face(14, 34, (g, v) => { const r = R(g), on = v > 0, bg = on ? ['#8fd0c0', '#e8b06a', '#7f9fc4', '#d98a80'][i] : '#e9dfca', hair = on ? ['#f3f7f5', '#5a3a30', '#2a3231', '#f6e3a0'][i] : '#c9bb9b', skin = on ? '#f6d9c0' : '#f6efdd', ink = on ? '#2a3231' : '#a08f6d'; r(bg, 0, 0, 14, 34); if (on && i === 1) for (let k = 0; k < 34; k += 4) r('#dc9a4c', 0, k, 14, 1); if (on && i === 2) for (let k = 0; k < 9; k++) r('#a9c3de', (k * 5) % 13, k * 4, 2, 2);
        r(hair, 3, 9, 8, 9); r(hair, 2, 11, 10, i % 2 ? 6 : 13); r(skin, 4, 13, 6, 6); r(hair, 4, 12, 6, 2); r(ink, 5, 15, 1, 2); r(ink, 8, 15, 1, 2); r(on ? ['#2d6352', '#a84a3c', '#cfa552', '#5b7d8e'][i] : '#d8caaa', 3, 21, 8, 13); r(skin, 6, 19, 2, 3); }, 0.19, 0.5, 0, 0.002, 0.27, z)); }
    show = (v) => face4.forEach((t, i) => t.redraw(v <= 0 ? (latest || i < 1 ? 1 : 0) : v * 5 > i + 0.8 ? 1 : 0)); up = flag(h, 0.44, 0, 0.8, o, latest ? C.mint : C.mustard); }
  else if (kind === 'town') {   // 一層一層的紙箱畫：燈城的標題畫面，窗子一扇扇亮，再出現開始的箭頭
    const z = { ...o, g: h }; box(-0.38, -0.17, 0, 0.76, 0.19, 0.03, C.ink, 'none', z); box(-0.38, -0.17, 0.03, 0.03, 0.19, 0.54, C.ink, 'none', z); box(0.35, -0.17, 0.03, 0.03, 0.19, 0.54, C.ink, 'none', z); box(-0.38, -0.17, 0.57, 0.76, 0.19, 0.03, C.ink, 'none', z);
    face(35, 27, (g) => { const r = R(g); r('#1d3a48', 0, 0, 35, 27); r('#28505c', 0, 14, 35, 13); for (const [a, b] of [[4, 4], [11, 7], [16, 3], [22, 8], [31, 11]]) r('#dfeeee', a, b); r('#f3efd8', 26, 4, 4, 4); r('#f3efd8', 25, 5, 6, 2); }, 0.7, 0.54, 0, -0.15, 0.3, z);
    const house = [[-0.35, 0], [-0.35, 0.2], [-0.27, 0.3], [-0.19, 0.2], [-0.19, 0.27], [-0.05, 0.27], [-0.05, 0.36], [0.03, 0.43], [0.11, 0.36], [0.11, 0.18], [0.2, 0.18], [0.27, 0.27], [0.35, 0.18], [0.35, 0]]; const g1 = group(0, -0.09, 0.03, 0, h); plate(house.map(([a, b]) => [a, b * 0.95]), 0.012, 0x2f5f66, 0, { ...o, g: g1 }); const g2 = group(0, -0.03, 0.03, 0, h); plate(house.map(([a, b]) => [-a, b * 0.62]).reverse(), 0.012, 0x17303a, 0, { ...o, g: g2 });
    const win = [[-0.29, 0.07], [-0.1, 0.1], [-0.02, 0.17], [0.03, 0.07], [0.16, 0.06], [0.26, 0.1]].map(([a, b]) => box(a, 0.013, b, 0.035, 0.004, 0.04, flat(0xffc868), 'none', { ...o, g: g2, cast: false })), arrow = group(-0.02, 0.026, 0.35, 0, h); plate([[-0.06, -0.06], [-0.06, 0.07], [0.07, 0.005]], 0.01, flat(0xf3fffa), 0, { ...o, g: arrow, cast: false });
    show = (v) => { win.forEach((m, i) => { m.visible = v <= 0 ? latest || i % 2 === 0 : v * 7 > i + 1; }); arrow.visible = v >= 0.8; arrow.scale.setScalar(Math.max(0.01, pop(part(v, 0.8, 1)))); }; up = flag(h, 0.43, 0, 0.82, o, latest ? C.mint : C.mustard); }
  else if (kind === 'tent') { const z = { ...o, g: h }, col = [C.mustard, C.red][(n >> 1) % 2]; card([[-0.34, 0], [0, 0.52], [0.34, 0]], col, -0.16, z); card([[-0.34, 0], [0, 0.52], [0.34, 0]], col, 0.06, z); for (let i = -1; i < 2; i += 2) plate([[i * 0.03, 0], [i * 0.03, 0.46], [i * 0.1, 0.36], [i * 0.1, 0]].sort((a, b) => 0 * (a[0] - b[0])), 0.008, EDGE, 0.075, { ...z, cast: false }); const door = plate([[-0.1, 0], [0, 0.3], [0.1, 0]], 0.006, C.inkL, 0.084, { ...z, cast: false }), warm = plate([[-0.1, 0], [0, 0.3], [0.1, 0]], 0.006, flat(0xffc868), 0.086, { ...z, cast: false }); show = (v) => { warm.visible = v > 0.45 || (latest && N); door.visible = !warm.visible; }; up = flag(h, 0.4, 0, 0.76, o, latest ? C.mint : C.mustard); }
  else { const z = { ...o, g: h }; card([[-0.15, 0], [-0.1, 0.5], [0.1, 0.5], [0.15, 0]], C.white, 0, z); for (const [a, b] of [[0.1, 0.2], [0.3, 0.4]]) plate([[-0.15 + 0.1 * a, a], [-0.15 + 0.1 * b, b], [0.15 - 0.1 * b, b], [0.15 - 0.1 * a, a]], 0.006, C.red, 0.014, { ...z, cast: false }); box(-0.13, -0.02, 0.5, 0.26, 0.05, 0.025, C.ink, 'none', z); box(-0.075, -0.01, 0.525, 0.15, 0.03, 0.11, C.steel, 'none', z); const l = box(-0.06, 0.021, 0.535, 0.12, 0.004, 0.09, flat(0xffe08a), 'none', { ...z, cast: false }); card([[-0.12, 0.635], [0, 0.74], [0.12, 0.635]], C.red, 0, z, 0); show = (v) => { l.visible = v > 0.45 || (latest && N); }; up = flag(h, 0.34, 0, 0.7, o, latest ? C.mint : C.mustard); }
  const L = lamp(x, y + 0.34, 0.42, 0xffe0a8, 0, 0.85); glow.push([L, latest]);
  ACT[slug] = (v) => { run(n, part(v, 0, 0.6)); wobble(h, v); show(part(v, 0.2, 1)); up(latest ? 1 : part(v, 0.5, 1)); if (latest && v > 0 && v < 1) up(0.7 + 0.3 * part(v, 0.4, 1)); L.intensity = (N ? (latest ? 1.25 : 0.8) : 0) + (N ? 0.95 : 0.35) * v; };
});

// ---- 全部文章：路口的路標，箭頭一片一片轉過來 -------------------------------------------------------------------------------
const arms = []; { const h = fold(START[0], START[1], 0, 0.32), o = { g: h, spot: 'all' }; box(-0.022, -0.022, 0, 0.044, 0.044, 0.86, 0x8a6a48, 'none', o); box(-0.12, -0.05, 0, 0.24, 0.1, 0.02, EDGE, 'none', o); [[0.62, C.green, 1], [0.44, C.mustard, 1], [0.27, C.red, -1]].forEach(([z, c, s], i) => { const a = group(0, 0.026, z, 0, h), W = [0.4, 0.34, 0.32][i], p = [[-0.09 * s, 0], [-0.09 * s, 0.14], [(W - 0.08) * s, 0.14], [W * s, 0.07], [(W - 0.08) * s, 0]]; card(p, c, 0, { ...o, g: a }, 0.016); for (const [k, q] of [[0, 0.17], [1, 0.1]]) box(s > 0 ? -0.03 : -0.03 - q, 0.0145, 0.082 - k * 0.045, q, 0.004, 0.02, EDGE, 'none', { ...o, g: a, cast: false }); arms.push(a); }); }
const signL = lamp(START[0], START[1] + 0.3, 0.5, 0x9fe6d0, N ? 0.95 : 0, 0.8);
ACT.all = (v) => { arms.forEach((a, i) => { a.rotation.y = v <= 0 || v >= 1 ? 0 : Math.PI * 2 * (1 - pop(part(v, i * 0.14, 0.72 + i * 0.14))) * (i === 2 ? -1 : 1); }); signL.intensity = N ? 0.95 + 0.7 * v : 0; };

const back = lamp(FX / 2, 0.6, 1.5, 0xffe9c4, N ? 0.95 : 0, 2.6);
w.setAct(ACT); w.girlTint = 0xb4bcbe; w.dye = 0xf6efdd;
w.beat = (n) => { clouds.forEach(([g, z], i) => { g.position.x = Math.round(1.5 * Math.sin((n + i * 17) / 9)) / S * 1.42; }); const t = Math.floor(n / 4) % 2; hull.position.y = t / S; hull.rotation.z = t ? 0.03 : -0.03; flags.forEach((f, i) => { f.scale.x = [1, 0.86, 0.94, 0.8][(Math.floor(n / 2) + i) % 4]; }); };
let up = 1; w.rise = (v) => { up = v; for (const [h, at, g] of pops) { const k = part(v, at, at + 0.42), p = pop(k); g.visible = k > 0; h.scale.y = k >= 1 ? 1 : 0.25 + 0.75 * part(k, 0, 0.55); h.rotation.x = k >= 1 ? h.userData.tip ?? 0 : (1 - p) * Math.PI / 2; } dashes.forEach((d, i) => { d.m.visible = v >= 1 || i / dashes.length < part(v, 0.25, 0.95); }); glow.forEach(([l]) => { l.visible = v > 0.6; }); signL.visible = back.visible = v > 0.6; };
for (const k in ACT) ACT[k](0); w.rise(1);
const HOME = shown.length > 2 ? [3.68, 0.98, -1] : [2.42, 1.3, 1], spot = ([x, y], i) => (i + 1 < slots.length && slots[i + 1][0] - x > 1.5 ? [x + 0.84, y + 0.06, -1] : [x - 0.36, y + 0.52, 1]);   // 右邊夠空就站右邊，才不會擋到起點的路標
w.girl = { home: HOME, entry: HOME, places: { ...Object.fromEntries(shown.map((k, i) => [k, spot(slots[i], i)])), all: [1.12, 1.64, -1] } };
return w;
}
