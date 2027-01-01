// 3D 工作室：房間是地圖，點一個東西就走進它自己的場景。文字、連結、網址都由頁面負責，這裡只管畫面。
// 畫布 → 小鎮（works）、設計稿 → 房間（about）、電腦螢幕 → 螢幕裡（alice）、書架的日誌 → 立體書（blog）、時鐘 → 以前的房間（room）。
// 轉場前後是同一個東西的同一個角度，所以看不到換圖：東西先動 → 鏡頭靠近 → 它的形狀蓋滿畫面 → 展開成場景。
import * as THREE from "three";
import { createKit } from "./scenes/kit";
import { buildRoom } from "./scenes/room";
import { PAINT, buildTown } from "./scenes/town";
import { PLAN, buildMe } from "./scenes/me";
import { PIXELS, buildAlice } from "./scenes/alice";
import { PAGE, buildBook } from "./scenes/book";
import { DIAL, buildPast } from "./scenes/timeroom";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const io = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);

/**
 * @param {{
 *   canvas: HTMLCanvasElement, box: HTMLElement, night: boolean, calm: boolean, base: string,
 *   start?: string | null, scene?: string | null, works?: string[], posts?: { slug: string, title: string }[], rooms?: { id: string }[],
 *   onSelect?: (id: string | null, at: { x: number, y: number, below: boolean } | null, scene: string | null, hint: "pull" | null) => void,
 *   onOpen?: (id: string, scene: string | null) => void,
 *   onMiss?: (scene: string | null) => void,
 *   onReady?: () => void,
 * }} options
 */
export function createStudio({ canvas, box: frame, night, calm: CALM, base, start, scene: first, works, posts, rooms = [{ id: "2026" }], onSelect, onOpen, onMiss, onReady }) {
const kit = createKit({ canvas, night, calm: CALM, base }), { S, addGirl, compose, makeSet, painted, paintingOf, placeCamera, renderWorld, renderer, screenOf, sheets } = kit;
let dead = false;

// ---- 每個世界、每個場景的轉場（秒）；covered＝畫面蓋滿、可以換網址的那一刻 ---------------------------------------------------
const setA = makeSet(), setB = makeSet(), town = buildTown(kit, { works }), me = buildMe(kit), inside = buildAlice(kit), past = buildPast(kit, { rooms }), book = buildBook(kit, posts && { posts: posts.map((p) => p.slug), names: Object.fromEntries(posts.map((p) => [p.slug, p.title])) });
const scene = (o) => { const set = makeSet(), R = o.PIC.w / o.PIC.h, sc = { ...o, size: (px) => set.size(px, Math.round(px / R)), view: (px) => ({ az: o.P.az, el: o.P.el, look: o.P.look, scale: px / o.P.w, shift: [0, 0] }), set, full: Math.round(o.P.w * S) }; sc.flat(); sc.paint = o.screen ? screenOf(o.w, sc.size(o.small), sc.view(o.small)) : paintingOf(o.w, sc.size(o.small), sc.view(o.small), o.modes, o.rest); sc.stand(1, 1); return sc; };
const SC = {
  works: scene({ w: town, P: PAINT, PIC: { w: 0.73, h: 0.61 }, small: 64, modes: [1, 2], mode: 1, kind: 0, IN: 1.45, OUT: 0.9, covered: 1.0, flat() {}, stand() {},
    keys: (t, dir) => (dir > 0 ? { push: part(t, 0, 0.5), spread: part(t, 0.48, 1.0), rise: part(t, 0.78, 1.32), girl: part(t, 1.2, 1.45), dry: part(t, 0.95, 1.45) } : { push: 1 - part(t, 0.42, 0.9), spread: 1 - part(t, 0.16, 0.44), rise: 1 - part(t, 0, 0.3), girl: 1 - part(t, 0, 0.12), dry: 1 - part(t, 0, 0.2) }) }),
  about: scene({ w: me, P: PLAN, PIC: { w: 0.76, h: 0.575 }, small: 128, modes: [3, 4], rest: 0.78, mode: 3, kind: 1, IN: 1.6, OUT: 0.95, covered: 0.82, flat() { me.rise(0); me.fill = 0; }, stand(rise, fill) { me.rise(rise); me.fill = fill; },
    keys: (t, dir) => (dir > 0 ? { push: part(t, 0, 0.5), spread: part(t, 0.44, 0.82), rise: part(t, 0.7, 1.3), dry: part(t, 1.08, 1.52), girl: part(t, 1.35, 1.6) } : { push: 1 - part(t, 0.5, 0.95), spread: 1 - part(t, 0.34, 0.56), rise: 1 - part(t, 0.06, 0.42), dry: 1 - part(t, 0, 0.22), girl: 1 - part(t, 0, 0.12) }) }),
  alice: scene({ w: inside, P: PIXELS, PIC: { w: 0.695, h: 0.395 }, small: 120, screen: true, off: [0.58, 1.18], mode: 3, kind: 2, IN: 1.9, OUT: 1.18, covered: 0.86, flat() { inside.rise(0); inside.beam(0); }, stand(rise, v) { inside.rise(rise); inside.beam(v); },
    keys: (t, dir) => (dir > 0 ? { push: part(t, 0, 0.5), spread: part(t, 0.42, 0.86), rise: part(t, 0.72, 1.45), dry: part(t, 1.28, 1.9), girl: part(t, 1.48, 1.76) } : { push: 1 - part(t, 0.64, 1.14), spread: 1 - part(t, 0, 0.62), rise: 1, dry: 1, girl: 1 }) }),
  blog: scene({ w: book, P: PAGE, PIC: { w: 0.56, h: 0.34 }, small: 90, modes: [3, 3], hold: true, mode: 3, kind: 4, IN: 1.85, OUT: 1.45, covered: 1.02, flat() { book.rise(0); }, stand(rise) { book.rise(rise); },
    keys: (t, dir) => (dir > 0 ? { push: part(t, 0, 0.5), spread: part(t, 0.4, 1.02), rise: part(t, 0.86, 1.62), dry: 1, girl: part(t, 1.55, 1.8), act: 1 } : { push: 1 - part(t, 0.62, 1.12), spread: 1 - part(t, 0.26, 0.74), rise: 1 - part(t, 0, 0.34), dry: 1, girl: 1 - part(t, 0, 0.12), act: 1 - part(t, 1.08, 1.42) }) }),
  past: { w: past, obj: 'room', dial: true, mode: 3, kind: 5, IN: 1.95, OUT: 1.2, covered: 1.3, set: setB, stand() { past.rise(past.END); past.dial.visible = true; past.big(0); },
    keys: (t, dir) => (dir > 0 ? { grow: part(t, 0, 0.5), spread: part(t, 0.42, 1.3), up: (t - 0.42) / 0.88, lay: part(t, 1.25, 1.8), hand: part(t, 0.2, 0.42) - part(t, 1.3, 1.5), act: 1, big: 1 - part(t, 1.4, 1.75), pan: part(t, 1.3, 1.95) } : { grow: 1 - part(t, 0.72, 1.12), spread: 1 - part(t, 0.24, 0.76), up: 9, lay: 1 - part(t, 0, 0.28), hand: part(t, 0.06, 0.24) - part(t, 0.76, 0.95), act: 1 - part(t, 0.95, 1.2), big: part(t, 0, 0.2), pan: 1 - part(t, 0, 0.24) }) },
};
const OBJ = (k) => SC[k]?.obj ?? k, FROM = Object.fromEntries(Object.keys(SC).map((k) => [OBJ(k), k])), PICS = Object.values(SC).filter((sc) => !sc.dial);   // 工作室裡的物件 ↔ 場景：時鐘叫 room，裡面的世界叫 past（room 已經是工作室）
const room = buildRoom(kit, { townPainting: SC.works.paint, planSheet: SC.about.paint, monitor: SC.alice.paint, bookPages: SC.blog.paint }), WORLD = { room, works: town, about: me, alice: inside, blog: book, past };
SC.works.pic = room.picture; SC.about.pic = room.plan; SC.alice.pic = room.screen; SC.blog.pic = room.pages; room.scene.updateMatrixWorld(true);
for (const sc of PICS) { painted(sc.pic.material); sc.c = sc.pic.getWorldPosition(new THREE.Vector3()); const n = sc.pic.getWorldDirection(new THREE.Vector3()); sc.FRONT = { az: Math.atan2(n.x, n.z) * 180 / Math.PI, el: Math.asin(n.y) * 180 / Math.PI, scale: S * sc.P.w / sc.PIC.w }; sc.HALF = [sc.PIC.w * sc.FRONT.scale / 2, sc.PIC.h * sc.FRONT.scale / 2]; }   // 牆上那張剛好和場景一樣大（1 格對 1 格）

const sceneOf = (id) => FROM[id] ?? (SC[id] ? id : null);
let W = 0, H = 0, K = 1, boxW = 0, boxH = 0, at = "room", tr = null, job = null, ready = false, want = sceneOf(first);
const cur = () => WORLD[at], here = () => (at === "room" ? null : OBJ(at));

// ---- 轉場：任何時候再點一下就直接到終點；取消就從當下的位置退回房間 ---------------------------------------------------------
function roomView(sc, p) { const k = io(p), v = room.view, scale = S * (sc.FRONT.scale / S) ** k; Object.assign(v, { az: mix(tr.az, sc.FRONT.az, k), el: mix(tr.el, sc.FRONT.el, k), scale }); v.look.copy(room.LOOK).sub(sc.c).multiplyScalar((1 - k) * S / scale).add(sc.c); }
function sceneView(sc, p) { const k = io(p), v = sc.w.view; Object.assign(v, { az: mix(sc.P.az, v.az0, k), el: mix(sc.P.el, v.el0, k), scale: S }); v.look.lerpVectors(sc.P.look, sc.w.LOOK, k); }
function applyTr() { const { sc, id, t, dir } = tr, q = Object.assign(tr, sc.keys(t, dir));
  if (sc.dial) { const k = io(q.grow); for (const w of [room, past]) { Object.assign(w.view, { az: mix(tr.az, room.view.az0, k), el: mix(tr.el, room.view.el0, k), scale: S }); w.view.look.copy(room.LOOK); } const to = dir > 0 ? rest(past) : tr.from, p = io(q.pan); past.view.shift = [Math.round(to[0] * p), Math.round(to[1] * p)]; room.ACT.room(tr.back ? part(t, 0, 0.3) : q.act); past.big(q.big); past.rise(q.up); if (past.uShow) { const s = dir > 0 || tr.stay ? 1 : 1 - part(t, 0, 0.16); past.uShow.value = s; past.showGirl(s > 0); } return; }
  roomView(sc, q.push); if (id !== 'works') room.clear(part(q.push, 0, 0.38), id); if (sc.hold) room.ACT[id](tr.back ? part(t, 0, 0.3) : q.act); sceneView(sc, q.rise); if (sc.w.uShow) { sc.w.uShow.value = q.girl; sc.w.showGirl(q.girl > 0); } }
const screenAt = (x, y, z) => { const v = new THREE.Vector3(x, z, y).project(room.camera); return [(v.x + 1) / 2 * W, (v.y + 1) / 2 * H]; };
function drawDial() {   // 外圈：牆上的時鐘 → 畫面中間套住工作室 → 躺到地上（直接變成場景裡的那一圈）
  const { spread, grow, lay, hand } = tr, g = io(grow), l = io(lay), big = Math.min(W, H) * 0.46, r0 = 0.17 * 1.34 * S, ring = grow > 0; past.dial.visible = lay >= 1;
  if (spread < 1) renderWorld(room, setA, 0); else placeCamera(room, W, H); if (spread > 0) renderWorld(past, setB, 3);
  const a = screenAt(0.14, 1.535, 1.66), b = [W / 2, H / 2], c = screenAt(...DIAL.at).map((v, i) => v + past.view.shift[i]), m = (i) => mix(mix(a[i], b[i], g), c[i], l), r = r0 * (big / r0) ** g, R = DIAL.r * S;
  if (!ring || lay >= 1) return compose(spread > 0 ? setB : setA, null, W, H);
  compose(spread < 1 ? setA : setB, spread > 0 ? setB : setA, W, H, [m(0), m(1), mix(r, R, l), mix(r, R / 2, l)], spread, Math.max(0, hand), tr.dir > 0 && !tr.back ? 5 : 6, mix(mix(2, 4.5, g), DIAL.half, l));
}
function drawTr() {
  if (tr.sc.dial) return drawDial();
  const { sc, push, spread, rise, dry } = tr, w = sc.w, solid = spread >= 1;
  if (!solid) { const px = sc.PIC.w * room.view.scale, n = push <= 0 ? 0 : px < 90 ? 128 : px < 200 ? 256 : sc.full; let m = sc.paint.tex; if (sc.off && tr.dir < 0) sc.paint.off(part(tr.t, ...sc.off)); else if (n) { const keep = { ...w.view }; Object.assign(w.view, sc.view(n)); sc.flat(); renderWorld(w, sc.size(n), sc.mode); Object.assign(w.view, keep); m = sc.set.out.texture; }
    sc.pic.material.map = m; renderWorld(room, setA, 0); }
  if (spread > 0) { sc.stand(rise, dry); renderWorld(w, setB, sc.mode); }
  compose(solid ? setB : setA, spread > 0 ? setB : null, W, H, [W / 2, H / 2, ...sc.HALF], spread, dry, sc.off && tr.dir < 0 ? 3 : sc.kind);
}
const pxOf = ([x, y]) => [(x - y) * S * Math.SQRT1_2, (x + y) * S * Math.SQRT1_2 / 2];
function go(to, now = false) {
  if (tr || at === to) return; const dir = at === "room" ? 1 : -1, id = dir > 0 ? to : at, sc = SC[id]; panel = null; goalShift = [0, 0]; cancel(); select(null);
  for (const w of Object.values(WORLD)) { w.finishWalk?.(); w.sel = null; }
  const near = sc.dial && past.me && Math.hypot(past.me.at[0] - pxOf(past.girl.entry)[0], past.me.at[1] - pxOf(past.girl.entry)[1]) < 12;   // 時鐘那場鏡頭沒動，她站在原地就一直留著
  if (dir > 0 && sc.paint) { sc.paint.done = true; room.ACT[id](0); } if (sc.dial) { room.put?.(room.girl.places.room); if (dir < 0) past.rewind(turns = 0); } const from = [...sc.w.view.shift]; Object.assign(sc.w.view, { shift: [0, 0] }); if (dir > 0) pan = [1, 0];
  tr = { t: 0, dir, to, id, sc, from, stay: near, az: dir > 0 ? room.view.az : room.view.az0, el: dir > 0 ? room.view.el : room.view.el0 }; if (dir > 0 || !(sc.off || sc.dial) || near) sc.w.put?.(dir > 0 || near ? sc.w.girl.entry : sc.w.girl.home);
  applyTr(); if (CALM || now) finish(); else kick();
}
function cover() { if (tr && tr.dir > 0 && !tr.back && !tr.covered) { tr.covered = true; job?.onCovered?.(); } }
function finish() {
  if (!tr) return; const back = tr.back; if (back) tr.t = 0; else { cover(); if (!tr) return; tr.t = 9; } applyTr(); const { sc, id } = tr, to = back ? "room" : tr.to; tr = null; at = to; goalShift = rest(); sc.stand(1, 1); if (sc.paint) { sc.paint.done = !sc.off; sc.pic.material.map = sc.paint.tex; } room.ACT[OBJ(id)](0); room.clear(0, id);
  Object.assign(room.view, { az: room.view.az0, el: room.view.el0, taz: room.view.az0, tel: room.view.el0, scale: S }); room.view.look.copy(room.LOOK); sc.w.view.taz = sc.w.view.az0; sc.w.view.tel = sc.w.view.el0;
  if (at === "room") room.put?.(room.girl.places[OBJ(id)]); else sc.w.goTo?.(sc.w.girl.home);
  kick(); const j = job; job = null; j?.off?.(); if (back) j?.onCancel?.(); else j?.onDone?.();
}

// ---- 給頁面用的：進場、離場、直接到、跳過、取消 -----------------------------------------------------------------------------
const drop = () => { job?.off?.(); job = null; };
function abort() { if (!job) return; if (tr) { if (tr.dir > 0) { tr.back = true; kick(); } return; } const j = job; drop(); cancel(); select(null); j.onCancel?.(); }
/** 她走到物件旁邊 → 轉場。onCovered：畫面蓋滿，可以換網址；onDone：停穩，可以放文字；取消（signal）後退回房間叫 onCancel。 */
function enter(id, { onCovered, onDone, onCancel, signal } = {}) {
  if (dead || signal?.aborted) return; const s = sceneOf(id); id = OBJ(s ?? id);
  if (!ready) { want = s; onCovered?.(); onDone?.(); return; }
  if (tr && tr.dir > 0 && tr.id === s && !tr.back) return finish();
  if (tr && tr.dir > 0 && tr.id === s) { drop(); tr.back = false; tr.covered = false; } else if (tr) finish();
  if (at === s && !tr) { onCovered?.(); onDone?.(); return; }
  if (goal !== id) drop(); else job?.off?.();
  const j = { onCovered, onDone, onCancel, off: () => signal?.removeEventListener("abort", stopIt) }, stopIt = () => { if (job === j) abort(); }; signal?.addEventListener("abort", stopIt); 
  if (tr) { job = j; return; } if (at !== "room") go("room", true); job = j;
  if (goal === id || reached === id) return arriveAt(id); walkTo(id);
}
/** 從場景回房間；進場進到一半也可以叫，會從當下的位置退回去。 */
function leave(id, { onDone } = {}) {
  if (dead) return; if (tr) { drop(); job = { onDone, onCancel: onDone }; if (tr.dir > 0) tr.back = true; kick(); return; }
  drop(); if (at === "room") { cancel(); select(null); onDone?.(); return; } job = { onDone }; go("room");
}
/** 不播轉場，直接站在那個場景裡（null＝房間）。還沒載入完也可以叫。 */
function show(id) { if (dead) return; const to = sceneOf(id) ?? "room"; if (!ready) { want = to === "room" ? null : to; return; } drop(); if (tr) finish(); cancel(); if (at === to) return; if (at !== "room") go("room", true); if (to !== "room") go(to, true); }
/** 轉場播到一半：直接到終點。她還在走：直接開。 */
function skip() { if (tr) finish(); else if (goal) arriveAt(goal); }

// ---- 畫面 ------------------------------------------------------------------------------------------------
let draws = 0;
function draw() { if (!W || dead || !ready) return; draws++; if (tr) drawTr(); else { renderWorld(cur(), at === "room" ? setA : setB, SC[at]?.mode ?? 0); compose(at === "room" ? setA : setB, null, W, H); } placeName(); }
function resize() {   // 整數倍放大（以裝置像素算），照外框大小；手機直向也放得下整間
  const dpr = devicePixelRatio || 1, dw = Math.round(frame.clientWidth * dpr), dh = Math.round(frame.clientHeight * dpr); if (!dw || !dh || dead) return;
  boxW = frame.clientWidth; boxH = frame.clientHeight; K = Math.max(1, Math.floor(Math.min(dw / 360, dh / 345))); W = Math.ceil(dw / K); H = Math.ceil(dh / K); W += W % 2; H += H % 2; setA.size(W, H); setB.size(W, H);
  renderer.setSize(W, H, false); canvas.style.width = W * K / dpr + "px"; canvas.style.height = H * K / dpr + "px"; if (panel) aim(true); else if (!tr) cur().view.shift = [...goalShift = rest()]; draw();
}
const px = () => K / (devicePixelRatio || 1);

// ---- 熱點：先照畫面上的像素找，沒中再找附近（手指點得到）-------------------------------------------------------------------
const ray = new THREE.Raycaster(), v3 = new THREE.Vector3(), bb = new THREE.Box3(), seen = (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
function pickAt(px, py) { const w = cur(); ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), w.camera); const h = ray.intersectObjects(Object.values(w.SPOTS).flatMap((s) => s.meshes).filter(seen), false)[0]; return h ? h.object.userData.spot : null; }
function pick(px, py, r = 0) { const h = pickAt(px, py); if (h || !r) return h; for (let q = 4; q <= r; q += 5) for (let a = 0; a < 8; a++) { const k = pickAt(px + Math.cos(a * Math.PI / 4) * q, py + Math.sin(a * Math.PI / 4) * q); if (k) return k; } return null; }
const local = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
function rectOf(k) { const w = cur(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const m of w.SPOTS[k].meshes) { if (!seen(m)) continue; bb.setFromObject(m); for (let i = 0; i < 8; i++) { v3.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).project(w.camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return [x0, y0, x1, y1]; }

let told = "";
function placeName() {   // 名稱牌的位置（外框裡的 CSS px）：先看到物件反應，再出現名稱；沒變就不通知
  let p = null; const pull = panel?.k === "timeline" && !pulled; if (!tr && (!panel || pull) && sel && cur().SPOTS[sel].t >= 0.55) { const [x0, y0, x1, y1] = rectOf(sel), s = px(), ox = (boxW - W * s) / 2, oy = (boxH - H * s) / 2, below = cur().below === sel || (!!cur().BOX && oy + y0 * s < 78); p = { x: Math.round(clamp(ox + (x0 + x1) / 2 * s, 70, boxW - 70)), y: Math.round(below ? oy + y1 * s + 8 : Math.max(96, oy + y0 * s - 8)), below }; }
  const now = `${at}:${sel}:${p?.x}:${p?.y}`; if (now !== told) { told = now; onSelect?.(sel, p, here(), pull && p ? "pull" : null); }
}
let sel = null, goal = null, reached = null, wait = 0;
function select(k) { if (dead || k === sel) return; const w = cur(); if (k && (tr || !w.SPOTS[k])) return; sel = k; reached = null; w.sel = k; for (const n in w.SPOTS) w.SPOTS[n].on = n === k; canvas.style.cursor = k ? "pointer" : ""; if (CALM) for (const n in w.SPOTS) { w.SPOTS[n].t = n === k ? 1 : 0; w.ACT[n](w.SPOTS[n].t); } kick(); }
const cancel = () => { goal = null; };
// 點一下：物件先有反應，她走過去；反應做完就開，走到一半再點一次就直接開
function walkTo(k) { cancel(); if (!cur().SPOTS[k]) return arriveAt(k); select(k); reached = null; const w = cur(), act = w.girl.act?.[k] ? () => w.doAct(k) : null; if (CALM) { if (at !== "room") w.goTo?.(k, act); return arriveAt(k); } goal = k; wait = 0; w.goTo?.(k, act); kick(); }
function arriveAt(k) {
  cancel(); const w = cur(); if (at !== "room") { w.finishWalk?.(1); draw(); onOpen?.(k, here()); return; }
  if (!job) { w.finishWalk?.(); draw(); reached = k; onOpen?.(k, null); return; }
  if (FROM[k]) return go(FROM[k]); w.finishWalk?.(); draw(); const j = job; drop(); j.onCovered?.(); j.onDone?.();
}
/** 和點畫布上的東西一樣：走過去，走到叫 onOpen。 */
function open(k) { if (dead || tr) return; if (goal === k) return arriveAt(k); if (job) drop(); walkTo(k); }

// ---- 文字面板：寬的畫面在右邊、直的在下面；打開時把場景移到剩下的空地中間 -----------------------------------------------------
let panel = null, goalShift = [0, 0], pan = [1, 0];
// 比工作室長的房間（時光屋）：放得下就擺中間；放不下，滑鼠移到哪邊或手指往旁邊滑，鏡頭就移過去看。avail＝面板沒蓋到的寬
const roomy = (w, avail = W) => (w.BOX ? w.BOX.map(([a, b], i) => Math.max(0, (b - a + 8 - [avail, H][i]) / 2)) : [0, 0]);
function rest(w = cur(), avail = W, p = pan) { if (!w.BOX) return [0, 0]; const o = roomy(w, avail); return w.BOX.map(([a, b], i) => Math.round(-(a + b) / 2 + clamp(p[i], -1, 1) * o[i])); }
/** 可以放文字的範圍（外框裡的 CSS px）；外框大小變了要重問。 */
function safeArea() { const w = frame.clientWidth, h = frame.clientHeight; if (w > h) { const pw = Math.round(Math.min(468, w * 0.45)); return { x: w - pw, y: 0, width: pw, height: h, side: "right" }; } const ph = Math.round(h * 0.54); return { x: 0, y: h - ph, width: w, height: ph, side: "bottom" }; }
/** 頁面打開哪個物件的文字；null＝關掉。height：直的畫面上面板實際多高。 */
function setPanel(k, { height } = {}) { if (dead || at === "room" || tr) return; panel = k && cur().SPOTS[k] ? { k, height } : null; if (panel) { select(k); aim(CALM); } else { goalShift = rest(); select(null); } kick(); }
function aim(now) {
  const q = 1 / px(), a = safeArea(); if (a.side === "right") { const o = rest(cur(), W - a.width * q, [1, 0]); goalShift = [o[0] - Math.round(a.width * q / 2), o[1]]; }
  else { const s = cur().view.shift, r = rectOf(panel.k), free = boxH - (panel.height ?? a.height); const x0 = (W - boxW * q) / 2; goalShift = [Math.round(Math.max(x0 + 12 - (r[0] - s[0]), Math.min(rest()[0], W - x0 - 12 - (r[2] - s[0])))), Math.round(Math.min(free * q - (cur().BOX && panel.k === "timeline" ? 270 : 26) - r[3], free * q * 0.55 - (r[1] + r[3]) / 2) + s[1])]; }
  if (now) cur().view.shift = [...goalShift];
}

// ---- 時間：物件反應每秒 12 格、走路每秒 8 格；轉場和鏡頭照螢幕更新；都停了就不再重畫 ----------------------------------------------
let acc = 0, raf = 0, last = 0, beat = 0, drag = null, slide = null, turns = 0, dragged = false, pulled = false;
function tick(dt) {
  let dirty = false, busy = false; const w = cur(), v = w.view;
  if (tr) { tr.t += tr.back ? -dt * 1.6 : dt; if (tr.t >= tr.sc.covered) cover(); if (!tr) return [true, true]; if (tr.back ? tr.t <= 0 : tr.t >= (tr.dir > 0 ? tr.sc.IN : tr.sc.OUT)) finish(); else applyTr(); return [true, true]; }
  const e = 1 - Math.exp(-dt * 10); for (const [a, b] of [["az", "taz"], ["el", "tel"]]) if (Math.abs(v[b] - v[a]) > 0.01) { v[a] += (v[b] - v[a]) * e; dirty = busy = true; }
  if (at !== "room") { const s = v.shift; for (const i of [0, 1]) if (s[i] !== goalShift[i]) { const d = goalShift[i] - s[i]; s[i] = Math.abs(d) < 1 || CALM ? goalShift[i] : s[i] + d * e; dirty = busy = true; } }
  if (turns > 0) { if (!drag) { turns = CALM ? 0 : Math.max(0, turns - dt / 0.85); past.rewind(turns); } dirty = busy = true; }
  acc += dt; const n = Math.floor(acc * 12 + 1e-6); if (n) { acc -= n / 12; for (const k in w.SPOTS) { const s = w.SPOTS[k], to = s.on ? 1 : 0; if (s.t === to) continue; s.t = s.on ? Math.min(1, s.t + n / 12 / 0.75) : Math.max(0, s.t - n / 12 / 0.3); w.ACT[k](s.t); dirty = true; } }
  if (w.me?.walk) { if (w.stepWalk(dt)) dirty = true; busy = true; }
  if (goal) { busy = true; wait += dt; if (w.SPOTS[goal].t >= 1 && (!w.me?.walk || wait >= (at !== "room" || FROM[goal] ? 1.3 : 2.4))) { arriveAt(goal); dirty = true; } }
  for (const k in w.SPOTS) if (w.SPOTS[k].t !== (w.SPOTS[k].on ? 1 : 0)) busy = true;
  return [dirty, busy];
}
function kick() { if (dead || !ready) return; if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } draw(); }
function loop(now) { raf = 0; if (dead) return; const [dirty, busy] = tick(clamp((now - last) / 1000, 0, 0.1)); last = now; if (dead) return; if (dirty) draw(); if (busy && !raf) raf = requestAnimationFrame(loop); }
const breath = CALM ? 0 : setInterval(() => { if (document.hidden || !ready || tr) return; beat++; const w = cur(), a = w.breathe?.(beat); w.beat?.(beat); if (a || w.beat) draw(); }, 1000 / 6);

// ---- 輸入：滑鼠和手指。鍵盤由頁面的連結負責（焦點到了叫 select，按下叫 enter 或 open）------------------------------------------------
const stop = new AbortController(), on = (type, f) => canvas.addEventListener(type, f, { signal: stop.signal });
// 時光屋的時鐘可以拖：往回轉，傢俱照順序一件件收起來，回到搬進來以前；放開就轉回現在
const clockAt = () => { const r = rectOf("timeline"); return [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; }, spinOf = (e) => { const [x, y] = local(e), c = clockAt(); return -Math.atan2(x - c[0], c[1] - y) / (Math.PI * 2); };
on("pointerdown", (e) => { dragged = false; if (at !== "past" || tr || !ready) return; if (pick(...local(e), 14) !== "timeline") { if (!panel && e.pointerType !== "mouse" && roomy(past).some((v) => v > 0)) slide = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: [...pan] }; return; } drag = { a: spinOf(e), id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
on("pointermove", (e) => { if (!drag || e.pointerId !== drag.id) return; if (!dragged && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return; if (!dragged) { cancel(); pulled = true; } dragged = true; const a = spinOf(e); let d = a - drag.a; d -= Math.round(d); drag.a = a; turns = clamp(turns + d); past.rewind(turns); if (!raf) kick(); });
// 手指往旁邊滑：看長房間的另一邊；上下滑照常捲頁（只有上下也放不下時才一起移）
const sideways = (x, y) => Math.abs(x - slide.x) > Math.abs(y - slide.y) || roomy(past)[1] > 0;
on("pointermove", (e) => { if (!slide || e.pointerId !== slide.id || tr || panel) return; const d = [e.clientX - slide.x, e.clientY - slide.y]; if (!dragged) { if (Math.hypot(...d) < 8) return; if (!sideways(e.clientX, e.clientY)) { slide = null; return; } cancel(); canvas.setPointerCapture(e.pointerId); } dragged = true; const o = roomy(past); pan = pan.map((_, i) => (o[i] ? clamp(slide.pan[i] + d[i] / px() / o[i], -1, 1) : 0)); past.view.shift = [...goalShift = rest()]; draw(); });
for (const n of ["pointerup", "pointercancel"]) on(n, (e) => { if (slide && e.pointerId === slide.id) slide = null; if (drag && e.pointerId === drag.id) { drag = null; kick(); } });
canvas.addEventListener("touchmove", (e) => { const p = e.touches[0]; if (e.cancelable && (drag || (slide && (dragged || sideways(p.clientX, p.clientY))))) e.preventDefault(); }, { passive: false, signal: stop.signal });   // 拖時鐘、往旁邊滑的時候頁面不要跟著捲
on("pointermove", (e) => { if (drag) return; if (e.pointerType === "touch" || tr || goal || !ready) return; if (!panel) select(pick(...local(e), 5)); if (!CALM) { const v = cur().view; v.taz = v.az0 + (e.clientX / innerWidth - 0.5) * 5; v.tel = v.el0 - (e.clientY / innerHeight - 0.5) * 2.4; if (v === past.view && !panel) { pan = [1 - 2 * e.clientX / innerWidth, 1 - 2 * e.clientY / innerHeight]; goalShift = rest(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } } });
on("pointerleave", () => { if (!panel && !goal && !tr) select(null); });
on("click", (e) => { if (!ready) return; if (dragged) { dragged = false; return; } if (tr) return finish(); const k = pick(...local(e), 14); if (k && k !== panel?.k) { if (goal === k) return arriveAt(k); if (panel) { panel = null; goalShift = rest(); } if (job) { const j = job; drop(); j.onCancel?.(); } walkTo(k); } else if (!k) { if (goal || job) abort(); cancel(); if (!panel) select(null); onMiss?.(here()); } });
const ro = new ResizeObserver(resize); ro.observe(frame);

sheets.then((s) => {
  if (dead) return; if (s.every(Boolean)) for (const w of Object.values(WORLD)) addGirl(w, s);
  if (room.girl.places[start]) room.put?.(room.girl.places[start]); ready = true; resize(); if (want) go(want, true); draw(); onReady?.();
});

return { select, open, enter, leave, show, skip, safeArea, panel: setPanel, rectOf, pick, size: () => [W, H, K],
  get at() { return at; }, get turns() { return turns; }, get moving() { return !!tr; }, get draws() { return draws; }, get spots() { return cur().SPOTS; }, get me() { return cur().me; },
  dispose() {
    if (dead) return; dead = true; drop(); cancel(); cancelAnimationFrame(raf); clearInterval(breath); stop.abort(); ro.disconnect();
    const used = new Set(); for (const w of Object.values(WORLD)) w.scene.traverse((o) => { o.geometry?.dispose(); if (o.material) used.add(o.material); o.shadow?.map?.dispose(); });
    for (const sc of Object.values(SC)) sc.paint?.tex.dispose(); for (const m of used) { m.map?.dispose(); m.dispose(); } kit.dispose();
  } };
}
