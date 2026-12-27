// three.js 老家房間。?night=1 夜晚、?slice=1 最小切片。
// 和 pixelcore 版同一套格子座標（gx 往右下、gy 往左下、gz 往上；1 格 = 28×14 px、高 1 格 = 14 px），逐像素並排。
// three：X = gx、Z = gy、Y = gz × KY（真的正交投影高 1 格是 17.1 px，pixelcore 是 14，所以整個房間的高度乘 0.816）。
// 鏡頭：正交、方位 45 度、仰角 30 度（2:1 要 sin 仰角 = 0.5），直接畫在 240×180 的畫布上，CSS 放大 3 倍。
// 光（751 a）：太陽一盞平行光（各面照角度不同的明暗，影子硬邊）；夜晚燈是點光，距離衰減改成 3 階（暗底、弱光、主光），
// 受光角度不再漸變（內建卡通材質只分角度、不分衰減，光池邊緣會是柔的）；不整張吸色盤，材質用 pixelcore 的底色。
// 749 c：每件家具掛熱點名稱（pick(x, y) 回傳點到哪一件），鏡頭包在 camRig 裡，之後要換角度只改這一層。
//
// 個人網站版（2026-12-21 重製第 2 階段）：從原本的 three.js 房間原型搬來，
// 畫面與數字不改，只把頂層程式包成 createRoom()：白天夜晚由參數給、畫布由外面給、ramps 直接 import、測試用網址參數拿掉；
// 切白天夜晚時外面 dispose() 後換一張新畫布重建。
/* eslint-disable @typescript-eslint/no-unused-vars -- 原檔留著的常數，照搬不刪 */
import * as THREE from 'three';
import RAMPS from './ramps.json';

const W = 240, H = 180;

/** @param {{ canvas: HTMLCanvasElement, night: boolean }} opts */
export function createRoom({ canvas, night }) {
  const params = new URLSearchParams();   // 原本是測試用網址參數；網站版一律用預設值
  const num = (_k, d) => d;
  const NIGHT = night;
  const SLICE = false;
  const S = 14 * Math.SQRT2;                       // 1 單位（1 格）在畫面上的 px（水平分量 14）
  const EL = Math.PI / 6;                          // 仰角 30 度
  const KY = 14 / (S * Math.cos(EL));              // 0.8165：高度壓成 pixelcore 的 14 px／格
  const OX = 85, OY = 61;                          // 格子原點在畫面上的位置（和 pixelcore 的 P 一樣）
  const RW = 10, RD = 5, WALL = 3.4;

  const R = RAMPS;
  const hex = (s) => parseInt(s, 16);
  const col = (ramp, i) => hex(R[ramp][Math.max(0, Math.min(R[ramp].length - 1, i))]);

  // ---- 畫布與鏡頭 ----------------------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'default' });
  // 不在編譯時同步讀 shader 錯誤記錄（一次要停 100～200ms，房間剛出現時點東西會卡住）；著色器是固定的，開發時已驗過
  renderer.debug.checkShaderErrors = false;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;   // 硬邊影子；像素化交給 240×180 本身

  const scene = new THREE.Scene();
  scene.background = null; // 網站版：透明底，房間直接浮在網頁底色上（public/room 的靜圖也是透明底）
  renderer.setClearColor(0x000000, 0);
  const root = new THREE.Group();
  root.scale.y = KY;
  scene.add(root);

  const camera = new THREE.OrthographicCamera(-OX / S, (W - OX) / S, OY / S, -(H - OY) / S, 0.1, 200);
  const camRig = { azimuth: Math.PI / 4, elevation: EL };   // 749 c：之後轉鏡頭只改這裡（750 a 這次固定）
  function placeCamera() {
    const d = new THREE.Vector3(Math.cos(camRig.elevation) * Math.sin(camRig.azimuth), Math.sin(camRig.elevation), Math.cos(camRig.elevation) * Math.cos(camRig.azimuth));
    camera.position.copy(d.multiplyScalar(60));
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }
  placeCamera();

  // ---- 材質：Lambert ＋ 自己改的光（3 階點光、夜晚每組木頭的底光倍數、地磚縫、窗形遮罩）---------------
  const WIN = { y0: num('wy0', 3.3), y1: num('wy1', 4.9), z0: 1.15, z1: 2.0, bar: 0.072, x: RW };
  const WIN_EL = num('wel', 22) * Math.PI / 180;
  const shared = {
    uWeak: { value: num('weak', 0.3) },
    // 有燈罩的燈只往下照：每盞點光一個 cos(半角)，-1＝不限；uDownV 是「往下」在相機座標的方向（draw 時更新）
    uCone: { value: new THREE.Vector4(Math.cos(num('lc', 62) * Math.PI / 180), -1, -1, Math.cos(num('bc', 88) * Math.PI / 180)) }, uDownV: { value: new THREE.Vector3(0, -1, 0) },
    uTileW: { value: num('tilew', 1 / 14) },
    uWin: { value: new THREE.Vector4(WIN.y0, WIN.y1, WIN.z0 * KY, WIN.z1 * KY) },
    uWinBar: { value: WIN.bar }, uWinBarH: { value: num('wbh', 0.07) * KY },
    uWinX: { value: WIN.x },
    uWinDir: { value: new THREE.Vector3(1, Math.tan(WIN_EL) * KY, 0).normalize() },   // 往窗（光來的方向），世界座標
    uWinOn: { value: NIGHT ? 0 : 1 },
    uDbg: { value: num('dbg', 0) },
    uKY: { value: KY }, uGrainDark: { value: num('gdk', 0.9) }, uGrainP: { value: num('gp', 0.84) }, uGrainS: { value: num('gs', 11) }, uGraze: { value: num('gz', 0.25) },
  };
  function patchShader(shader, m) {
    Object.assign(shader.uniforms, shared, { uAmbGain: m.userData.ambGain, uTiles: { value: m.userData.tiles ? 1 : 0 }, uTileDark: { value: m.userData.tileDark ?? 0.82 }, uGrain: { value: m.userData.grain ?? 0 }, uWinGain: { value: m.userData.winGain ?? 1 } });
    const must = (src, a, b) => { if (!src.includes(a)) throw new Error('shader chunk changed: ' + a.slice(0, 50)); return src.replace(a, b); };
    shader.vertexShader = must(shader.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vWPos;');
    shader.vertexShader = must(shader.vertexShader, '#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    const pars = must(THREE.ShaderChunk.lights_pars_begin,
      'light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );',
      // decay 拿來放「主光半徑佔弱光半徑的比例」；距離衰減換成 3 階
      'light.color *= lightDistance < pointLight.distance * pointLight.decay ? 1.0 : ( lightDistance < pointLight.distance ? uWeak : 0.0 );');
    let begin = must(THREE.ShaderChunk.lights_fragment_begin,
      'getPointLightInfo( pointLight, geometryPosition, directLight );',
      // 受光角度不漸變：朝燈的面一律整份（RE_Direct 會再乘 dotNL，這裡先除掉）
      'getPointLightInfo( pointLight, geometryPosition, directLight );\n\t\t{ float nd = dot( geometryNormal, directLight.direction ); directLight.color *= nd > uGraze ? 1.0 / nd : 0.0; }\n\t\tif ( dot( - directLight.direction, uDownV ) < uCone[ UNROLLED_LOOP_INDEX ] ) directLight.color = vec3( 0.0 );\n\t\tif ( UNROLLED_LOOP_INDEX == 3 && vWPos.z > 2.79 ) { vec3 lp = vec3( 9.6, 1.2 * uKY, 2.4 ); vec3 q = lp + ( vWPos - lp ) * ( 0.4 / max( vWPos.z - 2.4, 0.4 ) ); if ( q.y < 0.95 * uKY && q.x > 8.8 && q.x < 10.0 ) directLight.color = vec3( 0.0 ); }');   // 小夜燈到這點的連線穿過床頭櫃正面（gy 2.8）時低於櫃頂 → 被櫃子擋住；點光陰影貼圖在正面外 0.004 格內會漏（地板、抽屜縫各 2 px，Claude 驗收第 3 輪）   // 小夜燈不照地板（pixelcore 版也沒有；床頭櫃和床頭之間的縫會漏 2 px）
    begin = must(begin, 'getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\n\t\tif ( UNROLLED_LOOP_INDEX == 1 ) { float nw = dot( geometryNormal, directLight.direction ); directLight.color *= nw > 0.05 ? winMask( vWPos ) * uWinGain / nw : 0.0; }\n\t\tif ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= uAmbGain;');
    begin = must(begin, 'getAmbientLightIrradiance( ambientLightColor )', 'getAmbientLightIrradiance( ambientLightColor ) * uAmbGain');
    shader.fragmentShader = must(shader.fragmentShader, '#include <common>', `#include <common>
  varying vec3 vWPos;
  uniform float uWinGain, uWinBarH, uGraze, uGrainS, uKY, uGrain, uGrainDark, uGrainP, uDbg, uWeak, uAmbGain, uTiles, uTileW, uTileDark, uWinBar, uWinX, uWinOn;
  uniform vec4 uWin, uCone; uniform vec3 uWinDir, uDownV;
  float winMask( vec3 p ) {
    if ( uWinOn < 0.5 ) return 0.0;
    float s = ( uWinX - p.x ) / uWinDir.x; if ( s < 0.0 ) return 0.0;
    vec3 h = p + uWinDir * s;   // 打到右牆（gx = 10）的那一點：z 是 gy、y 是高度
    float ym = ( uWin.x + uWin.y ) * 0.5;
    float zm = ( uWin.z + uWin.w ) * 0.5;   // 橫的窗櫺：田字四格才讀得出是窗
    bool inWin = h.z > uWin.x && h.z < uWin.y && h.y > uWin.z && h.y < uWin.w && abs( h.z - ym ) > uWinBar * 0.5 && abs( h.y - zm ) > uWinBarH * 0.5;
    return inWin ? 1.0 : 0.0;
  }
  // 749 b：大面加一點木紋——2 px 一列、每列隨機幾段暗 1 階的短線（世界座標，換角度也黏在面上）
  float h11( float x ) { uint n = uint( int( x ) + 65536 ); n = ( n ^ 61u ) ^ ( n >> 16 ); n *= 9u; n ^= n >> 4; n *= 0x27d4eb2du; n ^= n >> 15; return float( n & 0xffffu ) / 65535.0; }   // 整數雜湊：D3D11 和 Vulkan 算出一樣
  float grainF( vec3 p ) {
    vec3 n = normalize( cross( dFdx( p ), dFdy( p ) ) ); vec3 an = abs( n );
    vec2 uv = an.y > 0.5 ? vec2( p.x, p.z ) : ( an.x > 0.5 ? vec2( p.z, p.y / uKY ) : vec2( p.x, p.y / uKY ) );
    float row = floor( uv.y * 7.0 );
    float seg = floor( uv.x * 14.0 / uGrainS + h11( row + 31.0 ) * 9.0 );
    return h11( row * 131.0 + seg * 7.0 ) > uGrainP ? uGrainDark : 1.0;
  }`);
    shader.fragmentShader = must(shader.fragmentShader, '#include <lights_pars_begin>', pars);
    shader.fragmentShader = must(shader.fragmentShader, '#include <dithering_fragment>', '#include <dithering_fragment>\nif ( uDbg > 0.5 && winMask( vWPos ) > 0.5 ) gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );');
    shader.fragmentShader = must(shader.fragmentShader, '#include <lights_fragment_begin>', begin);
    shader.fragmentShader = must(shader.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
  if ( uTiles > 0.5 ) { vec2 g = fract( vWPos.xz ); if ( g.x < uTileW || g.y < uTileW ) diffuseColor.rgb *= uTileDark; }
  if ( uGrain > 0.5 ) diffuseColor.rgb *= grainF( vWPos );`);
  }
  // 夜晚每組木頭的底光倍數（深胡桃 3.5、中間偏紅 2.5、淺暖 2、床 2.2、黑 1.6、皮 1.6）
  const NGAIN = { WOODD: num('gd', 3.5), WOODM: num('gm', 2.5), WOODL: num('gl', 2), BEDR: num('gb', 2.2), DARKR: num('gk', 1.6), TANR: 1.6 };
  const mats = new Map();
  function mat(ramp, body, o = {}) {
    const key = `${ramp}:${body}:${JSON.stringify(o)}`;
    if (mats.has(key)) return mats.get(key);
    const m = new THREE.MeshLambertMaterial({ color: col(ramp, body) });
    m.userData = { ambGain: { value: NIGHT ? (NGAIN[ramp] ?? 1) : 1 }, ...o, ramp, body };
    m.onBeforeCompile = (sh) => patchShader(sh, m);
    m.customProgramCacheKey = () => 'room244';
    mats.set(key, m);
    return m;
  }
  const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c });

  // 和 pixelcore 版同一套材質（ramp、body）
  const M = {
    wall: mat('WALLR', 4), floor: mat('FLOORR', 4, { tiles: true }), base: mat('WOODD', 3),
    door: mat('WOODD', 3), doorLine: mat('WOODD', 0), knob: mat('METALR', 4), plate: mat('WHITER', 5), dot: mat('ORANGER', 2),
    paper: mat('WHITER', 6), star: mat('ORANGER', 1), rod: mat('METALR', 3), backpack: mat('DARKR', 2), backpackHi: mat('DARKR', 3), bag: mat('TANR', 3), bagLine: mat('TANR', 1),
    metal: mat('METALR', 2), shelfBoard: mat('METALR', 3),
    white: mat('WHITER', 6), whiteSeam: mat('WHITER', 3), pink: mat('PINKR', 3),
    walnut: mat('WOODD', 4, { grain: 1 }), walnutSeam: mat('WOODD', 1), walnutIn: mat('WOODD', 1),
    oak: mat('WOODL', 4, { grain: 1 }), oakSeam: mat('WOODL', 1),
    red: mat('WOODM', 4, { grain: 1 }), redSeam: mat('WOODM', 1), nstand: mat('WOODM', 3, { grain: 1 }), oakBed: mat('WOODL', 5, { grain: 1, winGain: num('wwg', 0.3) })   /* 床框吃窗光打折：留亮面但不變燈條（Claude 驗收第 3 輪） */,
    cushion: mat('GRAYR', 3), dark: mat('DARKR', 2), darkLite: mat('DARKR', 3),
    matt: mat('BEDR', 3), quilt: mat('BEDR', 4), pillow: mat('BEDR', 5), plaid: mat('BEDR', 2), quiltLine: mat('BEDR', 3),
    shade: mat('WHITER', 5), lampMetal: mat('DARKR', 2),
    navy: mat('BEDR', 2), ink: mat('DARKR', 1), olive: mat('OLIVER', 2), muted: mat('TANR', 2), cloth: mat('WHITER', 5), blanket: mat('TANR', 4),
    pad: mat('PINKR', 2), keyLine: mat('DARKR', 3), cap: mat('METALR', 4), tissue: mat('WHITER', 6),
    toyW: mat('WHITER', 5), toyK: mat('DARKR', 2), toyR: mat('WOODM', 4), toyB: mat('BEDR', 4), toyT: mat('TANR', 3), toyO: mat('ORANGER', 2),
  };
  // 螢幕自己發光（白天也開著，網站兩種模式都亮）；夜晚進場前是關的
  const SCREEN = { off: glowMat(0x17181d), base: glowMat(col('SCREENR', 1)), baseN: glowMat(col('SCREENR', 2)), codeA: glowMat(col('SCREENR', 4)), codeB: glowMat(col('SCREENR', 3)) };
  const GLOW = { full: glowMat(col('SHADER', 2)), half: glowMat(col('SHADER', 1)) };

  // ---- 擺設（格子座標，和 pixelcore main.js 相同；B(x, y, w, d, z0, z1)）--------------------------------
  const B = (x, y, w, d, z0, z1) => ({ x, y, w, d, z0, z1 });
  const geoCache = new Map();
  /** 一個方塊；faces 可以給 [頂, +x 面, +y 面] 不同材質 @returns {THREE.Mesh} */
  function box(b, m, o = {}) {
    const g = new THREE.BoxGeometry(b.w, b.z1 - b.z0, b.d);
    const mm = o.faces ? [o.faces[1], m, o.faces[0], m, o.faces[2], m] : m;   // BoxGeometry 的面：+x −x +y −y +z −z
    const mesh = new THREE.Mesh(g, mm);
    mesh.position.set(b.x + b.w / 2, (b.z0 + b.z1) / 2, b.y + b.d / 2);
    mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
    if (o.hot) mesh.userData.hotspot = o.hot;
    (o.parent ?? root).add(mesh);
    return mesh;
  }
  const T = 1 / 14;   // 1 px 寬的線（水平方向）
  const E = 0.012;    // 貼在面上、往外凸一點
  /** 貼在 +gy 面（gy = y）上的薄片：x0～x1、z0～z1 */
  const onY = (x0, x1, y, z0, z1, m, o) => box(B(x0, y, x1 - x0, E, z0, z1), m, { cast: false, ...o });
  /** 貼在 +gx 面（gx = x）上的薄片 */
  const onX = (x, y0, y1, z0, z1, m, o) => box(B(x, y0, E, y1 - y0, z0, z1), m, { cast: false, ...o });
  /** 貼在頂面（高 z）上的薄片 */
  const onTop = (x0, y0, w, d, z, m, o) => box(B(x0, y0, w, d, z, z + 0.012), m, { cast: false, ...o });

  const hot = {};   // 熱點名稱 → 物件
  function group(name) { const g = new THREE.Group(); g.userData.hotspot = name; root.add(g); hot[name] = g; return g; }

  // 牆與地板（牆不擋太陽：太陽只當成照出三面明暗的光，和 pixelcore 版一樣）
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), M.floor);
  floor.rotation.x = -Math.PI / 2; floor.position.set(RW / 2, 0, RD / 2); floor.receiveShadow = true; root.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(RW, WALL), M.wall); back.position.set(RW / 2, WALL / 2, 0); back.receiveShadow = true; root.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(RD, WALL), M.wall); left.rotation.y = Math.PI / 2; left.position.set(0, WALL / 2, RD / 2); left.receiveShadow = true; root.add(left);
  onY(0, RW, 0, 0, 0.18, M.base); onX(0, 0, RD, 0, 0.18, M.base);   // 踢腳板

  // 後牆：門、開關
  const DOOR = { x0: 0.1, x1: 1.1, z1: 2.1 };
  box(B(DOOR.x0, 0, DOOR.x1 - DOOR.x0, 0.03, 0, DOOR.z1), M.door, { cast: false });
  for (const z of [0.25, 1.9]) onY(0.25, 0.95, 0.03, z - T / 2, z + T / 2, M.doorLine);
  for (const x of [0.25, 0.95]) onY(x - T / 2, x + T / 2, 0.03, 0.25, 1.9, M.doorLine);
  onY(0.28, 0.38, 0.03, 0.98, 1.1, M.knob);
  onY(1.5, 1.8, 0, 1.4, 1.95, M.plate); onY(1.6, 1.7, E, 1.62, 1.76, M.dot);

  const DESK = B(0.2, 3.0, 1.4, 1.8, 0, 1.05), SHELF = B(0.2, 3.0, 0.5, 1.8, 1.05, 2.95);
  const LAP_BASE = B(0.82, 3.15, 0.5, 0.56, 1.05, 1.11), LAP_LID = B(0.82, 3.15, 0.06, 0.56, 1.11, 1.51);
  const LAMP_BASE = B(1.18, 4.45, 0.3, 0.3, 1.05, 1.1), LAMP_POLE = B(1.28, 4.55, 0.1, 0.1, 1.1, 1.75), LAMP_HEAD = B(1.12, 4.3, 0.36, 0.34, 1.68, 1.82);
  const CART = B(1.8, 2.4, 2.0, 0.8, 0, 1.0), MON = B(2.2, 2.45, 0.9, 0.12, 1.0, 1.78);
  const NSTAND = B(8.8, 1.9, 1.2, 0.9, 0, 0.95), NLAMP_BASE = B(9.45, 2.25, 0.3, 0.3, 0.95, 1.02), NLAMP_SHADE = B(9.4, 2.2, 0.4, 0.4, 1.02, 1.36);
  const CABINET = B(7.5, 0, 2.5, 1.1, 0, 2.5);
  const MATT = B(4.9, 2.82, 4.62, 1.96, 0.32, 0.82), QUILT = B(4.9, 2.85, 0.85, 1.9, 0.82, 0.98), PILLOW = B(8.5, 3.0, 0.85, 1.5, 0.82, 1.04);

  const shades = [], screens = [];
  if (!SLICE) {
    // 左牆：便條、掛桿、包包
    const about = group('about');
    onX(0, 1.45, 1.95, 2.2, 2.95, M.paper, { parent: about });
    for (const [y, z] of [[1.6, 2.75], [1.8, 2.75], [1.7, 2.5]]) onX(E, y - 0.036, y + 0.036, z - 0.036, z + 0.036, M.star, { parent: about });
    box(B(0, 0.8, 0.06, 0.96, 1.58, 1.65), M.rod);
    box(B(0.04, 0.92, 0.28, 0.38, 0.64, 1.52), M.backpack, { faces: [M.backpackHi, M.backpack, M.backpack] });
    onX(0.32, 0.96, 1.26, 1.2 - T / 2, 1.2 + T / 2, M.backpackHi);
    box(B(0.04, 1.38, 0.22, 0.3, 0.92, 1.5), M.bag); onX(0.26, 1.38, 1.68, 1.3 - T / 2, 1.3 + T / 2, M.bagLine);
    // 金屬層架：4 根立柱、4 片層板、衣物
    for (const [x, y] of [[3.9, 0], [5.94, 0], [3.9, 0.84], [5.94, 0.84]]) box(B(x, y, 0.07, 0.07, 0, 2.7), M.metal);
    for (const z of [0.08, 0.92, 1.72, 2.5]) box(B(3.9, 0, 2.1, 0.9, z, z + 0.05), M.shelfBoard);
    for (const [b, m] of [[B(3.96, 0.06, 0.96, 0.78, 0.13, 0.75), M.navy], [B(4.96, 0.06, 0.96, 0.78, 0.13, 0.68), M.muted],
      [B(3.96, 0.06, 1.0, 0.78, 0.97, 1.47), M.ink], [B(5.0, 0.06, 0.9, 0.78, 0.97, 1.53), M.olive],
      [B(3.96, 0.06, 1.0, 0.78, 1.77, 2.27), M.cloth], [B(5.0, 0.06, 0.9, 0.78, 1.77, 2.23), M.muted], [B(4.0, 0.06, 1.6, 0.78, 2.55, 2.77), M.blanket]]) box(b, m);
    // 白色四抽小櫃
    box(B(6.2, 0, 1.1, 0.8, 0, 1.4), M.white);
    for (const z of [0.35, 0.7, 1.05]) onY(6.26, 7.24, 0.8, z - T / 2, z + T / 2, M.whiteSeam);
    for (const z of [0.175, 0.525, 0.875, 1.225]) onY(6.7, 6.82, 0.8, z - 0.05, z + 0.05, M.pink);
    // 高木櫃（作品集）
    const works = group('works');
    box(CABINET, M.walnut, { parent: works });
    const cy = CABINET.y + CABINET.d;
    for (const z of [0.53, 1.06, 1.6]) onY(7.56, 9.94, cy, z - T / 2, z + T / 2, M.walnutSeam, { parent: works });
    for (const z of [0.27, 0.8, 1.33]) onY(8.5, 9.0, cy, z - 0.04, z + 0.04, M.walnutSeam, { parent: works });
    onY(8.75 - T / 2, 8.75 + T / 2, cy, 1.6, 2.5, M.walnutSeam, { parent: works });
    onY(8.56, 8.64, cy, 1.96, 2.08, M.knob, { parent: works }); onY(8.86, 8.94, cy, 1.96, 2.08, M.knob, { parent: works });
    // 床頭櫃（聯絡我）＋小夜燈
    const contact = group('contact');
    box(NSTAND, M.nstand, { parent: contact });
    onY(8.86, 9.94, 2.8, 0.5 - T / 2, 0.5 + T / 2, M.redSeam, { parent: contact });
    for (const z of [0.26, 0.72]) onY(9.2, 9.6, 2.8, z - 0.04, z + 0.04, M.redSeam, { parent: contact });
    box(NLAMP_BASE, M.lampMetal, { parent: contact, cast: false });
    shades.push(box(NLAMP_SHADE, M.shade, { parent: contact, cast: false }));
  }

  // 書桌（真的桌下開口：抽屜櫃、寬抽屜、側板、背板、桌面）
  const wip = group('wip'), hobby = group('hobby');
  box(B(0.2, 3.0, 1.4, 0.62, 0, 0.92), M.oak);                 // 左邊的抽屜櫃
  box(B(0.2, 3.62, 1.4, 1.18, 0.72, 0.92), M.oak);             // 寬抽屜
  box(B(0.2, 4.72, 1.4, 0.08, 0, 0.72), M.oak);                // +gy 側板
  box(B(0.2, 3.62, 0.08, 1.1, 0, 0.72), M.oak);                // 背板
  box(B(0.2, 3.0, 1.4, 1.8, 0.92, 1.05), M.oak);               // 桌面
  for (const z of [0.23, 0.46, 0.69]) onX(1.6, 3.05, 3.57, z - T / 2, z + T / 2, M.oakSeam);
  for (const z of [0.11, 0.34, 0.57, 0.8]) onX(1.6, 3.25, 3.35, z - 0.04, z + 0.04, M.oakSeam);
  onX(1.6, 4.15, 4.25, 0.8, 0.86, M.oakSeam);
  onX(1.6, 3.0, 4.8, 0.92 - T / 2, 0.92 + T / 2, M.oakSeam); onY(0.2, 1.6, 4.8, 0.92 - T / 2, 0.92 + T / 2, M.oakSeam);
  if (!SLICE) {
    // 桌上層架：8 個真的凹格（背板＋把凹格以外的格子拼起來）
    const CUBBY = [[3.05, 3.58, 2.4, 2.86], [3.68, 4.14, 2.4, 2.86], [4.24, 4.75, 2.4, 2.86], [3.05, 4.02, 1.76, 2.28], [4.12, 4.75, 1.76, 2.28],
      [3.05, 3.5, 1.14, 1.64], [3.6, 4.3, 1.14, 1.64], [4.4, 4.75, 1.14, 1.64]];
    const back = 0.3;   // 凹格深 0.4 格（x 0.3～0.7）
    box(B(SHELF.x, SHELF.y, back - SHELF.x, SHELF.d, SHELF.z0, SHELF.z1), M.walnut, { parent: hobby });
    const ys = [...new Set([SHELF.y, SHELF.y + SHELF.d, ...CUBBY.flatMap((c) => [c[0], c[1]])])].sort((a, b) => a - b);
    const zs = [...new Set([SHELF.z0, SHELF.z1, ...CUBBY.flatMap((c) => [c[2], c[3]])])].sort((a, b) => a - b);
    for (let j = 0; j < zs.length - 1; j++) {
      let run = null;
      for (let i = 0; i < ys.length - 1; i++) {
        const cy0 = (ys[i] + ys[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
        const inside = CUBBY.some((c) => cy0 > c[0] && cy0 < c[1] && cz > c[2] && cz < c[3]);
        if (!inside) run = run ? { ...run, y1: ys[i + 1] } : { y0: ys[i], y1: ys[i + 1] };
        if ((inside || i === ys.length - 2) && run) { box(B(back, run.y0, SHELF.x + SHELF.w - back, run.y1 - run.y0, zs[j], zs[j + 1]), M.walnut, { parent: hobby }); run = null; }
      }
    }
    for (const [b, m] of [[B(0.43, 3.17, 0.12, 0.28, 2.4, 2.72), M.toyW], [B(0.43, 3.79, 0.12, 0.24, 2.4, 2.66), M.toyK], [B(0.43, 4.42, 0.1, 0.14, 2.4, 2.74), M.toyW],
      [B(0.43, 3.32, 0.12, 0.18, 1.76, 2.12), M.toyR], [B(0.43, 3.6, 0.12, 0.18, 1.76, 2.14), M.toyB], [B(0.43, 4.36, 0.12, 0.14, 1.76, 2.14), M.toyW],
      [B(0.43, 3.17, 0.14, 0.2, 1.14, 1.44), M.toyT], [B(0.43, 3.76, 0.05, 0.14, 1.14, 1.52), M.toyO], [B(0.43, 3.9, 0.05, 0.14, 1.14, 1.48), M.toyR],
      [B(0.43, 4.04, 0.05, 0.14, 1.14, 1.52), M.toyT], [B(0.43, 4.49, 0.12, 0.16, 1.14, 1.38), M.toyK]]) box(b, m, { parent: hobby });
    // 筆電
    box(LAP_BASE, M.darkLite, { parent: wip }); box(LAP_LID, M.dark, { parent: wip });
    onX(LAP_LID.x + LAP_LID.w, LAP_LID.y, LAP_LID.y + LAP_LID.d, LAP_LID.z0, LAP_LID.z1, M.darkLite, { parent: wip });
    const lap = [onX(LAP_LID.x + LAP_LID.w + E, LAP_LID.y + 0.07, LAP_LID.y + LAP_LID.d - 0.07, LAP_LID.z0 + 0.07, LAP_LID.z1 - 0.06, SCREEN.base, { parent: wip }),
      onX(LAP_LID.x + LAP_LID.w + 2 * E, LAP_LID.y + 0.14, LAP_LID.y + 0.36, 1.38 - T / 2, 1.38 + T / 2, SCREEN.codeB, { parent: wip }),
      onX(LAP_LID.x + LAP_LID.w + 2 * E, LAP_LID.y + 0.22, LAP_LID.y + 0.46, 1.26 - T / 2, 1.26 + T / 2, SCREEN.codeA, { parent: wip })];
    screens.push({ name: 'lap', meshes: lap });
  }
  // 書桌檯燈（燈罩不擋自己的光）
  box(LAMP_BASE, M.lampMetal, { cast: false }); box(LAMP_POLE, M.lampMetal, { cast: false });
  shades.push(box(LAMP_HEAD, M.shade, { cast: false }));

  if (!SLICE) {
    // 電腦推車＋外接螢幕（monitor）
    const monitor = group('monitor');
    box(CART, M.white, { parent: monitor });
    onY(1.86, 3.74, 3.2, 0.45 - T / 2, 0.45 + T / 2, M.whiteSeam, { parent: monitor }); onX(3.8, 2.46, 3.14, 0.45 - T / 2, 0.45 + T / 2, M.whiteSeam, { parent: monitor });
    onTop(2.0, 2.85, 1.62, 0.33, 1.0, M.pad, { parent: monitor });
    box(B(1.92, 2.5, 0.15, 0.15, 1.0, 1.44), M.white, { parent: monitor }); onTop(1.95, 2.53, 0.09, 0.09, 1.44, M.cap, { parent: monitor });
    box(B(3.36, 2.5, 0.32, 0.2, 1.0, 1.16), M.white, { parent: monitor }); box(B(3.48, 2.56, 0.08, 0.08, 1.16, 1.28), M.tissue, { parent: monitor });
    box(MON, M.dark, { parent: monitor });
    const mon = [onY(2.28, 3.02, 2.57, 1.1, 1.68, SCREEN.base, { parent: monitor })];
    for (const [z, x1, m] of [[1.52, 2.86, SCREEN.codeA], [1.4, 2.66, SCREEN.codeB], [1.28, 2.9, SCREEN.codeA]]) mon.push(onY(2.36, x1, 2.57 + E, z - T / 2, z + T / 2, m, { parent: monitor }));
    screens.push({ name: 'mon', meshes: mon });
    box(B(2.1, 2.9, 1.1, 0.28, 1.0, 1.05), M.dark, { parent: monitor }); onTop(2.18, 3.0, 0.94, 0.08, 1.05, M.keyLine, { parent: monitor });
    box(B(3.35, 2.95, 0.18, 0.28, 1.0, 1.06), M.dark, { parent: monitor });
  }
  // 木扶手椅
  for (const b of [B(2.5, 3.92, 0.09, 0.09, 0, 0.48), B(3.11, 3.92, 0.09, 0.09, 0, 0.48), B(2.5, 4.49, 0.09, 0.09, 0, 0.48), B(3.11, 4.49, 0.09, 0.09, 0, 0.48)]) box(b, M.red);
  box(B(2.48, 3.9, 0.72, 0.68, 0.48, 0.58), M.red); box(B(2.54, 3.96, 0.6, 0.56, 0.58, 0.66), M.cushion);
  for (const b of [B(2.48, 4.06, 0.1, 0.46, 0.66, 0.78), B(3.1, 4.06, 0.1, 0.46, 0.66, 0.78)]) box(b, M.red);
  for (const b of [B(2.5, 4.1, 0.06, 0.06, 0.58, 0.66), B(3.12, 4.1, 0.06, 0.06, 0.58, 0.66)]) box(b, M.red);   // 扶手的柱
  box(B(2.56, 4.42, 0.58, 0.06, 0.66, 1.18), M.cushion); box(B(2.46, 4.49, 0.74, 0.11, 0.55, 1.29), M.red);
  // 床：床框、床尾板、床墊（格紋）、摺被、枕頭、床頭板
  box(B(4.7, 2.7, 5.0, 2.2, 0, 0.32), M.oakBed); box(B(4.7, 2.7, 0.2, 2.2, 0, 0.62), M.oakBed);
  box(MATT, M.matt);
  for (const gx of [6.1, 7.3, 8.5]) onTop(gx - 0.036, MATT.y, 0.072, MATT.d, MATT.z1, M.plaid);
  for (const gy of [3.5, 4.15]) onTop(MATT.x, gy - 0.07, MATT.w, 0.14, MATT.z1, M.plaid);
  box(QUILT, M.quilt); onTop(QUILT.x + 0.42, QUILT.y, 0.07, QUILT.d, QUILT.z1, M.quiltLine);
  box(PILLOW, M.pillow);
  box(B(9.5, 2.7, 0.2, 2.2, 0, 1.0), M.oakBed);

  // ---- 光 ------------------------------------------------------------------------------------------
  const toLin = (h) => new THREE.Color(h);
  const amb = new THREE.AmbientLight(0xffffff, 1); scene.add(amb);
  const sun = new THREE.DirectionalLight(0xfff1dc, 1);
  const win = new THREE.DirectionalLight(parseInt(params.get('wc') || 'ffb050', 16), 1);   // 窗光偏暖，和床的冷藍分得開
  for (const l of [sun, win]) {
    l.castShadow = true; l.shadow.mapSize.set(2048, 2048);
    Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5, far: 60 });
    l.shadow.bias = num('sb', -0.001); l.shadow.normalBias = num('snb', 0.06);   // 窗光 22 度斜射床面，bias 太小會出條紋（第 1 段）
    l.target.position.set(RW / 2, 0, RD / 2); scene.add(l, l.target);
  }
  const SUN_DIR = new THREE.Vector3(num('sx', 0.5), num('sy', 1.6), num('sz', 0.2)).normalize();   // 頂面最亮、+gx 面次之、+gy 面最暗（照 pixelcore 版量的明度調）
  // 夜晚：同一盞平行光當很弱的頂上補光，方塊三面才分得開（pixelcore 版是手定三面差一兩階）
  const NIGHT_DIR = new THREE.Vector3(num('nx', 0.35), 1, num('nz', 0.15)).normalize();
  sun.position.copy(SUN_DIR).multiplyScalar(30).add(sun.target.position);
  win.position.copy(shared.uWinDir.value).multiplyScalar(30).add(win.target.position);
  if (params.get('wshadow') === '0') win.castShadow = false;
  // 夜晚 4 盞燈：位置在燈罩、螢幕前；distance＝弱光半徑、decay＝主光半徑的比例（3 階，見 patchShader）
  const WARM = new THREE.Color(1, 0.74, 0.47), COOL = new THREE.Color(0.6, 0.78, 1);
  const P3 = (gx, gy, gz) => new THREE.Vector3(gx, gz * KY, gy);
  const LAMPS = [
    { name: 'lamp', pos: P3(1.3, 4.47, 1.66), color: WARM, i: num('li', 2.2), r: num('lr', 1.7), f: num('lf', 0.5) },
    { name: 'lap', pos: P3(1.05, 3.43, 1.3), color: COOL, i: num('pi', 0.9), r: num('pr', 0.95), f: num('pf', 0.45) },
    { name: 'mon', pos: P3(2.65, 2.75, 1.4), color: COOL, i: num('mi', 1.0), r: num('mr', 1.6), f: num('mf', 0.45) },
    { name: 'bed', pos: P3(9.6, 2.4, 1.2), color: WARM, i: num('bi', 2.0), r: num('br', 2.2), f: num('bf', 0.5) },
  ];
  for (const L of LAMPS) {
    const p = new THREE.PointLight(L.color, 0, L.r, L.f);
    p.position.copy(L.pos); p.castShadow = true; p.shadow.mapSize.set(num('psm', 512), num('psm', 512)); p.shadow.bias = num('pb', -0.002); p.shadow.normalBias = num('pnb', 0); p.shadow.camera.near = 0.05;
    scene.add(p); L.light = p;
  }

  function setDay() {
    amb.color.setRGB(1, 1, 1.1); amb.intensity = num('amb', 0.35);
    sun.color.set(0xfff1dc); sun.intensity = num('sun', 2.6); win.intensity = num('wi', 7);
    for (const L of LAMPS) L.light.intensity = 0;
    for (const s of screens) s.meshes[0].material = SCREEN.base;
  }
  const NIGHT_AMB = num('ambn', 0.13);
  /** @param {{ lamp: number, lap: number, mon: number, bed: number }} lv */
  function setNight(lv) {
    amb.color.setRGB(0.9, 0.95, 1.15); amb.intensity = NIGHT_AMB;
    sun.position.copy(NIGHT_DIR).multiplyScalar(30).add(sun.target.position); sun.color.setRGB(0.8, 0.86, 1); sun.intensity = num('nfill', 0.2); win.intensity = 0;
    for (const L of LAMPS) { L.light.intensity = L.i * (lv[L.name] ?? 0); L.light.visible = true; }   // 一直留在場上，shader 的燈號（UNROLLED_LOOP_INDEX）才固定；關燈＝強度 0
    const shadeMat = (l) => (l >= 1 ? GLOW.full : l > 0 ? GLOW.half : M.shade);
    if (shades[0]) shades[shades.length - 1].material = shadeMat(lv.lamp);          // 書桌檯燈（最後加的）
    if (shades.length > 1) shades[0].material = shadeMat(lv.bed);                   // 小夜燈（先加的）
    for (const s of screens) {
      const l = lv[s.name] ?? 0;
      s.meshes.forEach((m, k) => { m.visible = k === 0 || l > 0; });
      s.meshes[0].material = l >= 1 ? SCREEN.baseN : l > 0 ? SCREEN.base : SCREEN.off;
    }
  }

  // ---- 進場（12 fps、30 格，和 pixelcore 版同一張時間表）--------------------------------------------------
  const FPS = 12;
  const levels = (f) => ({ lamp: f >= 8 ? 1 : f >= 5 ? 0.5 : 0, lap: f >= 13 ? 1 : f >= 10 ? 0.5 : 0, mon: f >= 18 ? 1 : f >= 15 ? 0.5 : 0, bed: f >= 23 ? 1 : f >= 20 ? 0.5 : 0 });
  let frame = 30;
  function draw() {
    if (NIGHT) setNight(levels(frame)); else setDay();
    camera.updateMatrixWorld(); shared.uDownV.value.set(0, -1, 0).transformDirection(camera.matrixWorldInverse);
    const t0 = performance.now();
    renderer.render(scene, camera);
    return performance.now() - t0;
  }

  // ---- 熱點（749 c）：畫面 px → 點到哪一件 ------------------------------------------------------------

  const ray = new THREE.Raycaster();
  function pick(px, py) {
    ray.setFromCamera(new THREE.Vector2((px + 0.5) / W * 2 - 1, -((py + 0.5) / H * 2 - 1)), camera);
    for (const h of ray.intersectObjects(root.children, true)) { let o = h.object; while (o && !o.userData.hotspot) o = o.parent; if (o) return o.userData.hotspot; }
    return null;
  }

  // 第一張不在這裡畫：先 prepare() 讓瀏覽器在背景編譯著色器，再由 setFrame 畫（編譯不卡住主執行緒）
  const FRAMES = 30;
  return {
    /** 背景編譯全部著色器（瀏覽器支援平行編譯時不卡主執行緒）；完成後再 setFrame */
    prepare() { return renderer.compileAsync(scene, camera); },
    W, H, NIGHT, FPS, FRAMES,
    /** 夜晚進場第 f 格（0～29；0 是燈全關、29 是全亮）。白天沒有進場 */
    setFrame(f) { frame = Math.max(1, Math.min(FRAMES, f + 1)); draw(); },
    pick,
    /** 每件家具換成一個純色畫一次，讀回 240×180 的熱點編號（0 是空白）；之後 hover 不用再畫 three */
    idMap() {
      const names = [null];
      const swap = [];
      const cache = new Map();
      root.traverse((o) => {
        if (!o.isMesh) return;
        let g = o; while (g && !g.userData.hotspot) g = g.parent;
        const name = g ? g.userData.hotspot : null;
        let id = 0;
        if (name) { id = names.indexOf(name); if (id < 0) { id = names.length; names.push(name); } }
        if (!cache.has(id)) cache.set(id, new THREE.MeshBasicMaterial({ color: new THREE.Color(id / 255, 0, 0) }));
        swap.push([o, o.material]); o.material = cache.get(id);
      });
      const bg = scene.background; scene.background = null;
      const rt = new THREE.WebGLRenderTarget(W, H);
      renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.setClearColor(0x000000, 0);
      const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      for (const [o, m] of swap) o.material = m;
      scene.background = bg; rt.dispose(); for (const m of cache.values()) m.dispose();
      const ids = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ids[y * W + x] = px[((H - 1 - y) * W + x) * 4];   // 讀回來是上下顛倒
      draw();
      return { ids, names };
    },
    dispose() {
      const mats = new Set();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
        if (o.shadow && o.shadow.map) o.shadow.map.dispose();
      });
      for (const m of mats) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
