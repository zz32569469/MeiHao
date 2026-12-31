// 橫向探索的執行層：2D 畫布做視差捲動，不在瀏覽器裡算光（場景先畫成分層圖）。
// 只在瀏覽器跑：ExploreStage 用動態 import 載入，標題與內頁不會載到這支。
//
// 場景：public/explore/<場景>/scene.json（像素交的分層圖）；還沒有時用下面的灰塊頂替，格式一樣：
//   { world, groundY, ground?: [[x, y], …], doors: [{ id, x, w, top? }], spots?: [{ id, x, y, w, stand? }],
//     start: { x }, walk: [左, 右], spriteFootRow, labels: [{ id, x, y }], shadow?,
//     layers: [{ name, p, front, day, night, frames?: { day: [...], night: [...] }, fps?, drift?: { fps, dx: [-1|0|1...] } }] }
//   p 是視差係數（1 = 跟地面一起動）；front: true 的層畫在 ALICe 前面。
//   每層高 360，寬 = world × p + 864 × (1 − p)；比這窄的舊圖照樣蓋得滿：鏡頭範圍按比例對應到每層能捲的範圍。
//   doors 是進得去的門（id = 地點 slug）；spots 是可以調查的細節（文字在 src/lib/explore-lore.ts）。
//   start 是第一次進來的出生點（從某扇門回來時站在那扇門前）；walk 是 ALICe 中心能走到的範圍；
//   labels 是網頁文字標籤的錨點（標籤的底邊中央對齊這一點）。
//   shadow：ALICe 腳下的接地影，{ rings: [{ rx, ry, mul }], dy } 或依動作 { walk: {…}, run: {…}, idle: {…} }。
//   ALICe 融進場景的主題版精靈表（像素離線算好，強度「中」）：alice/<動作>-<方向>-day.png、-night.png。

import { CAST, CHEER, SLASH, YAWN } from "@/lib/alice-moves";

export const VIEW_H = 360;
/** 畫面比 360 高時（桌機鋪滿視窗），上下最多各延伸 (MAX_H-360)/2：天空往上、最下面一排往下拉長 */
export const MAX_H = 432;
/** 視窗比較矮時（筆電扣掉瀏覽器工具列）最矮到這裡：天空頂端和最下面各裁掉一點，才不會掉回 1 倍 */
export const MIN_H = 320;
export const MIN_W = 240; // 手機直放時最窄到這裡
export const MAX_W = 864;
const FOOT_ROW = 119; // 精靈腳底在格子裡的列
const HEAD_ROW = 7; // 精靈頭頂在格子裡的列

// ---- 手感（px/s、px/s²）：起步、煞車都有一點重量，但不拖泥帶水 -------------------------------------------------
const WALK_SPEED = 80; // 走路圖一個循環（8 格）腳跨 80 px：速度 = 10 px × 每秒格數，腳才不會滑
const RUN_SPEED = 160; // 跑步圖著地時每格約 20 px，每秒 8 格
const ACCEL_WALK = 430; // 0 → 走路約 0.19 秒
const ACCEL_RUN = 480; // 0 → 跑步約 0.33 秒
const DECEL = 480; // 放開：走路約 0.17 秒停、跑步約 0.33 秒滑停
const TURN_DECEL = 640; // 反方向：先煞住再轉身
const RUN_SHEET_AT = 110; // 速度超過這個換跑步的圖
const TAP_RUN_DIST = 0.35; // 點的地方比畫面寬的這個比例還遠就用跑的
const FOCUS_PAD = 16; // 門、細節的判定範圍左右各多這麼多（走到旁邊就出現提示，不用貼上去）

// ---- 鏡頭：中間一段不跟（站著看東西時畫面不晃），走出這段才跟；往面向那邊多看一點 -----------------------------
const CAM_ZONE = 0.16; // 畫面寬的比例：ALICe 在中心左右這麼寬內鏡頭不動
const CAM_LOOK = 0.2; // 往前進方向多看約 20% 畫面寬 // 往面向那邊多看畫面寬的這個比例
const CAM_FOLLOW = 3.2; // 每秒跟上的比例（越小越沉）

// ---- ALICe 精靈（定案的走路、跑步、呼吸，左右各一張） ---------------------------------------------------------
const SHEETS = {
  walk: { file: "walk", w: 65, n: 8, fps: 8, speed: WALK_SPEED, steps: [0, 4], order: [0, 1, 2, 3, 4, 5, 6, 7] },
  run: { file: "run", w: 96, n: 8, fps: 8, speed: RUN_SPEED, steps: [0, 4], order: [0, 1, 2, 3, 4, 5, 6, 7] },
  idle: { file: "breath", w: 58, n: 4, fps: 6, speed: 0, steps: [], order: [0, 0, 0, 0, 0, 0, 1, 3, 2, 2, 3, 1] },
};

// ---- 站著做的動作（播放序、對齊、光和 ALICe 頁共用 alice-moves.ts；本體用燈城的日夜配色） ----------------------
// ax 是兩腳中間那一欄，左右兩張不一樣。只有朝右圖的動作，做的時候就朝右。
const ACTS = {
  yawn: { move: YAWN, file: "yawn", ax: { r: 31, l: 30 } },
  cheer: { move: CHEER, file: "cheer", ax: { r: 47, l: 49 } },
  slash: { move: SLASH, file: "slash", ax: { r: 87 } },
  cast: { move: CAST, file: "cast", ax: { r: 80 } },
};
const YAWN_FIRST = 12; // 站著沒動這麼多秒，打一次哈欠
const YAWN_AGAIN = 26; // 之後每隔這麼多秒再一次
const YAWN_IN = 9; // 哈欠接在呼吸播放序的這一拍（吸完氣），打完接回下一拍
const HERO_BOX = 192; // 畫她用的暫存畫布：放得下最寬的動作（揮擊 190×170）

/** 接地影的預設（像素交件：兩圈相疊，中心在腳底往下 1 格，三種動作同一組） */
const SHADOW = { rings: [{ rx: 22, ry: 2.5, mul: 0.78 }, { rx: 13, ry: 1.6, mul: 0.82 }], dy: 1 };

/** @param {string} src */
async function loadImage(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

// ---- 場景 ---------------------------------------------------------------------------------------------------------

/**
 * 日夜兩套圖：先載現在要用的那套，另一套放進 later，畫面出來之後再載（載好之前兩邊先用同一套）。
 * obj.day、obj.night 之後會被換掉，畫的時候每幀都重新讀。
 */
function pairLoader(load, night, later) {
  return async (obj, dayNames, nightNames) => {
    const now = await load(night ? nightNames : dayNames);
    obj.day = now;
    obj.night = now;
    if (dayNames === nightNames) return obj;
    later.push(() =>
      load(night ? dayNames : nightNames).then((other) => {
        if (night) obj.day = other;
        else obj.night = other;
      }),
    );
    return obj;
  };
}

/** 像素交的分層圖；抓不到就丟錯，由頁面顯示「載入不了」和重試 */
async function loadScene(base, name = "forest", night = true, later = []) {
  const dir = `${base}/explore/${name}`;
  let spec;
  try {
    const res = await fetch(`${dir}/scene.json`);
    if (!res.ok) throw new Error(`scene.json ${res.status}`);
    spec = await res.json();
  } catch (err) {
    throw new Error(`燈城場景載入不了：${err instanceof Error ? err.message : err}`);
  }
  const load = (names) => Promise.all(names.map((n) => loadImage(`${dir}/${n}`)));
  const pair = pairLoader(load, night, later);
  // 圖層和會動的小塊一起抓，不等圖層全部到了才開始抓火焰、飛蛾
  const layersP = Promise.all(
    spec.layers.map(async (l) => {
      const dayNames = l.frames?.day ?? [l.day];
      const nightNames = l.frames?.night ?? (l.night ? [l.night] : dayNames);
      // drift：整層照 dx 逐格左右挪一兩格（霧在飄），減少動態時不動
      const drift = l.drift && Array.isArray(l.drift.dx) && l.drift.dx.length ? { fps: l.drift.fps ?? 6, dx: l.drift.dx } : null;
      return pair({ name: l.name, p: l.p, front: !!l.front, fps: l.fps ?? 0, drift }, dayNames, nightNames);
    }),
  );
  // 只裁有在動的小塊：x、y 是那一層座標的左上角。
  // 兩種寫法：frames 是檔名陣列（一格一張），或給 frameW、count，frames 是一張橫排的格子圖（第 i 格從 i × frameW 開始）
  const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const spritesP = Promise.all(
    (spec.sprites ?? []).map(async (sp) => {
      const dayNames = asList(sp.frames?.day);
      const nightNames = sp.frames?.night != null ? asList(sp.frames.night) : dayNames;
      const obj = await pair({ id: sp.id, x: sp.x, y: sp.y, layer: sp.layer ?? "surface", fps: sp.fps ?? 6 }, dayNames, nightNames);
      const first = obj.day[0];
      obj.strip = sp.frameW > 0 ? { w: sp.frameW, h: sp.frameH ?? first?.height ?? 0, count: sp.count ?? 1 } : null;
      return obj;
    }),
  );
  const [layers, sprites] = await Promise.all([layersP, spritesP]);
  const lights = Array.isArray(spec.lights) ? { day: spec.lights, night: spec.lights } : spec.lights ?? null;
  return {
    name: spec.name,
    areas: spec.areas ?? [],
    sprites,
    lights,
    worldW: spec.world ?? spec.worldW,
    groundY: spec.groundY,
    ground: Array.isArray(spec.ground) && spec.ground.length > 1 ? spec.ground : null,
    doors: spec.doors ?? [],
    spots: spec.spots ?? [],
    startX: spec.start?.x,
    startCam: spec.start?.camX,
    // 畫面夠寬（看得到右邊的暖色目標）時改用的進場鏡頭；窄的畫面照 camX，起點的房子才不會被切掉
    startCamWide: spec.start?.camXWide,
    startWideMinW: spec.start?.wideMinW ?? Infinity,
    walk: spec.walk,
    footRow: spec.spriteFootRow,
    labels: spec.labels ?? [],
    shadow: spec.shadow ?? SHADOW,
    layers,
  };
}

// ---- 手把：標準配置（左類比或十字鍵走、A 調查、B 跑或關閉、Select 地圖） ------------------------------------------
function readPad() {
  const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p || !p.connected) continue;
    const b = (i) => !!p.buttons[i]?.pressed;
    const ax = Math.abs(p.axes[0] ?? 0) > 0.35 ? Math.sign(p.axes[0]) : 0;
    return {
      x: ax || (b(15) ? 1 : 0) - (b(14) ? 1 : 0),
      a: b(0) || b(12),
      b: b(1),
      run: b(1) || b(7) || b(5),
      select: b(8),
    };
  }
  return null;
}

// ---- 開一個探索畫面 -----------------------------------------------------------------------------------------------
/** 主角的走、跑、呼吸（左右各一張）；先載現在的時段，另一個時段放進 later */
async function loadHero(o, later) {
  const alice = `${o.base}/explore/alice`;
  // 先試一張主題版，沒有就整套用原檔（只多一筆 404）
  let themed = true;

  try {
    await loadImage(`${alice}/${SHEETS.walk.file}-r-${o.night ? "night" : "day"}.png`);
  } catch {
    themed = false;
  }
  /** sprites[`${動作}-${方向}`] = { ...spec, h, day, night } */
  const sprites = {};
  await Promise.all(
    Object.entries(SHEETS).flatMap(([name, spec]) =>
      ["r", "l"].map(async (dir) => {
        const base = `${alice}/${spec.file}-${dir}`;
        const obj = { ...spec };
        if (!themed) {
          const img = await loadImage(`${base}.png`);
          obj.day = img;
          obj.night = img;
        } else {
          // 先載現在的時段，另一個時段之後再載（載好之前兩邊用同一張）
          const now = await loadImage(`${base}-${o.night ? "night" : "day"}.png`);
          obj.day = now;
          obj.night = now;
          later.push(() =>
            loadImage(`${base}-${o.night ? "day" : "night"}.png`).then((img) => {
              if (o.night) obj.day = img;
              else obj.night = img;
            }),
          );
        }
        obj.h = obj.day.naturalHeight;
        sprites[`${name}-${dir}`] = obj;
      }),
    ),
  );
  return sprites;
}

/** 站著做的動作：場景出來之後才載（排在 later 最後面）。沒載到的動作就不做，不影響走動 */
function loadActs(o, later) {
  const acts = {};
  const base = `${o.base}/explore/alice`;
  const jobs = Object.entries(ACTS).map(([name, spec]) => async () => {
    const [fx, ...sides] = await Promise.all([
      Promise.all((spec.move.fx ?? []).map((f) => loadImage(`${o.base}/alice/sprites/${f.file}`))),
      ...Object.keys(spec.ax).map(async (dir) => {
        const [day, night] = await Promise.all(["day", "night"].map((t) => loadImage(`${base}/${spec.file}-${dir}-${t}.png`)));
        return [dir, { day, night }];
      }),
    ]);
    acts[name] = { ...spec, fx, sides: Object.fromEntries(sides) };
  });
  later.push(async () => {
    for (const job of jobs) await job().catch(() => {});
  });
  return acts;
}

/**
 * @param {{ canvas: HTMLCanvasElement, keySource: HTMLElement, base: string, viewW: number, night: boolean, reduced: boolean,
 *   startSlug?: string,
 *   onFocus: (t: { kind: "door" | "spot", id: string, x: number, y: number, far?: boolean } | null) => void,
 *   onInteract: (t: { kind: "door" | "spot", id: string }, walkedSince?: number) => void,
 *   onPad?: (button: "a" | "b" | "select") => void,
 *   onPadUse?: () => void,
 *   padBlocked?: () => boolean,
 *   onStep?: (kind: "walk" | "run") => void,
 *   onCamera?: (camX: number) => void,
 *   onArea?: (area: { id: string, name: string } | null) => void,
 *   onAct?: (name: string | null) => void,
 *   scene?: string }} o
 */
export async function startExplore(o) {
  /** 另一個時段的圖：畫面出來之後才載 */
  const later = [];
  // 主角和場景同時開始抓（主角不等場景的圖層）
  const heroP = loadHero(o, later);
  heroP.catch(() => {}); // 場景先失敗時不留沒接住的錯誤；下面 await 時照樣會丟
  const scene = await loadScene(o.base, o.scene, o.night, later);
  // 畫面寬：不超過最窄那層（舊圖 640 版時上限約 656，像素交 864 版之後就能到 864）
  const widest = Math.min(MAX_W, ...scene.layers.flatMap((l) => [...l.day, ...l.night].map((img) => img.width)));
  const W = Math.max(MIN_W, Math.min(widest, Math.round(o.viewW)));
  const sprites = await heroP;
  const acts = loadActs(o, later);

  const canvas = o.canvas;
  const H = Math.max(MIN_H, Math.min(MAX_H, Math.round(o.viewH || VIEW_H)));
  const OY = Math.floor((H - VIEW_H) / 2);
  const BOT = H - VIEW_H - OY;
  canvas.width = W;
  canvas.height = H;
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  g.imageSmoothingEnabled = false;

  const maxCam = Math.max(0, scene.worldW - W);
  const footRow = scene.footRow ?? FOOT_ROW;
  // 走到世界的兩端時身體不被畫面切掉：至少留半個身體寬
  const EDGE = 32; // 她的半寬加外套，走到世界邊緣也不會被畫面切到
  const walkL = Math.max(EDGE, scene.walk?.[0] ?? EDGE);
  const walkR = Math.min(scene.worldW - EDGE, scene.walk?.[1] ?? scene.worldW - EDGE);
  /** 地面高度：有折線就內插，沒有就是平的 */
  const groundAt = (x) => {
    const pts = scene.ground;
    if (!pts) return scene.groundY;
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      if (x <= x1) {
        const [x0, y0] = pts[i - 1];
        return Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1));
      }
    }
    return pts[pts.length - 1][1];
  };

  /** 進得去的門和能調查的點，一起當「可以互動的東西」 */
  const targets = [
    ...scene.doors.map((d) => ({ kind: /** @type {const} */ ("door"), id: d.id, x: d.x, w: d.w, y: d.top ?? groundAt(d.x) - 150 })),
    ...scene.spots.map((s) => ({ kind: /** @type {const} */ ("spot"), id: s.id, x: s.x, w: s.w ?? 40, y: s.y, stand: s.stand, mx: s.mx })),
  ];
  // 走不到的東西（斷口外的遠景）：判定改在指定的站位，站到那裡就能調查
  for (const t of targets) {
    const away = t.stand != null && (t.x > walkR || t.x < walkL);
    t.fx = away ? t.stand : t.x;
    t.fw = away ? 40 : t.w;
    t.far = away;
  }
  /**
   * 走不到的東西畫在遠景層（far）上，x 是鏡頭停在最右邊時的位置；
   * 鏡頭在別處時遠景捲得比較慢，換算成「現在畫面上對得上的世界 x」，◆、提示、點選都用這個
   */
  const farLayer = scene.layers.find((l) => l.name === "far");
  const xOf = (t) => {
    if (!t.far || !farLayer || maxCam <= 0) return t.x;
    const fw = (farLayer.night[0] ?? farLayer.day[0]).width;
    const pFar = t.x - scene.worldW + fw;
    const sx = Math.max(0, Math.min(fw - W, Math.round((camX * (fw - W)) / maxCam)));
    return pFar - sx + camX;
  };
  // ◆ 畫在哪裡：場景可以另外指定（mx，例：導光柱的 ◆ 放在光柱旁的暗處），面前的判定仍以東西本身（x）為中心
  const markOf = (t) => (!t.far && t.mx != null ? t.mx : xOf(t));
  /** 站在 x 時面前的東西（和每格算 focus 的規則一樣） */
  /** 站在 x 時到 t 的距離；站在它指定的站位上算 0（站位常常在東西的判定範圍外） */
  // 站位在東西旁邊、判定範圍外時：從東西到站位這一段都算面對它（中間不會斷掉一小段沒有提示）
  const distAt = (x, t) => {
    const d = Math.abs(x - t.fx);
    if (t.stand == null) return d;
    const ds = Math.abs(x - t.stand);
    if (ds < 6) return 0;
    if ((x - t.stand) * (x - t.fx) <= 0) return Math.min(d, ds, t.fw / 2 + FOCUS_PAD - 1);
    return d;
  };
  /** 站在 x 時面前的東西；byStand：是不是照站位分的（見下面） */
  const pickAt = (x) => {
    let best = null;
    let bestD = Infinity;
    const near = [];
    for (const t of targets) {
      const d = distAt(x, t);
      if (d < t.fw / 2 + FOCUS_PAD) {
        near.push(t);
        if (d < bestD) {
          best = t;
          bestD = d;
        }
      }
    }
    // 兩件疊在一起、站位分在兩邊（例：工作台和上面吊的舊鏡）時，站在兩個站位中間就看離哪個站位近，
    // 不然兩件的範圍交錯，走一小段提示會來回換好幾次
    let byStand = false;
    // 站在某件的站位上：就是那件
    for (const t of near) {
      if (t.stand != null && Math.abs(x - t.stand) < 6 && (!byStand || Math.abs(x - t.stand) < Math.abs(x - best.stand))) {
        best = t;
        byStand = true;
      }
    }
    if (byStand) return { best, bestD: 0, byStand };
    for (const t of near) {
      for (const u of near) {
        if (t === u || t.stand == null || u.stand == null || t.stand >= u.stand) continue;
        if (x <= t.stand || x >= u.stand) continue;
        const c = x - t.stand < u.stand - x ? t : u;
        if (!byStand || Math.abs(x - c.stand) < Math.abs(x - best.stand)) best = c;
        byStand = true;
      }
    }
    return { best, bestD: best ? distAt(x, best) : Infinity, byStand };
  };
  const nearestAt = (x) => pickAt(x).best;
  /** 點了東西時走到哪裡停：停在靠她那一側，不站在正前方擋住它；側邊會被旁邊的東西搶走時換另一側，都不行才站正前方 */
  const standAt = (t) => {
    if (t.kind !== "spot") return t.x;
    // 場景可以指定站哪裡（要看的重點不在正中間時，例：時刻環只亮左上那一格）
    if (t.stand != null) return Math.max(walkL, Math.min(walkR, t.stand));
    const side = hero.x <= t.x ? -1 : 1;
    // 離中心：東西半寬加她的半寬（約 18）才不會被身體蓋住，但不超出判定範圍
    const off = Math.min(t.w / 2 + 18, t.w / 2 + FOCUS_PAD - 2);
    for (const x of [t.x + side * off, t.x - side * off]) {
      if (x >= walkL && x <= walkR && nearestAt(x) === t) return x;
    }
    return t.x;
  };
  const door0 = scene.doors.find((d) => d.id === o.startSlug);
  const hero = {
    x: Math.max(walkL, Math.min(walkR, o.startX ?? door0?.x ?? scene.startX ?? scene.doors[0]?.x ?? walkL)),
    v: 0,
    dir: o.startDir === -1 ? -1 : 1,
    state: "idle",
    t: 0,
    frame: -1,
    // 重建時（視窗高度變了、轉向）走到一半的接著走
    target: /** @type {number | null} */ (o.startTarget ?? null),
    targetRun: !!o.startRun,
  };

  /** 正在做的動作；走動、調查、暫停就中斷 */
  let act = /** @type {{ name: string, side: "r" | "l", t: number, beat: number } | null} */ (null);
  /** 站著沒動的秒數，和下一次哈欠要等到幾秒 */
  let still = 0;
  let yawnAt = YAWN_FIRST;
  const endAct = () => {
    if (!act) return;
    act = null;
    o.onAct?.(null);
  };
  const startAct = (name) => {
    const a = acts[name];
    if (!a || act || reduced || paused || hero.state !== "idle" || Math.abs(hero.v) > 0.5 || hero.target != null) return false;
    const want = hero.dir > 0 ? "r" : "l";
    const side = a.sides[want] ? want : "r";
    hero.dir = side === "r" ? 1 : -1;
    act = { name, side, t: 0, beat: 0 };
    o.onAct?.(name);
    return true;
  };

  const clampCam = (x) => Math.max(0, Math.min(maxCam, x));
  let look = 0; // 目前往前多看的量（慢慢轉向）
  let camHold = true; // 進場的鏡頭位置留到她第一次動（進場鏡頭可以比死區偏右一點）
  const camGoal = (cur) => {
    const focus = hero.x + look - W / 2;
    const zone = W * CAM_ZONE;
    if (focus > cur + zone) return clampCam(focus - zone);
    if (focus < cur - zone) return clampCam(focus + zone);
    return cur;
  };
  /** 減少動態：不連續捲動。走到畫面邊緣 15% 才換，換完她站在新畫面的前 25%（不會切到半個人、不會在交界來回跳） */
  const camPage = () => {
    let c = camX;
    if (hero.x > c + W * 0.85) c = clampCam(Math.round(hero.x - W * 0.25));
    else if (hero.x < c + W * 0.15) c = clampCam(Math.round(hero.x - W * 0.75));
    // 面前那件被畫面邊切掉時也翻一次，翻到整件看得到（她仍留在畫面裡）
    if (focus && !focus.far) {
      const l = focus.x - focus.w / 2 - 8;
      const r = focus.x + focus.w / 2 + 8;
      if (r > c + W) c = clampCam(Math.round(Math.min(r - W * 0.85, hero.x - W * 0.1)));
      else if (l < c) c = clampCam(Math.round(Math.max(l - W * 0.15, hero.x - W * 0.9)));
    }
    return c;
  };
  let night = o.night;
  let reduced = o.reduced;
  let paused = false;
  // 重建時接著原本的鏡頭；第一次進來用場景給的起始鏡頭（從門回來時對著那扇門）
  // 畫面很窄（手機直放）時，場景給的起始鏡頭會把前方的燈切掉：改成她站在畫面中間偏右，往前的路看得到
  const wideCam = scene.startCamWide != null && W >= scene.startWideMinW ? scene.startCamWide : scene.startCam;
  const sceneCam = wideCam != null && W >= 480 ? wideCam : hero.x - W * 0.55;
  let camX = clampCam(o.startCam ?? (door0 ? hero.x - W / 2 : sceneCam));
  // 重建時接著原本的鏡頭，但畫面變窄（橫放轉直放）裝不下她時，收回讓她站在畫面裡
  if (o.startCam != null && (hero.x < camX + W * 0.15 || hero.x > camX + W * 0.85)) camX = clampCam(Math.round(hero.x - W / 2));
  // undefined：第一幀一定會送一次 onFocus（重建後舊的提示才會收掉）
  let focus = /** @type {(typeof targets)[number] | null | undefined} */ (undefined);

  // ---- 按鍵：只在探索畫面有焦點時接 ----
  const keys = new Set();
  let wantInteract = false;
  /** 太靠近要調查的東西時，先走到旁邊再打開（不站在正前方擋住它） */
  // 重建時（走去調查的途中改了視窗高度）接著走，走到站位照樣打開
  let pendingInteract = /** @type {(typeof targets)[number] | null} */ (
    (o.startPending && targets.find((t) => t.kind === "spot" && t.id === o.startPending)) || null
  );
  /** 開始走去調查的時間（performance.now）：走到時交給頁面判斷途中焦點有沒有離開 */
  let pendingAt = pendingInteract ? (o.startPendingAt ?? performance.now()) : 0;
  const tryInteract = (t) => {
    const sx = standAt(t);
    // 只有和她身體同高的東西才會被擋住；高過頭頂很多的（拱下的旗子、拱石）站在下面看就好
    const headY = groundAt(hero.x) - footRow + HEAD_ROW;
    const tooClose = t.y > headY - 30 && Math.abs(hero.x - t.x) < Math.abs(sx - t.x) - 2;
    const notThere = t.stand != null && Math.abs(hero.x - sx) > 4;
    if (t.kind === "spot" && (tooClose || notThere)) {
      hero.target = sx;
      hero.targetRun = false;
      pendingInteract = t;
      pendingAt = performance.now();
      return;
    }
    hero.dir = Math.sign(t.x - hero.x) || hero.dir;
    o.onInteract(t);
  };
  // 數字鍵盤關掉 NumLock 時，4、6、8 送的是方向鍵（code 仍是 Numpad4…），Enter 是 NumpadEnter：照它的意思當方向鍵、Enter
  const keyCode = (e) => (e.code.startsWith("Numpad") && e.key.startsWith("Arrow") ? e.key : e.code === "NumpadEnter" ? "Enter" : e.code);
  const onKeyDown = (e) => {
    // 對話框、按鈕這些子元素的按鍵不算（不然關對話框的 Enter 會馬上又打開它）
    // 暫停時（對話框開著、轉場）也不收，免得關對話框的那一下 Enter 在恢復後又被當成調查
    if (e.target !== o.keySource || paused) return;
    // 帶 Ctrl、Alt、Meta 的是瀏覽器的快捷鍵（Alt+← 上一頁等），不拿來走路、調查；Shift 留給跑步
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = keyCode(e);
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(k)) e.preventDefault();
    keys.add(k);
    if (!e.repeat && ["ArrowUp", "KeyW", "KeyE", "Enter", "Space"].includes(k)) wantInteract = true;
  };
  const onKeyUp = (e) => keys.delete(keyCode(e));
  const onBlur = () => keys.clear();

  // ---- 滑鼠、觸控：點一下走過去（遠的用跑的），按住拖著走；點已經在面前的東西就互動 ----
  let pointerId = -1;
  // 按住地面不放：手指停著也一直往那邊走（鏡頭跟著她走，手指下的位置一直在前面），手機窄畫面不用點很多下
  let holdX = /** @type {number | null} */ (null);
  let holdAt = 0;
  const HOLD_MS = 350; // 一般點一下不到這麼久；超過才算按住
  const toWorld = (clientX) => {
    const r = canvas.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * W + camX;
  };
  const toWorldY = (clientY) => {
    const r = canvas.getBoundingClientRect();
    return ((clientY - r.top) / r.height) * H - OY;
  };
  /** 點的地方正好是別的東西的 ◆（提示框疊在它上面時）：走過去看那一個 */
  const tapMark = (clientX, clientY) => {
    const wx = toWorld(clientX);
    const wy = toWorldY(clientY);
    const t = targets.find(
      (v) => v.kind === "spot" && v !== focus && Math.abs(wx - markOf(v)) < 10 && Math.abs(wy - (v.y - (v.far ? 14 : 6))) < 10,
    );
    if (!t) return false;
    pendingInteract = null;
    hero.target = standAt(t);
    hero.targetRun = Math.abs(hero.target - hero.x) > W * TAP_RUN_DIST;
    return true;
  };
  /** 點的高度在這件東西上：門是門頂到地面，調查點是 ◆ 上下 40 格（不再是從畫面頂到底的整條直欄） */
  const insideY = (t, wy) => (t.kind === "door" ? wy >= t.y - 8 && wy <= groundAt(xOf(t)) + 8 : Math.abs(wy - t.y) < 40);
  /** 點面前的東西：按下時先記著，放開時手指沒移動才互動（從她身上開始拖就是走路，不會按下就進門） */
  let tapHit = /** @type {{ t: (typeof targets)[number], x: number, y: number } | null} */ (null);
  /** 面前的東西換成這件的時間、說明框關掉的時間：提示剛出現、或剛連點關掉說明框時，點畫面先不直接打開下一件 */
  let focusAt = 0;
  let resumedAt = 0;
  const TAP_SETTLE_MS = 500;
  const onPointerDown = (e) => {
    if (paused || e.button !== 0) return;
    const wx = toWorld(e.clientX);
    const wy = toWorldY(e.clientY);
    // 點到的東西：左右在範圍內的裡面，離點的地方最近的（上下也算，疊在一起的分得開）
    let hit = null;
    let hitD = Infinity;
    for (const t of targets) {
      const dx = Math.abs(wx - xOf(t));
      if (dx >= Math.max(t.w / 2, 24)) continue;
      const d = dx + (t.y != null ? Math.abs(wy - t.y) : 0);
      if (d < hitD) {
        hit = t;
        hitD = d;
      }
    }
    pendingInteract = null;
    pointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    tapHit = null;
    const now = performance.now();
    if (hit && focus === hit && insideY(hit, wy) && now - focusAt > TAP_SETTLE_MS && now - resumedAt > TAP_SETTLE_MS) {
      tapHit = { t: hit, x: e.clientX, y: e.clientY };
      return;
    }
    hero.target = hit ? standAt(hit) : wx;
    hero.targetRun = Math.abs(hero.target - hero.x) > W * TAP_RUN_DIST;
    // 短按：走去點的地方或東西前面；按住不放（不論按在哪）：往手指那邊一直走
    holdX = e.clientX;
    holdAt = now;
  };
  const onPointerMove = (e) => {
    if (e.pointerId !== pointerId || paused) return;
    if (tapHit) {
      // 手指抖幾 px 還算點；移動超過就改成拖著走
      if (Math.hypot(e.clientX - tapHit.x, e.clientY - tapHit.y) < 10) return;
      tapHit = null;
    }
    hero.target = toWorld(e.clientX);
    if (holdX != null) holdX = e.clientX;
  };
  const onPointerUp = (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = -1;
    // 按住走的放開就停（不然會再走到手指最後指著的地方，鏡頭跟著她，那裡一直在前面）
    if (holdX != null && performance.now() - holdAt > HOLD_MS && !tapHit) hero.target = null;
    holdX = null;
    const t = tapHit;
    tapHit = null;
    if (t && e.type === "pointerup" && !paused && focus === t.t) tryInteract(t.t);
  };
  o.keySource.addEventListener("keydown", onKeyDown);
  o.keySource.addEventListener("keyup", onKeyUp);
  o.keySource.addEventListener("blur", onBlur);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  // 手把上一格的按鍵；null＝還沒讀過（剛載入、手把剛接上、剛從待機醒來）：第一格只記下狀態，
  // 一直按著或卡住的鍵要放開再按才算一次（不然 Select 卡住時一進燈城就被帶去地圖）
  /** @type {{ x: number, a: boolean, b: boolean, select: boolean } | null} */
  let padPrev = null;

  const update = (dt) => {
    // 輸入
    const rawPad = readPad();
    // 設定這類別的視窗開著時手把不動她、不調查、不換頁（鍵盤那邊由焦點擋）；按鍵狀態照樣記，關掉視窗時還按著的鍵不算新的一下
    const pad = rawPad && !o.padBlocked?.() ? rawPad : null;
    let ax = (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0);
    if (pad && ax === 0) ax = pad.x;
    let running = keys.has("ShiftLeft") || keys.has("ShiftRight") || !!pad?.run;
    if (pad && padPrev) {
      if ((pad.x && !padPrev.x) || (pad.a && !padPrev.a) || (pad.b && !padPrev.b) || (pad.select && !padPrev.select)) o.onPadUse?.();
      for (const b of /** @type {const} */ (["a", "b", "select"])) {
        if (pad[b] && !padPrev[b]) {
          if (b === "a" && !paused) wantInteract = true;
          else o.onPad?.(b);
        }
      }
    }
    padPrev = rawPad ? { x: rawPad.x, a: rawPad.a, b: rawPad.b, select: rawPad.select } : null;
    // 按住地面超過一下：每格照手指現在的位置重設目標，走到手指放開
    if (pointerId >= 0 && holdX != null && !tapHit && !paused && performance.now() - holdAt > HOLD_MS) {
      hero.target = toWorld(holdX);
      // 按超過一秒就是要去遠處：改用跑的
      hero.targetRun = performance.now() - holdAt > 1000 || Math.abs(hero.target - hero.x) > W * TAP_RUN_DIST;
    }
    if (paused) {
      ax = 0;
      hero.target = null;
      wantInteract = false;
      pendingInteract = null;
    }
    if (ax !== 0) {
      hero.target = null;
      pendingInteract = null;
    }
    else if (hero.target != null) {
      const dx = hero.target - hero.x;
      // 快到了就放手讓她滑停，停在點的地方；手指還按著時目標留著（拖著走）
      const stopDist = (hero.v * hero.v) / (2 * DECEL);
      if (Math.abs(dx) < 1.5) {
        if (pointerId < 0) hero.target = null;
      } else if (Math.sign(dx) === Math.sign(hero.v) && Math.abs(dx) <= stopDist) {
        // 滑行中
      } else {
        ax = Math.sign(dx);
        running = running || hero.targetRun;
      }
    }

    // 站著做的動作：一要走、要調查、開了說明框就收掉，不讓人等
    if (act) {
      if (ax !== 0 || hero.target != null || wantInteract || pendingInteract || paused || reduced) endAct();
      else {
        act.t += dt;
        act.beat = Math.floor(act.t * acts[act.name].move.fps);
        if (act.beat >= acts[act.name].move.order.length) {
          hero.t = act.name === "yawn" ? (YAWN_IN + 1) / SHEETS.idle.fps : 0;
          endAct();
        }
      }
    }
    if (act || paused || ax !== 0 || hero.target != null || wantInteract || hero.v !== 0) {
      if (!act || act.name !== "yawn") {
        still = 0;
        yawnAt = YAWN_FIRST;
      }
    } else still += dt;

    // 速度：起步、煞車、轉身
    const max = running ? RUN_SPEED : WALK_SPEED;
    if (ax !== 0) {
      if (hero.v !== 0 && Math.sign(hero.v) !== ax) {
        hero.v += ax * TURN_DECEL * dt;
      } else {
        const goal = ax * max;
        const acc = (running ? ACCEL_RUN : ACCEL_WALK) * dt;
        if (Math.abs(hero.v) > max) hero.v = Math.sign(hero.v) * Math.max(max, Math.abs(hero.v) - DECEL * dt);
        else hero.v = hero.v + Math.max(-acc, Math.min(acc, goal - hero.v));
      }
    } else {
      const dec = DECEL * dt;
      hero.v = Math.abs(hero.v) <= dec ? 0 : hero.v - Math.sign(hero.v) * dec;
    }
    const nx = hero.x + hero.v * dt;
    hero.x = Math.max(walkL, Math.min(walkR, nx));
    if (hero.x !== nx) hero.v = 0;

    // 面向：有在動就跟速度，停著就跟按的方向
    if (Math.abs(hero.v) > 4) hero.dir = Math.sign(hero.v);
    else if (ax !== 0) hero.dir = ax;
    const speed = Math.abs(hero.v);
    const state = speed >= RUN_SHEET_AT ? "run" : speed > 4 ? "walk" : "idle";
    if (state !== hero.state) {
      hero.state = state;
      hero.frame = -1;
    }
    const sheet = SHEETS[hero.state];
    // 動畫照實際速度播：慢下來時腳也跟著慢，不會滑步
    if (!act) hero.t += sheet.speed ? dt * Math.max(0.35, speed / sheet.speed) : dt;
    const k = Math.floor(hero.t * sheet.fps) % sheet.order.length;
    if (k !== hero.frame) {
      if (sheet.steps.includes(sheet.order[k]) && hero.frame !== -1) o.onStep?.(hero.state === "run" ? "run" : "walk");
      hero.frame = k;
      if (hero.state === "idle" && k === YAWN_IN && still >= yawnAt && startAct("yawn")) yawnAt = still + YAWN_AGAIN;
    }

    // 鏡頭
    if (reduced) camX = camPage();
    else {
      const lookGoal = speed > 4 ? hero.dir * W * CAM_LOOK : look;
      look += (lookGoal - look) * Math.min(1, dt * 1.6);
      if (Math.abs(hero.v) > 0.5 || hero.target != null) camHold = false;
      if (!camHold) camX += (camGoal(camX) - camX) * Math.min(1, dt * CAM_FOLLOW);
    }

    // 面前的東西：最近的那一個
    let { best, bestD, byStand } = pickAt(hero.x);
    if (focus && best !== focus && !byStand) {
      const fd = distAt(hero.x, focus);
      const fr = focus.fw / 2 + FOCUS_PAD;
      // 兩件差不多近時留在原本那件：停在兩件的邊界上時，關掉說明後提示還是剛看的那件
      if (best && fd < fr && fd <= bestD + 4) best = focus;
      // 兩件中間只隔幾步（不到 10）時，走過那一小段提示不斷掉
      else if (!best && (fd < fr + 16 || (focus.stand != null && Math.abs(hero.x - focus.stand) < 16)) && targets.some((t) => t !== focus && (distAt(hero.x, t) < t.fw / 2 + FOCUS_PAD + 16 || (t.stand != null && Math.abs(hero.x - t.stand) < 16)))) best = focus;
    }
    if (best !== focus) {
      focus = best;
      focusAt = performance.now();
      o.onFocus(best ? { kind: best.kind, id: best.id, x: best.x, y: best.y, far: !!best.far } : null);
    }
    if (pendingInteract && hero.target == null && Math.abs(hero.v) < 1) {
      const t = pendingInteract;
      pendingInteract = null;
      hero.dir = Math.sign(t.x - hero.x) || hero.dir;
      o.onInteract(t, pendingAt);
    } else if (wantInteract && focus && !pendingInteract) tryInteract(focus);
    wantInteract = false;
    // 走進哪個地點的範圍
    const ar = scene.areas.find((a) => hero.x >= a.x0 && hero.x < a.x1) ?? null;
    if (ar !== area) {
      area = ar;
      o.onArea?.(ar ? { id: ar.id, name: ar.name } : null);
    }
    // 走到右邊盡頭（後面的路還沒鋪）
    const atEnd = hero.x >= walkR - 24;
    if (atEnd !== edge) {
      edge = atEnd;
      o.onEnd?.(atEnd);
    }
  };
  let edge = false;
  /** @type {any} */
  let area = null;

  let clock = 0;
  /**
   * 畫面比場景高時，上下用圖的第一列、最後一列拉長補邊。
   * 直接拉會把那一列上的單點（星星、柱子的邊緣光）拉成一條直線，所以先換成「左右各兩格裡亮度居中的那一點」。
   */
  const edgeCache = new WeakMap();
  const edgeRow = (img, y) => {
    let pair = edgeCache.get(img);
    if (!pair) {
      pair = {};
      edgeCache.set(img, pair);
    }
    if (pair[y]) return pair[y];
    const w = img.width;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = 1;
    const cg = /** @type {CanvasRenderingContext2D} */ (c.getContext("2d", { willReadFrequently: true }));
    cg.drawImage(img, 0, y, w, 1, 0, 0, w, 1);
    try {
      const src = cg.getImageData(0, 0, w, 1);
      const out = cg.createImageData(w, 1);
      const lum = (i) => (src.data[i] + src.data[i + 1] + src.data[i + 2]) * src.data[i + 3];
      for (let x = 0; x < w; x++) {
        const near = [];
        for (let k = -2; k <= 2; k++) near.push(Math.max(0, Math.min(w - 1, x + k)) * 4);
        near.sort((i, j) => lum(i) - lum(j));
        out.data.set(src.data.subarray(near[2], near[2] + 4), x * 4);
      }
      cg.putImageData(out, 0, 0);
    } catch {
      // 讀不到像素（不會發生在同源的圖）就照原樣拉
    }
    pair[y] = c;
    return c;
  };
  const drawLayer = (l) => {
    const imgs = night ? l.night : l.day;
    const img = imgs.length > 1 && !reduced && l.fps ? imgs[Math.floor(clock * l.fps) % imgs.length] : imgs[0];
    const span = img.width - W;
    const off = maxCam > 0 ? (camX * span) / maxCam : span / 2;
    const sx = Math.max(0, Math.min(img.width - W, Math.round(off)));
    const dx = l.drift && !reduced ? l.drift.dx[Math.floor(clock * l.drift.fps) % l.drift.dx.length] : 0;
    g.drawImage(img, -sx + dx, 0);
    if (OY > 0) g.drawImage(edgeRow(img, 0), sx - dx, 0, W, 1, 0, -OY, W, OY);
    if (BOT > 0) g.drawImage(edgeRow(img, img.height - 1), sx - dx, 0, W, 1, 0, img.height, W, BOT);
    for (const sp of layerSprites.get(l.name) ?? []) {
      const fr = night ? sp.night : sp.day;
      if (!fr.length) continue;
      const x = sp.x - sx;
      if (sp.strip) {
        const { w, h, count } = sp.strip;
        if (x > W || x + w < 0) continue;
        const i = reduced ? 0 : Math.floor(clock * sp.fps) % count;
        g.drawImage(fr[0], i * w, 0, w, h, x, sp.y, w, h);
        continue;
      }
      const f = reduced ? fr[0] : fr[Math.floor(clock * sp.fps) % fr.length];
      if (x > W || x + f.width < 0) continue;
      g.drawImage(f, x, sp.y);
    }
  };
  /** @type {Map<string, any[]>} */
  const layerSprites = new Map();
  for (const sp of scene.sprites) layerSprites.set(sp.layer, [...(layerSprites.get(sp.layer) ?? []), sp]);
  /** 延伸出去的上下兩條：越往外越暗，不要讓拉長的那一排太顯眼 */
  const shade = (() => {
    if (OY <= 0 && BOT <= 0) return null;
    const grad = g.createLinearGradient(0, 0, 0, H);
    const t = OY / H;
    const b = (OY + VIEW_H) / H;
    grad.addColorStop(0, "rgba(0,0,0,0.55)");
    grad.addColorStop(t, "rgba(0,0,0,0)");
    grad.addColorStop(b, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.7)");
    return grad;
  })();
  /** 接地影：外圈先畫、內圈再疊（重疊處一起乘）。逐格判斷 (dx/rx)²+(dy/ry)² ≤ 1（dx、dy 整數），
   *  所以每列半寬無條件捨去、寬 2×半寬＋1，和像素離線算的一樣 */
  const drawShadow = (footX, footY) => {
    const sh = scene.shadow;
    if (!sh) return;
    const spec = sh.rings ? sh : sh[hero.state];
    if (!spec?.rings) return;
    const cy = Math.round(footY + (spec.dy ?? 0));
    g.save();
    g.globalCompositeOperation = "multiply";
    const rings = [...spec.rings].sort((a, b) => b.rx - a.rx);
    for (const r of rings) {
      const v = Math.round(Math.max(0, Math.min(1, r.mul)) * 255);
      g.fillStyle = `rgb(${v},${v},${v})`;
      const rows = Math.floor(r.ry);
      for (let dy = -rows; dy <= rows; dy++) {
        const half = Math.floor(r.rx * Math.sqrt(Math.max(0, 1 - (dy / r.ry) ** 2)) + 1e-9);
        g.fillRect(footX - half, cy + dy, half * 2 + 1, 1);
      }
    }
    g.restore();
  };
  // ---- ALICe 的光：不改造型，只照附近的燈調亮暗、在迎光那側加 1 格邊緣光 ----
  // 燈的影響 w = 1 − 距離／半徑；色調強度 12～22%，離燈遠時稍微壓暗（最多 10%，銀髮仍然夠亮）；
  // 夜晚附近沒有燈時，右上的冷月光勾一條冷銀邊。
  const heroCanvas = document.createElement("canvas");
  const rimCanvas = document.createElement("canvas");
  heroCanvas.width = rimCanvas.width = HERO_BOX;
  heroCanvas.height = rimCanvas.height = HERO_BOX;
  const hg = /** @type {CanvasRenderingContext2D} */ (heroCanvas.getContext("2d"));
  const rg = /** @type {CanvasRenderingContext2D} */ (rimCanvas.getContext("2d"));
  const MOON = [168, 188, 216];
  const parseColor = (c) => {
    const h = String(c ?? "#ffd9a0").replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const lightCache = new Map();
  const heroLight = (wx, wy) => {
    const list = scene.lights ? (night ? scene.lights.night : scene.lights.day) ?? [] : null;
    if (!list) return null;
    let sum = 0;
    let dir = 0;
    const col = [0, 0, 0];
    for (const L of list) {
      const w = Math.max(0, 1 - Math.hypot(L.x - wx, L.y - wy) / (L.radius || 1));
      if (!w) continue;
      if (!lightCache.has(L)) lightCache.set(L, parseColor(L.color));
      const c = lightCache.get(L);
      sum += w;
      dir += w * Math.sign(L.x - wx || 1);
      for (let i = 0; i < 3; i++) col[i] += w * c[i];
    }
    if (sum > 0.05) {
      const k = Math.min(1, sum);
      return { color: col.map((v) => Math.round(v / sum)), tint: 0.12 + 0.1 * k, rim: 0.35 + 0.35 * k, dir: dir >= 0 ? 1 : -1, dark: 0.1 * (1 - k) };
    }
    return night ? { color: MOON, tint: 0, rim: 0.4, dir: 1, dark: 0.1 } : { color: MOON, tint: 0, rim: 0, dir: 1, dark: 0.06 };
  };
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const drawHero = (img, sx, sw, sh, dx, dy, footX, footY) => {
    const lit = heroLight(hero.x, footY - 56);
    if (!lit) {
      g.drawImage(img, sx, 0, sw, sh, dx, dy, sw, sh);
      return;
    }
    // 跟隨微光：很淡的三圈，整格的橢圓疊上去（不用平滑漸層）
    g.save();
    g.globalCompositeOperation = "screen";
    g.fillStyle = rgba(lit.color, 0.035);
    for (const [rx, ry] of [[30, 46], [22, 36], [14, 24]]) {
      for (let y = -ry; y <= ry; y++) {
        const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2)));
        g.fillRect(footX - half, footY - 52 + y, half * 2 + 1, 1);
      }
    }
    g.restore();
    hg.clearRect(0, 0, HERO_BOX, HERO_BOX);
    hg.globalCompositeOperation = "source-over";
    hg.drawImage(img, sx, 0, sw, sh, 0, 0, sw, sh);
    hg.globalCompositeOperation = "source-atop";
    if (lit.dark) {
      hg.fillStyle = `rgba(0,0,0,${lit.dark})`;
      hg.fillRect(0, 0, sw, sh);
    }
    if (lit.tint) {
      hg.fillStyle = rgba(lit.color, lit.tint);
      hg.fillRect(0, 0, sw, sh);
    }
    g.drawImage(heroCanvas, 0, 0, sw, sh, dx, dy, sw, sh);
    if (lit.rim > 0) {
      // 邊緣光：自己不透明、往燈那邊一格是透明的格子
      rg.clearRect(0, 0, HERO_BOX, HERO_BOX);
      rg.globalCompositeOperation = "source-over";
      rg.drawImage(img, sx, 0, sw, sh, 0, 0, sw, sh);
      rg.globalCompositeOperation = "source-in";
      rg.fillStyle = rgba(lit.color, 1);
      rg.fillRect(0, 0, sw, sh);
      rg.globalCompositeOperation = "destination-out";
      rg.drawImage(img, sx, 0, sw, sh, -lit.dir, 0, sw, sh);
      g.save();
      g.globalAlpha = lit.rim;
      g.drawImage(rimCanvas, 0, 0, sw, sh, dx, dy, sw, sh);
      g.restore();
    }
  };

  let lastCam = NaN;
  const draw = () => {
    g.clearRect(0, 0, W, H);
    g.save();
    g.translate(0, OY);
    for (const l of scene.layers) if (!l.front) drawLayer(l);
    const s = sprites[`${hero.state}-${hero.dir > 0 ? "r" : "l"}`];
    const k = reduced && hero.state === "idle" ? 0 : Math.max(0, hero.frame);
    const footX = Math.round(hero.x - Math.round(camX));
    const footY = groundAt(hero.x);
    drawShadow(footX, footY);
    if (act) {
      const a = acts[act.name];
      const m = a.move;
      const img = a.sides[act.side][night ? "night" : "day"];
      const left = footX - a.ax[act.side];
      const top = footY - m.foot;
      // 光自己會亮，日夜都用同一張，不照場景的燈調色
      const drawFx = (behind) =>
        m.fx?.forEach((f, i) => {
          const n = f.at[act.beat];
          if (n == null || !!f.behind !== behind) return;
          g.drawImage(a.fx[i], n * f.w, 0, f.w, f.h, left + f.dx, top + f.dy, f.w, f.h);
        });
      drawFx(true);
      drawHero(img, m.order[act.beat] * m.w, m.w, m.h, left, top, footX, footY);
      drawFx(false);
    } else drawHero(night ? s.night : s.day, s.order[k] * s.w, s.w, s.h, footX - Math.round(s.w / 2), footY - footRow, footX, footY);
    for (const l of scene.layers) if (l.front) drawLayer(l);
    g.restore();
    if (shade) {
      g.fillStyle = shade;
      g.fillRect(0, 0, W, H);
    }
    const cx = Math.round(camX);
    if (cx !== lastCam) {
      lastCam = cx;
      o.onCamera?.(cx);
    }
  };

  let raf = 0;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    update(dt);
    draw();
    raf = requestAnimationFrame(frame);
  };
  draw();
  raf = requestAnimationFrame(frame);
  // 畫面出來了，再慢慢載另一個時段的圖（失敗就一直用現在這套）
  let destroyed = false;
  let laterStarted = false;
  const loadLater = () => {
    if (destroyed || laterStarted) return;
    laterStarted = true;
    Promise.all(later.map((f) => f().catch(() => {}))).catch(() => {});
  };
  const saveData = /** @type {any} */ (navigator).connection?.saveData === true;
  if (!saveData) {
    if ("requestIdleCallback" in window) window.requestIdleCallback(loadLater, { timeout: 4000 });
    else setTimeout(loadLater, 1500);
  }

  return {
    name: scene.name,
    areas: scene.areas.length > 0,
    maxWidth: Math.max(MIN_W, widest),
    width: W,
    height: H,
    offsetY: OY,
    labels: scene.labels,
    spots: scene.spots.map((s) => s.id),
    marks: targets.filter((t) => t.kind === "spot").map((t) => ({ id: t.id, x: t.mx ?? t.x, y: t.y, far: !!t.far })),
    setNight(v) {
      night = v;
      loadLater();
    },
    setReduced(v) {
      reduced = v;
    },
    /** 重建前記下位置，新的畫面接著站在這裡 */
    snapshot() {
      return { x: hero.x, cam: camX, dir: hero.dir, target: hero.target, run: hero.targetRun, pending: pendingInteract ? pendingInteract.id : null, pendingAt };
    },
    /** 她現在站的位置和頭頂的高度（世界座標），提示框用來避開她的臉 */
    hasDoor(id) {
      return scene.doors.some((d) => d.id === id);
    },
    /** 調查點的 ◆ 現在畫面上對得上的世界 x（遠景層的東西會隨鏡頭換算） */
    spotX(id) {
      const t = targets.find((v) => v.kind === "spot" && v.id === id);
      return t ? markOf(t) : 0;
    },

    heroAt() {
      return { x: hero.x, top: groundAt(hero.x) - footRow + HEAD_ROW };
    },
    /** 對話框開著、轉場時停住（ALICe 會自己滑停） */
    setPaused(v) {
      if (paused && !v) resumedAt = performance.now();
      paused = v;
      if (v) keys.clear();
    },
    /** 站著做一個動作；正在走、減少動態、圖還沒載到就不做（回傳 false） */
    act(name) {
      return startAct(name);
    },
    /** 提示按鈕被點：照目前面前的東西互動 */
    interact() {
      if (focus && !paused) tryInteract(focus);
    },
    /** 用手指、滑鼠點提示框：調查按下那時提示框上寫的那一件。她正走著時先停到它旁邊再打開（跑過一排東西時提示一直換，放開時面前可能已經是下一件） */
    interactWith(kind, id) {
      if (paused) return;
      const t = targets.find((v) => v.kind === kind && v.id === id);
      if (!t) return;
      if (t.kind !== "spot" || (t === focus && Math.abs(hero.v) < 1)) {
        tryInteract(t);
        return;
      }
      const sx = standAt(t);
      hero.target = sx;
      hero.targetRun = Math.abs(sx - hero.x) > W * TAP_RUN_DIST;
      pendingInteract = t;
      pendingAt = performance.now();
    },
    /** 提示框被點時先看點的是不是別的東西的 ◆；是的話走過去那一個，回傳 true */
    tapMark(clientX, clientY) {
      return !paused && tapMark(clientX, clientY);
    },
    /** 待機畫面蓋滿時整個停掉影格迴圈（setPaused 只停操作，畫面照畫） */
    sleep(v) {
      if (destroyed || !!v === !raf) return;
      if (v) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        last = performance.now();
        // 叫醒她的那一下手把按鍵不要接著變成調查或換頁
        padPrev = null;
        raf = requestAnimationFrame(frame);
      }
    },
    destroy() {
      destroyed = true;
      endAct();
      cancelAnimationFrame(raf);
      o.keySource.removeEventListener("keydown", onKeyDown);
      o.keySource.removeEventListener("keyup", onKeyUp);
      o.keySource.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
    },
  };
}
