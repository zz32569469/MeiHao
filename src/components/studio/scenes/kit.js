// 共用工具：一個畫布、好幾個世界（工作室和每個物件裡的場景）。材質、輪廓、走路、轉場的合成都在這裡。由產生程式轉出來，不要直接改。
// 座標：gx 往畫面右下、gy 往畫面左下、gz 往上；1 單位＝79.4 px，低解析度畫好再整數倍放大。
import * as THREE from "three";

export function createKit({ canvas, night: NIGHT, calm: CALM, base }) {
const S = 79.4;
const C = {
  wall: 0xdbe3e1, floor: 0xaab4b2, slab: 0x39433f, white: 0xf3f7f5, panel: 0xe9eeec, panelD: 0xc2cbc8, ink: 0x2a3231, inkL: 0x465250, steel: 0x8c979a,
  green: 0x2d6352, greenD: 0x244f42, greenL: 0x47826e, mint: 0x7fe0bd, leaf: NIGHT ? 0x4f8a72 : 0x4f9068, paper: 0xf8faf8, red: 0xb8604c, blue: 0x5b7d8e, mustard: 0xcfa552,
};
const LED = NIGHT ? 0xfff0d2 : 0xffffff;
const PAT = { none: 0, floor: 1, plank: 2, wall: 3, rug: 4, peg: 5 };

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setClearColor(0, 0);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const grad = new THREE.DataTexture(new Uint8Array([140, 196, 255]), 3, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const WIN = { y0: 0.24, y1: 1.18, z0: 0.82, z1: 1.74 };
const GLSL = `
varying vec3 vP; varying vec3 vN2; uniform float uPat; uniform vec4 uWin; uniform vec3 uWinDir; uniform float uWinGain; uniform vec3 uWinCol;
float ih( float x, float y ) { uint n = uint( int( x ) + 32768 ) * 73856093u ^ uint( int( y ) + 32768 ) * 19349663u; n ^= n >> 13; n *= 1274126177u; n ^= n >> 16; return float( n & 0xffffu ) / 65535.0; }
float pat( vec3 g, vec3 n ) {   // g = (gx, gy, gz)
  int p = int( uPat + 0.5 ); if ( p == 0 ) return 1.0;
  bool top = n.y > 0.7; float along = abs( n.x ) > abs( n.z ) ? g.y : g.x;
  if ( p == 1 ) { if ( !top ) return 0.9; vec2 c = g.xy / 0.62; if ( fract( c.x ) < 0.024 || fract( c.y ) < 0.024 ) return 0.86; return 0.985 + 0.03 * ih( floor( c.x ), floor( c.y ) ); }
  if ( p == 2 ) { if ( !top ) return 0.9; float r = floor( g.y / 0.21 ), k = ( g.x + ih( r, 3.0 ) * 1.7 ) / 1.7; if ( fract( g.y / 0.21 ) < 0.065 || fract( k ) < 0.009 ) return 0.88; return 0.95 + 0.07 * ih( r, floor( k ) ); }
  if ( p == 3 ) { return fract( along / 0.92 ) < 0.016 ? 0.9 : 1.0; }
  if ( p == 4 ) { return ih( floor( g.x * 28.0 ), floor( g.y * 28.0 ) ) > 0.86 ? 0.92 : 1.0; }
  if ( p == 5 ) { vec2 c = fract( vec2( along, g.z ) / 0.076 ); return c.x < 0.34 && c.y < 0.38 ? 0.62 : 1.0; }
  return 1.0; }
float winMask( vec3 g ) { if ( g.x < 0.03 ) return 0.0; vec3 h = g + uWinDir * ( g.x / -uWinDir.x );
  float ym = uWin.x + ( uWin.y - uWin.x ) * 0.3;
  return h.y > uWin.x && h.y < uWin.y && h.z > uWin.z && h.z < uWin.w && abs( h.y - ym ) > 0.02 ? 1.0 : 0.0; }`;
const wd = new THREE.Vector3(-1, -0.42, 0.72).normalize();
const flat = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
function drawTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  t.redraw = (v) => { f(g, v); t.needsUpdate = true; }; t.redraw(0); return t; }
const css = (n) => '#' + n.toString(16).padStart(6, '0');
// 畫上去的顏料（小鎮的地面和天空、畫布上的畫）：alpha 記成 0.9，後製時不描黑邊、夜晚不再調一次色
function painted(m) { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was?.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = 0.9;'); }; m.customProgramCacheKey = () => 'painted' + m.type; return m; }

// ---- 一個世界：場景、燈、熱點、鏡頭 --------------------------------------------------------------------------
function makeWorld({ look, az, el, spots, window: win = false }) {
const hasWindow = !!win, PANE = win.y1 ? win : WIN;   // 窗戶可以換位置：給 { y0, y1, z0, z1 }
const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40), LOOK = new THREE.Vector3(look[0], look[2], look[1]);
const SPOTS = {}; Object.entries(spots).forEach(([k, name], i) => { SPOTS[k] = { name, t: 0, on: false, meshes: [], layer: i + 1 }; });
const hemi = NIGHT ? new THREE.HemisphereLight(0x8593a0, 0x39403f, 1.3) : new THREE.HemisphereLight(0xeaf2ff, 0xc3cbc6, 1.75);
const sun = NIGHT ? new THREE.DirectionalLight(0xa9cbd0, 0.42) : new THREE.DirectionalLight(0xfffaf0, 1.35);
sun.position.set(LOOK.x + 3.2, 8, LOOK.z + 4.4); sun.target.position.copy(LOOK);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.01;
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
scene.add(hemi, sun, sun.target);
const U = { uWin: { value: new THREE.Vector4(PANE.y0, PANE.y1, PANE.z0, PANE.z1) }, uWinDir: { value: wd }, uWinGain: { value: hasWindow ? win.gain ?? (NIGHT ? 0.55 : 0.5) : 0 }, uWinCol: { value: new THREE.Color(NIGHT ? 0x9cc6cc : 0xfff3d6) } };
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
    // 有燈具形狀的光（decay 4 桌上線燈、5 軌道燈）：從燈具長度往下張開的梯形，兩階硬邊；3 層板燈只照書架裡面；6 牆角直立燈（只看水平距離，牆上是直邊）、7 牆頂一圈燈條（只看離燈條多遠，牆上是橫帶）
    sh.fragmentShader = must(sh.fragmentShader, '#include <lights_pars_begin>', THREE.ShaderChunk.lights_pars_begin.replace(
      'light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );',
      'if ( pointLight.decay > 5.5 ) { float ld = pointLight.decay > 6.5 ? length( vec2( min( vP.x, vP.y ), 1.81 - vP.z ) ) : length( vP.xy - vec2( 0.17 ) ); light.color *= ld < pointLight.distance * 0.5 ? 1.0 : ( ld < pointLight.distance ? 0.42 : 0.0 ); } else if ( pointLight.decay > 3.5 ) { vec4 ln = pointLight.decay > 4.5 ? vec4( 2.72, 3.14, 1.76, 0.9 ) : vec4( 0.9, 2.16, 1.68, 1.1 ); float dn = ln.z - vP.z, ex = max( max( ln.x - vP.x, vP.x - ln.y ), ( vP.y - 0.3 ) * 0.55 ) / max( dn, 0.01 ); light.color *= dn < 0.0 || dn > ln.w ? 0.0 : ( ex < 0.1 && dn < ln.w * 0.95 ? 1.0 : ( ex < 0.34 ? 0.42 : 0.0 ) ); } else { if ( pointLight.decay > 2.5 && vP.x > 0.34 ) light.color *= 0.0; light.color *= lightDistance < pointLight.distance * 0.55 ? 1.0 : ( lightDistance < pointLight.distance ? 0.42 : 0.0 ); } if ( pointLight.decay > 1.5 && pointLight.decay < 3.5 && dot( normalize( lVector ), ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) < 0.4 ) light.color *= 0.0;'));
  };
  m.customProgramCacheKey = () => 'st956';
  mats.set(key, m); return m;
}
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
const view = { az, el, taz: az, tel: el, az0: az, el0: el, look: LOOK.clone(), scale: S, shift: [0, 0] };
const w = { scene, camera, LOOK, SPOTS, WIN, sun, view, grad, mat, add, box, cyl, group, lamp, blocked, sel: null, girlMesh: null, setAct(a) { w.ACT = a; } };
return w;
}
function placeCamera(w, W, H) {
  const { az, el, look, scale, shift } = w.view, a = az * Math.PI / 180, e = el * Math.PI / 180, c = w.camera;
  c.position.set(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)).multiplyScalar(20).add(look); c.lookAt(look);
  Object.assign(c, { left: (-W / 2 - shift[0]) / scale, right: (W / 2 - shift[0]) / scale, top: (H / 2 + shift[1]) / scale, bottom: (-H / 2 + shift[1]) / scale }); c.updateProjectionMatrix(); c.updateMatrixWorld();
}

// ---- ALICe：呼吸 4 格、走路 8 格，1 貼圖像素＝1 畫面像素，永遠面向鏡頭；每個世界一份 ------------------------------
const SEQ = [0, 0, 0, 0, 0, 0, 1, 3, 2, 2, 3, 1], YAWN = [1, 2, 3, 4, 4, 4, 4, 4, 4, 3, 2, 5], STRIDE = 7.25;
// 趴桌睡，一拍 1/6 秒：先看凳子、伸手搭住、拉到身後、坐下，再托臉發呆、頭往下沉、收手疊好、趴下去，睡著後吸氣 5 拍、吐氣 6 拍一直循環；叫醒時倒著起身再走
const NAP = [[12, 2], [13, 1], [14, 2], [17, 1], [15, 1], [18, 1], [16, 2], [19, 1], [1, 2], [2, 6], [3, 4], [4, 1], [5, 1], [6, 3], [7, 2], [8, 1], [9, 3], [10, 8]].flatMap(([f, n]) => Array(n).fill(f)), ASLEEP = NAP.indexOf(10), RISE = [8, 7, 6, 6, 1, 19, 16, 15, 17, 14, 12], FROM = { 0: 12, 13: 12, 18: 15 };   // FROM：坐下到一半就被叫走，從哪一格開始起身
const toPx = ([x, y]) => [Math.round((x - y) * S * Math.SQRT1_2), Math.round((x + y) * S * Math.SQRT1_2 / 2)], toG = ([u, v]) => { const d = u / (S * Math.SQRT1_2), m = 2 * v / (S * Math.SQRT1_2); return [(m + d) / 2, (m - d) / 2]; };
const sheet = (f, n, w) => new Promise((ok) => new THREE.TextureLoader().load(`${base}/studio/${f}.png`, (t) => { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(1 / n, 1); ok({ t, n, w }); }, undefined, () => ok(null)));
const sheets = Promise.all([sheet('alice-idle', 4, 58), sheet('alice-idle-l', 4, 58), sheet('alice-walk', 8, 65), sheet('alice-walk-l', 8, 65), sheet('alice-yawn', 6, 61), sheet('alice-nap', 20, 107), sheet('alice-nap-shade', 20, 107)]);
function addGirl(w, [a, b, c, d, y, z, zs]) {
  const { home, places, around } = w.girl, own = (s) => ({ ...s, t: s.t.clone() }), SH = { idle1: own(a), 'idle-1': own(b), walk1: own(c), 'walk-1': own(d), yawn1: own(y), nap1: own(z) };
  const uTan = { value: 0.577 }, uShow = { value: 1 }, uFront = { value: 0 }, uDye = { value: new THREE.Color(w.dye ?? 0x255042) }, me = { at: toPx(home), face: home[2], walk: null, acc: 0, show: true };
  const shade = w.add(new THREE.CircleGeometry(0.24, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b1a1c, transparent: true, opacity: NIGHT ? 0.45 : 0.34 }), home[0], home[1], 0.027, { cast: false });
  // 人是一張立著的板子：深度照直立算，頭才不會插進後面的書架；第二個材質只在法線那一趟用，後面傢俱的折線才不會印到她身上
  const upright = (flatN) => (o) => { o.uniforms.uTan = uTan; o.uniforms.uFront = uFront; o.vertexShader = 'uniform float uTan, uFront;\n' + o.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'mvPosition.z += rotatedPosition.y * uTan + uFront;\n gl_Position = projectionMatrix * mvPosition;'); o.uniforms.uShow = uShow; o.uniforms.uDye = uDye; o.fragmentShader = 'uniform float uShow; uniform vec3 uDye;\n' + o.fragmentShader.replace('#include <colorspace_fragment>', '#include <colorspace_fragment>\n if (uShow < 1.0 && floor(vMapUv.y * 122.0 / 5.0) * 5.0 / 122.0 + 0.05 * sin(vMapUv.x * 160.0) >= uShow) gl_FragColor.rgb = uDye;'); if (flatN) o.fragmentShader = o.fragmentShader.replace('#include <opaque_fragment>', 'gl_FragColor = vec4(0.5, 0.5, 1.0, 0.5);').replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', ''); };
  const m = new THREE.SpriteMaterial({ map: SH.idle1.t, alphaTest: 0.5, color: NIGHT ? w.girlTint ?? 0x9dabb2 : 0xffffff }); m.onBeforeCompile = upright(false); m.customProgramCacheKey = () => 'girl';
  const mf = new THREE.SpriteMaterial({ map: SH.idle1.t, alphaTest: 0.5, blending: THREE.NoBlending }); mf.onBeforeCompile = upright(true); mf.customProgramCacheKey = () => 'girlFlat';
  const girl = new THREE.Sprite(m); girl.center.set(0.5, 2 / 122); girl.layers.enable(9); w.scene.add(girl); w.girlMesh = girl; w.girlFlat = mf; w.uTan = uTan; w.uShow = uShow; w.uDye = uDye; w.me = me;
  // 趴桌睡時的接觸影：手、手肘壓著桌面、坐在墊子上的暗邊，和人同一格、同一個位置
  const press = own(zs), pm = new THREE.SpriteMaterial({ map: press.t, transparent: true, depthWrite: false, alphaTest: 0.05, opacity: NIGHT ? 1 : 0.9 }); pm.onBeforeCompile = upright(false); pm.customProgramCacheKey = () => 'girlShade';
  const contact = new THREE.Sprite(pm); contact.center.set(42 / 107, 2 / 122); contact.visible = false; girl.add(contact);
  const seat = Object.keys(places).filter((k) => w.girl.act?.[k] === 'nap').map((k) => toPx(places[k]))[0];   // 站在位子旁邊時畫在凳子前面
  function pose(kind, f) { const s = SH[kind + me.face]; s.t.offset.x = f / s.n; m.map = mf.map = s.t; contact.visible = kind === 'nap'; press.t.offset.x = f / press.n; w.onPose?.(kind, f); girl.scale.set(s.w / S, 122 / S, 1); girl.center.x = kind === 'yawn' ? 31 / 61 : kind === 'nap' ? 42 / 107 : 0.5; uFront.value = kind === 'nap' ? 0.9 : seat && Math.hypot(me.at[0] - seat[0], me.at[1] - seat[1]) < 24 ? 0.3 : 0; const g = toG(me.at); girl.position.set(g[0], 0.03, g[1]); shade.position.set(g[0], 0.027, g[1] - 0.01); shade.visible = me.show; }
  function arrive(p, end) { me.walk = me.nap = null; me.at = end; me.face = p[2]; me.play = -1; pose('idle', 0); w.doze?.(); }
  w.doAct = (k) => { if (w.girl.act[k] !== 'nap') { me.play = 0; return; } me.nap = { i: CALM ? NAP.length + 9 : 0, f: 0 }; if (CALM) pose('nap', me.nap.f = 10); w.doze?.(); };
  w.slept = () => (me.nap && !me.walk ? Math.max(0, me.nap.i - ASLEEP) : 0);   // 睡著幾拍了
  w.put = (p) => { arrive(p, toPx(p)); };
  w.showGirl = (v) => { me.show = v; shade.visible = v; };
  w.finishWalk = (act) => { const q = me.walk; if (!q) return; arrive(q.p, q.end); if (act) q.done?.(); };
  w.breathe = (beat) => { if (me.walk) return false; if (me.nap) { const q = me.nap, i = q.i++, f = i < NAP.length ? NAP[i] : (i - NAP.length) % 11 < 5 ? 11 : 10, was = q.f; pose('nap', q.f = f); return f !== was || i < ASLEEP + 12; } if (me.play >= 0) { pose('yawn', YAWN[me.play]); me.play = me.play < 11 ? me.play + 1 : -1; return true; } pose('idle', SEQ[beat % 12]); return SEQ[beat % 12] !== SEQ[(beat + 11) % 12]; };   // 站到圓台上會打一次哈欠
  w.goTo = (k, done) => {   // 路上碰到擋路的東西就從前面繞；每格走一樣遠，最後一格剛好是兩腳併攏，接站著才不會跳
    const p = Array.isArray(k) ? k : places[k], end = toPx(p), a = toG(me.at), dx = p[0] - a[0], dy = p[1] - a[1]; let mid = [];
    if (me.nap && !CALM) { if (!me.walk && Math.hypot(end[0] - me.at[0], end[1] - me.at[1]) < STRIDE) return; const was = me.walk?.rise; me.walk = { p, end, k, done, rise: was ?? RISE.slice(Math.max(0, me.nap.f > 11 || !me.nap.f ? RISE.indexOf(FROM[me.nap.f] ?? me.nap.f) : RISE.findIndex((f) => f > 11 || f < me.nap.f))) }; if (!was) me.acc = 1 / 6; return; }   // 趴著的話先起身
    if (around) { const q = Math.max(0, Math.min(1, ((around.at[0] - a[0]) * dx + (around.at[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(a[0] + dx * q - around.at[0], a[1] + dy * q - around.at[1]) < around.r) mid = [toPx(around.via)]; }
    me.play = -1; const pts = [me.at, ...mid, end], len = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1])), L = len.reduce((x, y) => x + y, 0);
    if (L < STRIDE || CALM) { arrive(p, end); done?.(); return; }
    const n = Math.max(2, Math.round(L / STRIDE)); me.walk = { p, end, pts, len, L, n, i: 0, f0: (((3 - n) % 8) + 8) % 8, done }; me.acc = 1 / 8;
  };
w.stepWalk = (dt) => {
  const q = me.walk; if (!q) return false; me.acc += dt; let moved = false;
  if (q.rise) { while (me.acc >= 1 / 6 - 1e-6) { me.acc -= 1 / 6; moved = true; if (!q.rise.length) { me.walk = me.nap = null; w.goTo(q.k, q.done); return true; } pose('nap', q.rise.shift()); } return moved; }
  while (me.acc >= 1 / 8 - 1e-6) { me.acc -= 1 / 8; moved = true; if (q.i >= q.n) { arrive(q.p, q.end); q.done?.(); return true; }
    q.i++; let d = q.L * q.i / q.n, s = 0; while (s < q.len.length - 1 && d > q.len[s]) d -= q.len[s++];
    const [a, b] = [q.pts[s], q.pts[s + 1]], t = Math.min(1, d / q.len[s]); me.at = [0, 1].map((j) => Math.round(a[j] + (b[j] - a[j]) * t)); if (Math.abs(b[0] - a[0]) > 3) me.face = Math.sign(b[0] - a[0]); pose('walk', (q.f0 + q.i - 1) % 8); }
  return moved;
};
  pose('idle', 0);
}

// ---- 後製：1px 輪廓、內折線、選到的物件加亮邊；小鎮多了紙（沒畫到的地方）和鉛筆稿 -----------------------------------------------------
const mk = (colorSpace = THREE.NoColorSpace) => new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, colorSpace });   // 顏色的那幾張存成 sRGB：存線性的話暗色只剩幾階，深褐會變灰
const sets = [];
function makeSet() { const s = { rt: mk(THREE.SRGBColorSpace), rtN: mk(), rtM: mk(), out: mk(THREE.SRGBColorSpace), W: 0, H: 0 }; s.rt.depthTexture = new THREE.DepthTexture(4, 4); s.size = (W, H) => { if (s.W === W && s.H === H) return s; s.W = W; s.H = H; for (const r of [s.rt, s.rtN, s.rtM, s.out]) r.setSize(W, H); return s; }; sets.push(s); return s; }
const normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
const PU = { tC: { value: null }, tD: { value: null }, tN: { value: null }, tM: { value: null }, uPx: { value: new THREE.Vector2() }, uL: { value: new THREE.Vector3() }, uNight: { value: NIGHT ? 1 : 0 }, uSel: { value: 0 }, uPaper: { value: new THREE.Color() }, uPencil: { value: new THREE.Color() }, uMode: { value: 0 }, uFill: { value: 1 }, uGrid: { value: new THREE.Color() }, uCam: { value: new THREE.Vector4() }, uLook: { value: new THREE.Vector3() }, uCell: { value: 0.31 } };
const quad = (uniforms, fragmentShader) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader })), s = new THREE.Scene(); m.frustumCulled = false; s.add(m); return s; };
const v3 = new THREE.Vector3(), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postScene = quad(PU, `varying vec2 vUv; uniform sampler2D tC, tD, tN, tM; uniform vec2 uPx; uniform vec3 uL, uPaper, uPencil; uniform float uNight, uSel, uMode, uFill, uCell; uniform vec3 uGrid, uLook; uniform vec4 uCam;
  vec2 dir(int i){ return i == 0 ? vec2(uPx.x, 0.0) : (i == 1 ? vec2(-uPx.x, 0.0) : (i == 2 ? vec2(0.0, uPx.y) : vec2(0.0, -uPx.y))); }
  // 鏡頭是正交的，從畫面位置就能算出那一格在空間裡的哪裡；uCam＝方位、仰角、比例、直向位移
  vec3 at(vec2 q, float s){ float sa = sin(uCam.x), ca = cos(uCam.x), se = sin(uCam.y), ce = cos(uCam.y); vec2 p = (q - 0.5) / uPx / uCam.z; p.y += uCam.w; return uLook + vec3(ca, 0.0, -sa) * p.x + vec3(-se * sa, ce, -se * ca) * p.y - vec3(ce * sa, se, ce * ca) * s; }
  vec2 onPaper(vec2 q){ vec3 p = at(q, 0.0); return at(q, (p.y + 0.18) / sin(uCam.y)).xz; }
  void main(){ vec4 c = texture2D(tC, vUv); float d = texture2D(tD, vUv).r; vec3 n = texture2D(tN, vUv).xyz * 2.0 - 1.0; bool paint = c.a > 0.8 && c.a < 0.97, blue = uMode > 2.5, sketch = uMode > 1.5 && !blue; float line = 0.0, far = blue ? 0.0003 + 0.00042 * min(12.0, length(n.xy) / max(0.05, abs(n.z))) * 60.0 / uCam.z : 0.0016;   // 藍圖從上往下轉時，斜得厲害的牆面每格深度差很大，照斜度放寬
    if (c.a > 0.0) { float e = 0.0; for (int i = 0; i < 4; i++) { float nd = texture2D(tD, vUv + dir(i)).r, na = texture2D(tC, vUv + dir(i)).a; if (!paint && (na == 0.0 || nd - d > far)) e = 1.0; }
      if (e > 0.5) { c.rgb *= uNight > 0.5 ? vec3(0.46, 0.52, 0.53) : vec3(0.55, 0.55, 0.62); line = 1.0; }
      else if (!paint) for (int i = 0; i < 4; i += 3) { vec3 nn = texture2D(tN, vUv + dir(i)).xyz * 2.0 - 1.0; if (dot(n, nn) < 0.75 && abs(texture2D(tD, vUv + dir(i)).r - d) < 0.0016) { c.rgb *= dot(n, uL) > dot(nn, uL) ? 1.1 : 0.86; line = 0.7; break; } }
      else if (sketch) { vec4 a = texture2D(tC, vUv + dir(0)), b = texture2D(tC, vUv + dir(3)); if (a.a == 0.0 || b.a == 0.0 || distance(a.rgb, c.rgb) > 0.16 || distance(b.rgb, c.rgb) > 0.16) line = 0.45; } }
    float who = texture2D(tN, vUv).a; if (uSel > 0.5 && texture2D(tM, vUv).a < 0.5 && !(who > 0.3 && who < 0.7)) { float m = 0.0; for (int i = 0; i < 4; i++) if (c.a == 0.0 || d > texture2D(tD, vUv + dir(i)).r - 0.0008) m = max(m, texture2D(tM, vUv + dir(i)).a); if (m > 0.5) c = vec4(0.42, 0.93, 0.74, 1.0); }
    if (uNight > 0.5 && c.a > 0.0 && !paint && !(who > 0.3 && who < 0.7)) { float l = dot(c.rgb, vec3(0.3, 0.55, 0.15)); if (!(c.r > c.b * 1.5 && l > 0.16) && l < 0.6) c.rgb = mix(c.rgb, vec3(l) * vec3(0.88, 1.0, 1.12), 0.3); }
    if (blue) { vec2 g = floor(onPaper(vUv) / uCell), gx = floor(onPaper(vUv - vec2(uPx.x, 0.0)) / uCell), gy = floor(onPaper(vUv - vec2(0.0, uPx.y)) / uCell);   // 藍圖：格線跟著紙躺平；掃描線以下是實物、以上是線稿
      if (c.a == 0.0) { gl_FragColor = vec4(uCell > 0.0 && (g != gx || g != gy) ? uGrid : uPaper, 0.5); return; }
      vec3 p = at(vUv, 0.1 + d * 39.9 - 20.0); float h = p.y + 0.22 * length(p.xz - vec2(1.7, 1.45)) - mix(-0.35, 2.75, uFill);
      if (paint) c.rgb = mix(uPaper, uPencil, 0.62); else if (h > 0.0) c.rgb = uFill > 0.0 && h < 0.07 ? vec3(0.5, 1.0, 0.8) : mix(uPaper * 1.09, uPencil, uMode > 3.5 ? 0.0 : line); }
    else if (uMode > 0.5) { vec2 q = floor(vUv / uPx); float weave = mod(q.x + mod(floor(q.y / 3.0), 2.0) * 3.0, 6.0) < 1.0 && mod(q.y, 3.0) < 1.0 ? 0.95 : 1.0; vec3 paper = uPaper * weave; if (sketch) c = vec4(mix(uPaper, uPencil, line), 1.0); else if (c.a == 0.0) { gl_FragColor = vec4(paper, 0.5); return; } }   // 沒畫到的紙記成 0.5，轉場的顏料只刷在紙上
    gl_FragColor = vec4(c.rgb, c.a > 0.0 ? 1.0 : 0.0);
  }`);
// mode：0 透明底、1 紙底、2 鉛筆稿、3 藍圖、4 只有藍圖紙
function renderWorld(w, set, mode = 0) {
  const { scene, camera, sel, girlMesh: girl } = w, { rt, rtN, rtM, out, W, H } = set; placeCamera(w, W, H); if (w.uTan) w.uTan.value = Math.tan(w.view.el * Math.PI / 180);
  const seen = girl && w.me.show; if (girl) girl.visible = seen;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
  scene.overrideMaterial = normalMat; if (girl) girl.visible = false; renderer.setRenderTarget(rtN); renderer.clear(); renderer.render(scene, camera);
  if (seen) { const m = girl.material, c = renderer.autoClear; scene.overrideMaterial = null; girl.visible = true; girl.material = w.girlFlat; camera.layers.set(9); renderer.autoClear = false; renderer.render(scene, camera); renderer.autoClear = c; camera.layers.set(0); girl.material = m; girl.visible = false; }
  if (sel) { const c = renderer.autoClear; renderer.setRenderTarget(rtM); renderer.clear(); renderer.autoClear = false; scene.overrideMaterial = depthOnly; renderer.render(scene, camera); scene.overrideMaterial = white; camera.layers.set(w.SPOTS[sel].layer); renderer.render(scene, camera); camera.layers.set(0); renderer.autoClear = c; }   // 先寫深度，被擋住的部分就不描框
  scene.overrideMaterial = null; if (girl) girl.visible = seen;
  Object.assign(PU.tC, { value: rt.texture }); PU.tD.value = rt.depthTexture; PU.tN.value = rtN.texture; PU.tM.value = rtM.texture; PU.uPx.value.set(1 / W, 1 / H); PU.uSel.value = sel ? 1 : 0; PU.uMode.value = mode;
  { const v = w.view, r = Math.PI / 180; PU.uCam.value.set(v.az * r, v.el * r, v.scale, v.shift[1] / v.scale); PU.uLook.value.copy(v.look); if (v.shift[0]) PU.uLook.value.add(v3.set(Math.cos(v.az * r), 0, -Math.sin(v.az * r)).multiplyScalar(-v.shift[0] / v.scale)); PU.uFill.value = w.fill ?? 1; PU.uCell.value = v.scale < 40 ? 0 : w.cell ?? 0.31; if (w.grid) PU.uGrid.value.set(w.grid); }
  if (w.paper) { PU.uPaper.value.set(w.paper); PU.uPencil.value.set(w.pencil); }
  PU.uL.value.copy(w.sun.position).sub(w.sun.target.position).normalize().transformDirection(camera.matrixWorldInverse);
  renderer.setRenderTarget(out); renderer.clear(); renderer.render(postScene, flatCam); renderer.setRenderTarget(null);
}

// ---- 合成：轉場時拿一枝很寬的刷子，由上往下來回斜刷幾筆，把房間蓋成天空和草地；乾的時候一絲一絲收掉，剩下畫紙和小鎮 ---------------
const INK = NIGHT ? [0x20404a, 0x274a54, 0x1b363f, 0x3f7560, 0x467f68, 0x396b58] : [0xa9d3e6, 0xb5dae9, 0x9fcbe0, 0x86b98a, 0x8fc092, 0x7db083];
const CU = { tA: { value: null }, tB: { value: null }, uSize: { value: new THREE.Vector2() }, uRect: { value: new THREE.Vector4() }, uWet: { value: -1 }, uDry: { value: 0 }, uKind: { value: 0 }, uCell2: { value: 13.5 }, uInk: { value: INK.map((c) => new THREE.Color(c)) } };
const compScene = quad(CU, `varying vec2 vUv; uniform sampler2D tA, tB; uniform vec2 uSize; uniform vec4 uRect; uniform float uWet, uDry, uKind, uCell2; uniform vec3 uInk[6];
  float h1(float n){ return fract(sin(n * 127.1 + 3.7) * 43758.5453); }
  float n1(float x, float k){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i + k * 57.0), h1(i + 1.0 + k * 57.0), f); }
  void main(){ vec4 a = texture2D(tA, vUv), c = vec4(a.rgb, a.a > 0.0 ? 1.0 : 0.0);
    if (uWet >= 0.0 && uKind > 0.5 && uKind < 1.5) {   // 捲起來的藍圖往兩邊攤開（直向的畫面是往上下），紙捲的邊滾出畫面
      vec4 b = texture2D(tB, vUv); vec2 p = floor(vUv * uSize) + 0.5 - uRect.xy, full = uSize * 0.5 + 26.0; bool wide = uSize.x > uSize.y; float k = 1.0 - (1.0 - uWet) * (1.0 - uWet), j = clamp(uWet * 2.2, 0.0, 1.0), r = 22.0 * min(1.0, uWet * 5.0);
      vec2 o = abs(p) - mix(uRect.zw, full, wide ? vec2(k, j) : vec2(j, k)); float a1 = wide ? o.x : o.y, a2 = wide ? o.y : o.x;
      if (a1 <= 0.0 && a2 <= 0.0) c = vec4(b.rgb * (a1 > -4.0 && r > 0.0 ? 0.72 : 1.0), 1.0);
      else if (uWet > 0.0 && a2 <= 2.0 && a1 <= r) { float t = a1 / r; c = vec4(uInk[a2 > 0.0 || t < 0.06 || a1 > r - 1.0 ? 2 : (t < 0.3 ? 0 : (t < 0.62 ? 1 : (t < 0.8 ? 0 : 3)))], 1.0); } }
    if (uWet >= 0.0 && uKind > 2.5 && uKind < 3.5) {   // 像關掉電視：畫面先縮回螢幕裡，壓成一條亮線，再縮成一個點
      float e = 1.0 - uWet, a0 = clamp(e / 0.44, 0.0, 1.0), a1 = clamp((e - 0.44) / 0.26, 0.0, 1.0), a2 = clamp((e - 0.72) / 0.28, 0.0, 1.0); a0 = a0 * a0 * (3.0 - 2.0 * a0); vec2 p = floor(vUv * uSize) + 0.5 - uRect.xy, h = mix(uSize * 0.5, uRect.zw, a0); h = vec2(mix(h.x, 1.5, a2 * a2), mix(h.y, 1.5, a1 * a1));
      c = vec4(a.rgb, a.a > 0.0 ? 1.0 : 0.0); if (abs(p.x) <= h.x && abs(p.y) <= h.y) c = vec4(mix(texture2D(tB, p / h * 0.5 + 0.5).rgb, uInk[3], a1 * a1), 1.0); else if (a0 < 1.0 && abs(p.x) <= h.x + 2.0 && abs(p.y) <= h.y + 2.0) c = vec4(uInk[1], 1.0); }
    if (uKind > 4.5) {   // 時鐘：鐘面的外圈從牆上放大到套住工作室，指針倒著掃一圈，掃過的地方換成以前的房間；最後外圈躺平到地上。uWet＝掃過幾圈、uDry＝指針長度、uCell2＝外圈粗細
      vec2 p = floor(vUv * uSize) + 0.5 - uRect.xy, q = p / uRect.zw; float T = 6.2831853, d = length(q), an = fract(-atan(q.x, q.y) / T), px = d * uRect.z; vec3 B = texture2D(tB, vUv).rgb;
      if (an < uWet) c = vec4(B, 1.0); if (c.a < 0.5 || distance(c.rgb, uInk[4]) < 0.004) c = vec4(uInk[4], floor(clamp(uWet, 0.0, 1.0) * 24.0 + 0.5) / 24.0);   // 房間外面的底色整片慢慢換（工作室那邊是透明的），不被指針切成兩半
      if (uWet > 0.0 && uWet < 1.0 && uDry > 0.5 && d < 1.0 && c.a > 0.99) { float back = (uKind > 5.5 ? an - uWet : uWet - an) * T * px; if (back >= 0.0) {   // 光尾拖在指針剛掃過的那一側
        if (back < 26.0) c.rgb = mix(c.rgb, uInk[3], back < 9.0 ? 0.5 : (back < 17.0 ? 0.28 : 0.12)); } }
      float ring = abs(d - 1.0) * px / max(d, 0.001), tk = abs(fract(an * 12.0 + 0.5) - 0.5) / 12.0 * T * px, big = step(abs(fract(an * 4.0 + 0.5) - 0.5) / 4.0, 0.01);
      if (uCell2 < 3.4 && uWet >= 1.0 && distance(B, uInk[4]) > 0.004) { gl_FragColor = c;   // 躺下去以後在房間後面
        #include <colorspace_fragment>
        return; }
      if (ring < uCell2) c = vec4(uInk[0], 1.0); else if (d < 1.0 && ring < uCell2 + 1.0 && uCell2 > 2.0) c = vec4(uInk[1], 1.0);
      if (d < 1.0 && d > 0.95 - 0.05 * big && tk < uCell2 * 0.6) c = vec4(uInk[0], 1.0);
      for (int i = 0; i < 2; i++) { float a = -T * (i == 0 ? uWet : uWet / 12.0 + 0.86), len = (i == 0 ? 0.84 : 0.5) * uDry * uRect.z, wd = i == 0 ? 3.0 : 4.0; vec2 u = vec2(sin(a), cos(a)); float al = dot(p, u), si = abs(dot(p, vec2(u.y, -u.x)));
        if (uDry > 0.0 && al > -12.0 && al < len) { if (si < wd - 1.0) c = vec4(uInk[i == 0 ? 2 : 0], 1.0); else if (si < wd) c = vec4(uInk[1], 1.0); } else if (i == 0 && uDry > 0.9 && uWet > 0.0 && uWet < 1.0 && al > 0.0 && d < 1.0 && si < 1.0) c = vec4(uInk[3], 1.0); }
      if (uDry > 0.0 && length(p) < 6.0) c = vec4(uInk[length(p) < 3.0 ? 1 : 0], 1.0); }
    else if (uWet >= 0.0 && uKind > 3.5) {   // 翻書：右頁從外側掀起來，彎著翻過書脊，邊翻邊長大蓋過畫面，落到左邊；背面就是新的那一頁
      vec2 p = floor(vUv * uSize) + 0.5 - uRect.xy, full = uSize * 0.5 + 2.0, r = uRect.zw, pt = vec2(0.0), hit = vec2(-1.0, 1.0); float k = uWet, tall = mix(r.y, full.y, smoothstep(0.0, 0.3, k)), z = 0.0, top = -1.0, far = 0.0, low = 0.0;
      float L = mix(r.x, full.x * (1.0 + 1.1 * (1.0 - smoothstep(0.4, 1.0, k))), smoothstep(0.0, 0.42, k));
      for (int i = 0; i < 28; i++) { float s = (float(i) + 0.5) / 28.0, a = 3.14159265 * clamp(k * 1.7 - 0.7 * (1.0 - s), 0.0, 1.0), x0 = pt.x * (1.0 + 0.3 * z), m0 = 1.0 + 0.3 * z; pt.x += L * cos(a) / 28.0; z += sin(a) / 28.0; float m1 = 1.0 + 0.3 * z, x1 = pt.x * m1, d = x1 - x0; far = max(far, x1); low = min(low, x1);
        float q = abs(d) < 0.001 ? 0.0 : (p.x - x0) / d; if (q >= -0.01 && q <= 1.01 && z > top && abs(p.y) <= tall * mix(m0, m1, q)) { top = z; hit = vec2((float(i) + q) / 28.0, cos(a)); pt.y = mix(m0, m1, q); } }
      float bend = sin(k * 3.14159265), reach = k > 0.25 ? full.x : far;
      if (k <= 0.0) { if (abs(p.x) <= r.x && abs(p.y) <= r.y) c = vec4(texture2D(tB, vUv).rgb, 1.0); }
      else { if (p.x > 0.0 && p.x < reach && abs(p.y) <= tall) c = vec4(texture2D(tB, vUv).rgb * (1.0 - 0.3 * bend * step(p.x, far + 16.0 * bend)), 1.0); else if (p.x <= 0.0 && p.x > low - 16.0 * bend && abs(p.y) <= tall && k > 0.3) c.rgb *= 0.72;
        if (hit.x >= 0.0) { bool back = hit.y < 0.0; vec2 s = (back ? mix(r, full, smoothstep(0.5, 0.8, k)) : r) * vec2(back ? -hit.x : hit.x, p.y / (tall * pt.y)); vec3 q = texture2D(tB, (s + uRect.xy) / uSize).rgb;
          c = vec4(hit.x * L > L - 3.0 && k < 1.0 ? uInk[1] : q * (back ? 0.72 - 0.28 * hit.y : 0.74 + 0.26 * hit.y), 1.0); } } }
    else if (uWet >= 0.0 && uKind > 1.5 && uKind < 2.5) {   // 螢幕上的像素一格一格往外長，每格先亮一下再變成地磚
      vec4 b = texture2D(tB, vUv); vec2 p = floor(vUv * uSize) + 0.5 - uRect.xy, q = (p + uRect.zw) / uCell2, i = floor(q), f = abs(fract(q) - 0.5) * 2.0; vec2 o = max(vec2(0.0), abs((i + 0.5) * uCell2 - uRect.zw) - uRect.zw) / (uSize * 0.5 - uRect.zw + uCell2);
      float r = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453), k = clamp((uWet * 1.5 - max(o.x, o.y) * 0.95 - r * 0.3) / 0.22, 0.0, 1.0);
      if (max(abs(p.x) - uRect.z, abs(p.y) - uRect.w) <= 0.0) c = vec4(b.rgb, 1.0); else if (uWet > 0.0 && max(f.x, f.y) < k * 1.02) c = vec4(k < 0.55 ? uInk[3] : (k < 0.98 ? (r < 0.5 ? uInk[1] : uInk[2]) : b.rgb), 1.0); }
    else if (uWet >= 0.0 && uKind < 0.5) { vec2 p = floor(vUv * uSize); vec4 b = texture2D(tB, vUv); vec2 o = abs(p + 0.5 - uRect.xy) - uRect.zw;
      float lean = uSize.x * 0.16, H = uSize.y + lean, rows = floor(H / 84.0 + 0.5), rh = H / rows;   // 一筆約 84 格寬，左高右低
      float q = H - (p.y + p.x * 0.16), hair = floor(q / 2.0), row = clamp(floor((q + 9.0 * (n1(p.x / 46.0, floor(q / rh + 0.5)) - 0.5)) / rh), 0.0, rows - 1.0);
      float go = clamp((uWet - row / rows * 0.62) / 0.38, 0.0, 1.0), x = mod(row, 2.0) < 0.5 ? p.x : uSize.x - p.x;   // 一筆接一筆，單數筆由右往左
      float w = go * (uSize.x + 190.0) - x - 34.0 * h1(hair) - 60.0 * n1(hair / 9.0, row);   // 筆頭：刷毛長短不一
      float str = 0.6 * n1(p.x / 90.0 + row * 2.3, hair) + 0.4 * h1(hair * 1.7), dry = uDry * 1.25 - 0.22 * abs(p.y / uSize.y * 2.0 - 1.0);   // 每一絲的深淺；中間先乾
      bool wet = w > 0.0 && str > dry && !(w < 70.0 && h1(hair + row * 9.0) > 0.45 + w / 120.0);
      if (max(o.x, o.y) <= 0.0 || w > 70.0 || wet) c = vec4(b.rgb, 1.0);
      if (wet && b.a < 0.75) { int k = (row + 0.5) * rh < H * 0.55 ? 0 : 3; c.rgb = str < 0.36 ? uInk[k] : (str < 0.62 ? uInk[k + 1] : uInk[k + 2]); } }
    gl_FragColor = c;
    #include <colorspace_fragment>
    gl_FragColor.rgb *= c.a;
  }`);
const ROLL = (NIGHT ? [0x9db4ba, 0xc3d3d6, 0x10222b, 0x6f8a93] : [0xd3e2e6, 0xf3f8f9, 0x23485c, 0xa3bfca]).map((c) => new THREE.Color(c)), BRUSH = CU.uInk.value, GLOW = [0x2b7a66, 0x5fc7a4, 0x9ff0d4, 0xeafff7].map((c) => new THREE.Color(c)), LEAF = (NIGHT ? [0xb9ae97, 0xcfc4aa] : [0xf6efdd, 0xfffaf0]).map((c) => new THREE.Color(c)); const DIALS = (NIGHT ? [0xcdb491, 0x2a2422, 0x5fc7a4, 0x9ff0d4, 0x2a2422] : [0x4c3b2e, 0xf6efdf, 0x2d6352, 0x7fe0bd, 0xb7a48f]).map((c) => new THREE.Color(c)); for (const r of [ROLL, GLOW, LEAF, DIALS]) while (r.length < 6) r.push(r[0]);
function compose(a, b, W, H, rect, wet, dry, kind = 0, cell) { CU.uKind.value = kind; CU.uInk.value = kind > 4 ? DIALS : kind > 3 ? LEAF : kind > 1 ? GLOW : kind ? ROLL : BRUSH; if (rect) CU.uCell2.value = cell ?? rect[2] * 2 / 23; CU.tA.value = a.out.texture; CU.tB.value = (b ?? a).out.texture; CU.uSize.value.set(W, H); if (rect) CU.uRect.value.set(...rect); CU.uWet.value = b ? wet : -1; CU.uDry.value = dry ?? 0; renderer.setRenderTarget(null); renderer.clear(); renderer.render(compScene, flatCam); }

// 把世界縮小畫一張，讀成畫布用的顏色
function shot(w, set, view, mode) { const keep = { ...w.view }; Object.assign(w.view, view); renderWorld(w, set, mode); Object.assign(w.view, keep); const b = new Uint8Array(set.W * set.H * 4); renderer.readRenderTargetPixels(set.out, 0, 0, set.W, set.H, b); return b; }
const pixTex = (c) => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
// 畫布上那張小畫：一張彩色、一張鉛筆稿；v 由 0 到 1，從左上往右下刷滿
function paintingOf(w, set, view, modes = [1, 2], rest = 0.44) {
  const [A, B] = modes.map((m) => shot(w, set, view, m)), { W, H } = set, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), tex = pixTex(c), rnd = (i) => { const x = Math.sin(i * 91.7) * 4375.5; return x - Math.floor(x); };
  const o = { tex, done: false, redraw(v) { const s = o.done ? 2 : rest + v * (1.19 - rest); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, row = Math.floor(y / 4), src = (x / W) * 0.45 + (y / H) * 0.62 + (rnd(row + 3) - 0.5) * 0.22 < s ? A : B; for (let k = 0; k < 3; k++) im.data[i + k] = src[j + k]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); tex.needsUpdate = true; } };
  o.redraw(0); return o;
}
// 電腦螢幕：平常幾行程式；碰到就多跑幾行、一條亮線往上下打開，出現用像素拼的蝴蝶結（就是那片地磚從正上方看）。off：關掉之後剩一個點，再回到程式
function screenOf(w, set, view) {
  const A = shot(w, set, view, 3), P = document.createElement('canvas'), c = document.createElement('canvas'); P.width = set.W; P.height = set.H; c.width = 120; c.height = 69; const q = P.getContext('2d'), im = q.createImageData(set.W, set.H), g = c.getContext('2d'), tex = pixTex(c); g.imageSmoothingEnabled = false;
  for (let y = 0; y < set.H; y++) for (let x = 0; x < set.W; x++) { const i = (y * set.W + x) * 4, j = ((set.H - 1 - y) * set.W + x) * 4; for (let k = 0; k < 3; k++) im.data[i + k] = A[j + k]; im.data[i + 3] = 255; } q.putImageData(im, 0, 0);
  const R = (f, x, y, W, H = 1) => { g.fillStyle = f; g.fillRect(x * 3, y * 3, W * 3, H * 3); }, L = [[3, 9], [5, 14], [5, 11], [7, 17], [5, 8], [3, 12]];
  const code = (n, lit) => { R(lit ? '#123a33' : '#1b4a40', 0, 0, 40, 23); R(lit ? '#1f6a58' : '#2b7a66', 0, 0, 40, 3); R('#9fe6d0', 2, 1, 1); R('#9fe6d0', 4, 1, 1); for (let i = 0; i < n; i++) { R(i % 3 === 1 ? '#e8c46a' : '#8fe0c6', L[i][0], 5 + i * 3, 3); R('#5fae98', L[i][0] + 4, 5 + i * 3, L[i][1]); } if (n < 6) R('#9fe6d0', 3, 5 + n * 3, 2, 2); };
  const o = { tex, done: false, redraw(v) { if (o.done || v >= 0.9) g.drawImage(P, 0, 0, 120, 69); else { code(v <= 0 ? 2 : Math.min(6, 2 + Math.floor(v * 10)), v > 0); if (v > 0.5) { const h = Math.max(1, Math.round((v - 0.5) / 0.4 * 34)); g.fillStyle = '#eafff7'; g.fillRect(0, 33 - h, 120, h * 2 + 3); if (h > 2) g.drawImage(P, 0, (34.5 - h) / 69 * P.height, P.width, h * 2 / 69 * P.height, 0, 34 - h, 120, h * 2 + 1); } } tex.needsUpdate = true; },
    off(k) { if (k > 0.82) code(2, false); else { g.fillStyle = '#0e2a25'; g.fillRect(0, 0, 120, 69); if (k < 0.6) { const r = k < 0.3 ? 2 : 1; g.fillStyle = k < 0.45 ? '#eafff7' : '#5fc7a4'; g.fillRect(60 - r, 34 - r, r * 2, r * 2); } } tex.needsUpdate = true; } };
  o.redraw(0); return o;
}
function dispose() { for (const s of sets) { s.rt.depthTexture.dispose(); for (const r of [s.rt, s.rtN, s.rtM, s.out]) r.dispose(); } for (const s of [postScene, compScene]) s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); for (const m of [normalMat, white, depthOnly]) m.dispose(); grad.dispose(); sheets.then((a) => a.forEach((s) => s?.t.dispose())); renderer.dispose(); renderer.forceContextLoss(); }
return { NIGHT, CALM, S, C, LED, renderer, flat, drawTex, css, painted, makeWorld, placeCamera, sheets, addGirl, makeSet, renderWorld, compose, paintingOf, screenOf, dispose };
}
