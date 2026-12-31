"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/site-config";
import { LOCATIONS } from "@/lib/locations";
import { LORE } from "@/lib/explore-lore";
import { ARRIVE_KEY } from "@/lib/explore-keys";
import { useIsNight } from "@/lib/theme";
import { useReducedMotion } from "@/lib/motion";
import GameHud from "@/components/game/GameHud";
import { HUD_BACK_KEY } from "@/lib/hud-back";
import { isScreensaverOn, useScreensaverOn } from "@/lib/screensaver";
import { markNavPending } from "@/lib/nav-pending";
import type { ExploreEngine, ExploreLabel, ExploreSnap, ExploreTarget } from "./runtime";
import type { ExploreSound } from "./sound";
import { EXPLORE_SCENE } from "@/lib/explore-scene";

// 橫向探索。畫布只畫場景和 ALICe（2D 視差捲動），文字、提示、對話框、連結清單都是網頁元素：
// - 畫布不給螢幕報讀讀；旁邊的連結清單 Tab 得到、Enter 直接進頁面，不用走完整條路。
// - 按鍵只在畫面有焦點時接（←→ 走、Shift 跑、↑／E／Enter 調查或進門、Esc 標題、M 地圖、1～5 直接去那個地點）。
// - 走近門或細節才浮出提示；調查過的細節記在瀏覽器裡。
// - 第一屏整個是畫面：放大倍數照裝置的實際像素取整數，寬跟著螢幕（320～864），
//   高 360，視窗比較高時上下各延伸一點（最多 432）、比較矮時上下各裁一點（最矮 320），還有剩的才留深色邊。
// - 狀態列、地圖、聲音疊在畫面上方；地點清單平常收著，Tab 移過去才出現。

const MAX_H = 432;
const MIN_H = 320;
const MIN_W = 320;
const PORTRAIT_MIN_W = 240;
/** 直放時下面地點按鈕留的高度（CSS 像素，和 globals.css 對齊；狀態列疊在畫面上） */
const PORTRAIT_BOTTOM = 136;
const MAX_W = 864;
const LAST_KEY = "explore-last";
const SEEN_KEY = "explore-seen";
const SOUND_KEY = "explore-sound";
const AREA_KEY = "explore-area-shown";
/** 場景分段的 id 和地點 slug 不一樣的（地點列用 slug 標「在這裡」） */
const AREA_SLUG: Record<string, string> = { adventure: "blog" };
// 操作提示做過一次就不再出現（存在這台瀏覽器）：走、跑
const TIP_KEY = "explore-tips-done";
type Tip = "walk" | "run";
const TOUCH_MQ = "(hover: none) and (pointer: coarse)";
const POS_KEY = "explore-pos";

/** 不是走門離開（對話框連結、狀態列、上一頁）時記下的位置，回來站回原處 */
const readPos = (): number | undefined => {
  const x = Number(sessionStorage.getItem(POS_KEY));
  return Number.isFinite(x) && x > 0 ? x : undefined;
};

/** 場景裡的網頁文字標籤（錨點在 scene.json 的 labels） */
const LABEL_TEXT: Record<string, string> = { sign: EXPLORE_SCENE.name };

type Fit = { scale: number; viewW: number; viewH: number; dpr: number };
type Dialog = { id: string; page: number };

function measure(el: HTMLElement): Fit {
  // 都用實際像素（CSS 像素 × devicePixelRatio）算整數倍，手機 2～3 倍時可選的倍數比較多
  const dpr = window.devicePixelRatio || 1;
  const availW = el.clientWidth * dpr;
  // 手機直放：畫面窄一點、放大一級，下面留給地點按鈕
  const portrait = window.matchMedia("(orientation: portrait) and (max-width: 767px)").matches;
  const minW = portrait ? PORTRAIT_MIN_W : MIN_W;
  const cssH = portrait ? window.innerHeight - PORTRAIT_BOTTOM : window.innerHeight;
  const availH = Math.max(MIN_H, cssH * dpr);
  const fill = Math.min(availH / MIN_H, availW / minW);
  // 平常取整數倍，像素才一樣大。高解析螢幕放大瀏覽器（例 1280×720 放大 200%）時，整數倍的畫面
  // 可能只佔視窗六七成、四邊大片黑邊：這時才改用非整數倍，剛好填滿長的那邊（視野維持最大、裁得最少）。
  // 倍數取 1/8 一級，視窗高差幾 px 不會重建
  const whole = Math.max(1, Math.floor(fill));
  const wholeW = Math.max(minW, Math.min(MAX_W, Math.floor(availW / whole))) * whole;
  const wholeH = Math.max(MIN_H, Math.min(MAX_H, Math.floor(availH / whole))) * whole;
  const cover = Math.min(wholeW / availW, wholeH / availH);
  const snug = Math.floor(Math.min(fill, Math.max(availW / MAX_W, availH / MAX_H)) * 8) / 8;
  const scale = dpr > 1 && cover < 0.75 && snug > whole ? snug : whole;
  const viewW = Math.max(minW, Math.min(MAX_W, Math.floor(availW / scale)));
  const viewH = Math.max(MIN_H, Math.min(MAX_H, Math.floor(availH / scale)));
  return { scale, viewW, viewH, dpr };
}

/** 和 measure() 同一套算法，給伺服器輸出的 HTML 在 React 接手前先用：
 *  算好的畫面寬高寫進外框的 --ex-pre-w、--ex-stage-h，畫面一出來就是量完的大小（不會先撐滿再縮） */
const SIZE_SCRIPT = `(function(){try{var el=document.currentScript.parentElement,d=window.devicePixelRatio||1,aW=el.clientWidth*d,pt=matchMedia("(orientation: portrait) and (max-width: 767px)").matches,mW=pt?${PORTRAIT_MIN_W}:${MIN_W},cH=pt?innerHeight-${PORTRAIT_BOTTOM}:innerHeight,aH=Math.max(${MIN_H},cH*d),fill=Math.min(aH/${MIN_H},aW/mW),wh=Math.max(1,Math.floor(fill)),wW=Math.max(mW,Math.min(${MAX_W},Math.floor(aW/wh)))*wh,wH=Math.max(${MIN_H},Math.min(${MAX_H},Math.floor(aH/wh)))*wh,cv=Math.min(wW/aW,wH/aH),sn=Math.floor(Math.min(fill,Math.max(aW/${MAX_W},aH/${MAX_H}))*8)/8,s=d>1&&cv<0.75&&sn>wh?sn:wh,vW=Math.max(mW,Math.min(${MAX_W},Math.floor(aW/s))),vH=Math.max(${MIN_H},Math.min(${MAX_H},Math.floor(aH/s)));el.style.setProperty("--ex-pre-w",(vW*s)/d+"px");el.style.setProperty("--ex-stage-h",(vH*s)/d+"px")}catch(e){}})()`;

function readSeen(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export default function ExploreStage() {
  const router = useRouter();
  const night = useIsNight();
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ExploreEngine | null>(null);
  // 待機畫面蓋滿時引擎整個停（不畫、不跑影格迴圈），收起後接著走
  const saver = useScreensaverOn();
  useEffect(() => {
    engineRef.current?.sleep(saver);
  }, [saver]);
  const soundRef = useRef<ExploreSound | null>(null);
  const nightRef = useRef(night);
  const reducedRef = useRef(reduced);
  const camRef = useRef(0);
  const fitRef = useRef<Fit | null>(null);
  const widthRef = useRef(0);
  const offsetYRef = useRef(0);
  /** 場景圖撐得起的最大寬：螢幕再寬也一樣，就不用重建 */
  const maxWRef = useRef(Infinity);
  /** 重建前的位置（轉向、縮放視窗後接著站在原地） */
  const snapRef = useRef<ExploreSnap | null>(null);
  const labelsRef = useRef<ExploreLabel[]>([]);
  const focusRef = useRef<ExploreTarget | null>(null);
  const labelEls = useRef(new Map<string, HTMLSpanElement>());
  const marksRef = useRef<ExploreLabel[]>([]);
  const markEls = useRef(new Map<string, HTMLSpanElement>());
  const promptRef = useRef<HTMLButtonElement | null>(null);
  // 提示框站著不動時文字才變長（瀏覽器翻譯、字型晚到），尺寸一變就重新擺，不超出畫面
  const promptSizeRef = useRef<ResizeObserver | null>(null);
  const dialogStateRef = useRef<Dialog | null>(null);
  const leavingRef = useRef(false);
  /** 進門暗場結束後換頁的計時器：暗場中按了上一頁就取消 */
  const leaveTimer = useRef(0);
  const noticeAt = useRef(0);

  const [fit, setFit] = useState<Fit | null>(null);
  const [engineW, setEngineW] = useState(0);
  const [engineH, setEngineH] = useState(0);
  // 操作提示：用到的那一刻才出現一句，做到就收掉
  const [hint, setHintState] = useState<Tip | null>(null);
  const hintRef = useRef<Tip | null>(null);
  const setHint = (t: Tip | null) => {
    hintRef.current = t;
    setHintState(t);
  };
  const tipsDone = useRef<Set<string> | null>(null);
  const walkSteps = useRef(0);
  const runTipShown = useRef(false);
  // 最近一次用的是手把：提示寫手把的鈕
  const [padMode, setPadMode] = useState(false);
  const [status, setStatus] = useState<"loading" | "ok" | "fallback">("loading");
  // 載入失敗後按「重試」或網路恢復時加一，重新跑一次載入
  const [attempt, setAttempt] = useState(0);
  // 燈城的程式本身沒載到（不是場景圖）：瀏覽器會記住這次失敗，原地重試沒用，要整頁重新整理
  const codeFailRef = useRef(false);
  // 載入超過 10 秒還沒好：補一句可能是網路慢，並指出可以先用地圖
  const [slowLoad, setSlowLoad] = useState(false);
  const [labels, setLabels] = useState<ExploreLabel[]>([]);
  const [focus, setFocus] = useState<ExploreTarget | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  // 操作說明只在第一次進畫面時念；打開過說明框後，關框回到畫面只念「燈城」，不再每次重念整段
  const [helpHeard, setHelpHeard] = useState(false);
  const [spotIds, setSpotIds] = useState<string[]>([]);
  const [marks, setMarks] = useState<ExploreLabel[]>([]);
  const [atEnd, setAtEnd] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  // 地名：這次第一次浮出時大字寫城名、小字寫所在地點，之後只寫地點
  // 現在走在哪一段（地點清單把這一段標成「在這裡」）
  const [here, setHere] = useState<string | null>(null);
  const [area, setArea] = useState<{ title: string; sub?: string } | null>(null);
  const [leaving, setLeaving] = useState(false);

  const focusName = focus
    ? focus.kind === "door"
      ? LOCATIONS.find((l) => l.slug === focus.id)?.name
      : LORE[focus.id]?.name
    : undefined;
  const lore = dialog ? LORE[dialog.id] : undefined;
  const dialogY = dialog ? marks.find((m) => m.id === dialog.id)?.y : undefined;
  const found = spotIds.filter((id) => seen.includes(id)).length;

  /** 標籤和提示跟著鏡頭移動：直接改位置，不重畫 React */
  /** 點在提示框上時，底下有沒有看得到的 ◆：整顆被框蓋住、藏在她身後的不算（玩家看不到，點的是框上的字） */
  const markAt = (x: number, y: number, el0: HTMLElement): [number, number] | null => {
    const box = el0.getBoundingClientRect();
    // 桌機的提示框底色是兩端淡掉的漸層：只有最外側的留白（字前後那段，最多一成寬）淡到看得見底下的 ◆。
    // ◆ 看得見：有一部分露在框外，或落在淡掉的兩端。
    // 點在字上一律調查正對著的那件；只有點在看得見的 ◆ 上（露在框外的那顆，或點在兩端留白）才走過去那件。
    const edge = getComputedStyle(el0).backgroundImage === "none" ? 0 : Math.min(24, box.width * 0.1);
    const inBand = !edge || x <= box.left + edge || x >= box.right - edge;
    for (const [id, el] of markEls.current) {
      if (id === focusRef.current?.id || el.style.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      const cx = (r.left + r.right) / 2;
      const cy = (r.top + r.bottom) / 2;
      // ◆ 外面還有一圈框線和光暈：算進去，露出一角也算看得見
      const g = 4;
      const outY = r.top - g < box.top || r.bottom + g > box.bottom;
      const outX = r.left - g < box.left || r.right + g > box.right;
      const faded = edge > 0 && (cx <= box.left + edge || cx >= box.right - edge);
      if (!outY && !outX && !faded) continue;
      if (!outY && !outX && !inBand) continue;
      const reach = Math.max(12, r.width * 1.5);
      if (Math.abs(x - cx) < reach && Math.abs(y - cy) < reach) return [cx, cy];
    }
    return null;
  };
  const place = useCallback(() => {
    const f = fitRef.current;
    if (!f) return;
    const k = f.scale / f.dpr;
    const cam = camRef.current;
    const oy = offsetYRef.current;
    for (const l of labelsRef.current) {
      const el = labelEls.current.get(l.id);
      if (el) el.style.transform = `translate(${(l.x - cam) * k}px, ${(l.y + oy) * k}px) translate(-50%, -100%)`;
    }
    const eng = engineRef.current;
    const me = eng?.heroAt();
    for (const m of marksRef.current) {
      const mx = eng ? eng.spotX(m.id) : m.x;
      const el = markEls.current.get(m.id);
      // 面前正對著的那顆放大加亮，擠在一起時看得出指的是哪個
      const on = focusRef.current?.id === m.id;
      el?.classList.toggle("px-explore__mark--focus", on);
      // 遠景的小東西（斷口外的燈塔）比 ◆ 還小：◆ 放在它上方、不放大，免得把它整個蓋住
      const my = m.far ? m.y - 14 : m.y - 6;
      // 落在她身上的那顆（連正對著的也算）先藏起來，東西在她後面；正對著的只留上面的提示，走開再出現
      // 頭比身體窄：頭旁邊的那顆照常畫
      const half = me && my < me.top + 20 ? 14 : 22;
      const behind = !m.far && me && Math.abs(mx - me.x) < half && my > me.top - 6;
      if (el) el.style.visibility = behind ? "hidden" : "";
      if (el) el.style.transform = `translate(${Math.round((mx - cam) * k)}px, ${Math.round((my + oy) * k)}px) translate(-50%, -50%) rotate(45deg)${on && !m.far ? " scale(1.6)" : ""}`;
    }
    const t = focusRef.current;
    const p = promptRef.current;
    if (t && p) {
      // 不超出畫面左右（門在畫面邊緣時提示也看得到）；兩邊留 12px，和上排按鈕的外側對齊
      const half = p.offsetWidth / 2 + 12;
      const tx = t.kind === "spot" && eng ? eng.spotX(t.id) : t.x;
      const x = Math.max(half, Math.min(widthRef.current * k - half, (tx - cam) * k));
      // 提示的尖角停在 ◆ 上方，不壓住它；東西比她的頭低時，提示放到她頭頂上方，不蓋住臉
      // 一整片的東西（例：一串散頁）放在它的上緣上面
      const top = t.kind === "spot" ? LORE[t.id]?.top : undefined;
      const markY = top ?? (t.kind === "spot" ? t.y - (t.far ? 14 : 6) : t.y);
      const lift = t.kind === "spot" && top == null ? 14 : 6;
      const near = me && Math.abs(tx - me.x) < 60 && me.top - 4 < markY;
      const bottom = near ? (me.top - 4 + oy) * k - 6 : (markY + oy) * k - lift;
      // 提示框不壓到上排按鈕：放不下時改放在 ◆ 下面，尖角朝上
      const hud = p.parentElement?.closest(".px-explore")?.querySelector(".px-hud");
      const pb = p.offsetParent?.getBoundingClientRect();
      const hudBottom = hud && pb ? hud.getBoundingClientRect().bottom - pb.top : 0;
      const ph = p.offsetHeight;
      const pw = p.offsetWidth;
      const minTop = Math.max(4, hudBottom + 6);
      const belowTop = Math.round((t.y + oy) * k + 14);
      // 提示框不要整個蓋住旁邊還沒發現的 ◆（蓋住了，點那裡只會重開正對著的這件，旁邊那件很難點到）：
      // 先試原位，蓋到就往上抬到那顆 ◆ 上面，抬不上去改放到東西下面；都蓋到才照原位
      const covered = (top0: number) => {
        if (!pb) return [] as number[];
        const hits: number[] = [];
        for (const [id, el] of markEls.current) {
          if (id === t.id || el.style.visibility === "hidden") continue;
          const r = el.getBoundingClientRect();
          const cx = (r.left + r.right) / 2 - pb.left;
          const cy = (r.top + r.bottom) / 2 - pb.top;
          if (cx > x - pw / 2 + 4 && cx < x + pw / 2 - 4 && cy > top0 - 4 && cy < top0 + ph + 4) hits.push(r.top - pb.top);
        }
        return hits;
      };
      let below = !near && bottom - ph < minTop;
      let bottomAt = Math.max(ph + 4, bottom);
      const hits = below ? covered(belowTop) : covered(bottomAt - ph);
      if (hits.length && !below) {
        const lifted = Math.min(...hits) - 6;
        if (lifted - ph >= minTop && covered(lifted - ph).length === 0) bottomAt = lifted;
        else if (!near && covered(belowTop).length === 0) below = true;
      }
      p.classList.toggle("px-explore__prompt--below", below);
      // 對齊螢幕的實際像素：落在半格上字會糊，電腦第一次畫到時畫面還會停約 0.3 秒
      const snap = (v: number) => Math.round(v * f.dpr) / f.dpr;
      p.style.transform = `translate(${snap(x - pw / 2)}px, ${snap(below ? belowTop : bottomAt - ph)}px)`;
      // 提示被畫面邊緣推開時，尖角還是對著那個東西
      const tip = Math.max(12, Math.min(p.offsetWidth - 12, (tx - cam) * k - (x - p.offsetWidth / 2)));
      p.style.setProperty("--tip", `${Math.round(tip)}px`);
    }
  }, []);

  /** 地名浮現：每一段這次造訪只浮一次 */
  const areaTimer = useRef(0);
  const closedAt = useRef(0);
  /** 說明框翻頁的時間：剛翻到的那一下不算點到連結（連點翻頁時第二下會落在剛出現的連結上） */
  const pageAt = useRef(0);
  /** 開框的那一下點擊不算翻頁（點畫面開框時，同一下會冒到外層的翻頁處理） */
  const openedAt = useRef(0);
  /** 最近一次在畫面上按下的時間：雙擊、雙點的第二下（距開框 500ms 內）不算翻頁，不管落在說明框上還是外面 */
  const downAt = useRef(0);
  /** 那一下是不是按在說明框裡：按在外面翻了頁、說明框變高蓋到手指，放開時的點擊不能再翻一次 */
  const downInDialog = useRef(false);
  /** 焦點最近一次從畫面移到頁面上別的地方的時間 */
  const focusLeftAt = useRef(-1);
  const promptAt = useRef(0);
  /** 在提示框上按下的時間和那時提示框寫的是哪一件 */
  const promptDown = useRef<{ at: number; kind: "spot" | "door"; id: string } | null>(null);
  const byDoorRef = useRef(false);
  const showArea = useCallback((id: string, name: string) => {
    let shown: string[] = [];
    try {
      const v = JSON.parse(sessionStorage.getItem(AREA_KEY) ?? "[]");
      shown = Array.isArray(v) ? v : [];
    } catch {}
    if (shown.includes(id)) return;
    sessionStorage.setItem(AREA_KEY, JSON.stringify([...shown, id]));
    setArea(shown.length === 0 && name !== EXPLORE_SCENE.name ? { title: EXPLORE_SCENE.name, sub: name } : { title: name });
    soundRef.current?.area();
    window.clearTimeout(areaTimer.current);
    areaTimer.current = window.setTimeout(() => setArea(null), reducedRef.current ? 2200 : 3600);
  }, []);

  // ---- 進門：聲音、暗場，再換頁 ----
  const go = useCallback(
    (href: string, slug?: string, viaDoor = false) => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      if (slug) {
        sessionStorage.setItem(LAST_KEY, slug);
        sessionStorage.setItem(ARRIVE_KEY, slug);
        // 真的在門口調查進門才算走門（回來站在門前）；數字鍵和清單一樣，記下位置，回來站回原處
        byDoorRef.current = viaDoor && !!engineRef.current?.hasDoor(slug);
      }
      // 從燈城進去的那一頁，返回鍵回燈城（例：燈的說明框裡的作品連結，不先繞回作品集）
      sessionStorage.setItem(HUD_BACK_KEY, JSON.stringify({ path: href, back: "/explore", label: "燈城" }));
      engineRef.current?.setPaused(true);
      soundRef.current?.door();
      markNavPending();
      // 網路很慢、換頁一直沒完成：不要整個畫面一直黑著，還原成可以走動，換好時照樣會換過去
      window.setTimeout(() => {
        if (!leavingRef.current) return;
        leavingRef.current = false;
        setLeaving(false);
        if (!dialogStateRef.current) engineRef.current?.setPaused(false);
      }, 6000);
      if (reducedRef.current) router.push(href);
      else {
        setLeaving(true);
        leaveTimer.current = window.setTimeout(() => {
          leaveTimer.current = 0;
          router.push(href);
        }, 380);
      }
    },
    [router],
  );
  const enterDoor = useCallback(
    (slug: string, viaDoor = false) => {
      const loc = LOCATIONS.find((l) => l.slug === slug);
      if (loc) go(loc.href, slug, viaDoor);
    },
    [go],
  );

  // ---- 對話框 ----
  /** 這次說明框裡找到了最後一件：關掉後歡呼一次 */
  const allFoundRef = useRef(false);
  const spotIdsRef = useRef<string[]>([]);
  useEffect(() => {
    spotIdsRef.current = spotIds;
  }, [spotIds]);
  const openDialog = useCallback((id: string) => {
    setHelpHeard(true);
    if (!LORE[id]) return;
    engineRef.current?.setPaused(true);
    soundRef.current?.inspect();
    dialogStateRef.current = { id, page: 0 };
    openedAt.current = performance.now();
    pageAt.current = openedAt.current;
    setDialog({ id, page: 0 });
    setSeen((prev) => {
      // 寫回前先和存著的合併：回上一頁還原的舊畫面、另一個分頁，不會把別處發現的蓋掉
      const next = [...new Set([...readSeen(), ...prev, id])];
      if (next.length === prev.length) return prev;
      const all = spotIdsRef.current;
      if (all.length > 0 && all.includes(id) && all.every((s) => next.includes(s))) allFoundRef.current = true;
      localStorage.setItem(SEEN_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const closeDialog = useCallback(() => {
    const d = dialogStateRef.current;
    closedAt.current = performance.now();
    dialogStateRef.current = null;
    setDialog(null);
    engineRef.current?.setPaused(false);
    // 看到最後一頁才關的，做那件東西上寫的動作（對著霧揮一刀、送一團光過去）
    const last = d ? LORE[d.id] : undefined;
    if (allFoundRef.current) engineRef.current?.act("cheer");
    else if (d && last?.act && d.page === last.pages.length - 1) engineRef.current?.act(last.act);
    allFoundRef.current = false;
    stageRef.current?.focus({ preventScroll: true });
  }, []);
  const advance = useCallback(() => {
    const d = dialogStateRef.current;
    if (!d) return;
    const pages = LORE[d.id]?.pages.length ?? 0;
    if (d.page + 1 < pages) {
      soundRef.current?.page();
      dialogStateRef.current = { ...d, page: d.page + 1 };
      pageAt.current = performance.now();
      setDialog(dialogStateRef.current);
    } else closeDialog();
  }, [closeDialog]);

  useEffect(() => {
    if (dialog) dialogRef.current?.focus({ preventScroll: true });
  }, [dialog]);

  // 量畫面大小；寬或倍數變了才重建（轉向、視窗大幅縮放）
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () =>
      setFit((prev) => {
        const next = measure(el);
        const w = (f: Fit) => Math.min(f.viewW, maxWRef.current);
        return prev && prev.scale === next.scale && w(prev) === w(next) && prev.viewH === next.viewH && prev.dpr === next.dpr
          ? prev
          : next;
      });
    update();
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(update, 200);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(timer);
    };
  }, []);

  // 看過的細節、聲音開關：只在瀏覽器讀得到
  useEffect(() => {
    const t = window.setTimeout(() => {
      setSeen(readSeen());
      setSoundOn(localStorage.getItem(SOUND_KEY) === "on");
    }, 0);
    // 按上一頁從瀏覽器快取還原時，重讀別處新發現的
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setSeen((prev) => [...new Set([...readSeen(), ...prev])]);
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  // 聲音：建一次；真的開聲要等使用者按下（瀏覽器規定）
  useEffect(() => {
    let s: ExploreSound | null = null;
    let dead = false;
    import("./sound.js").then(({ createSound }) => {
      if (dead) return;
      s = createSound();
      s.setNight(nightRef.current);
      soundRef.current = s;
    });
    return () => {
      dead = true;
      s?.destroy();
      soundRef.current = null;
    };
  }, []);
  /** 記著「開」的人，回來後第一次按鍵或點畫面時接著響 */
  // 操作提示：做過的記在這台瀏覽器（存不了就只記這一頁）
  const tipDone = (t: Tip) => {
    if (!tipsDone.current) {
      tipsDone.current = new Set();
      try {
        for (const k of (localStorage.getItem(TIP_KEY) ?? "").split(",")) if (k) tipsDone.current.add(k);
      } catch {}
    }
    return tipsDone.current.has(t);
  };
  const markTip = (t: Tip) => {
    if (tipDone(t)) return;
    tipsDone.current?.add(t);
    try {
      localStorage.setItem(TIP_KEY, Array.from(tipsDone.current ?? []).join(","));
    } catch {}
  };
  // 每一步：走了就收掉「走」；走了一段還沒跑過，教「跑」（觸控點遠處自己會跑，不教）
  const onTipStep = (kind: "walk" | "run") => {
    markTip("walk");
    if (kind === "run") {
      markTip("run");
      if (hintRef.current) setHint(null);
      return;
    }
    if (hintRef.current === "walk") setHint(null);
    walkSteps.current += 1;
    if (walkSteps.current >= 6 && !runTipShown.current && !tipDone("run") && !window.matchMedia(TOUCH_MQ).matches) {
      runTipShown.current = true;
      setHint("run");
      // 不想跑的人不用一直看著：留 8 秒
      window.setTimeout(() => hintRef.current === "run" && setHint(null), 8000);
    }
  };
  // 引擎只在載入時建一次：每一步經由 ref 叫最新的 onTipStep
  const tipStepRef = useRef<(kind: "walk" | "run") => void>(() => {});
  useEffect(() => {
    tipStepRef.current = onTipStep;
  });
  const wakeSound = () => {
    const s = soundRef.current;
    if (s && soundOn && !s.on) s.setOn(true);
  };
  const toggleSound = (e: React.MouseEvent) => {
    // 用滑鼠點的：焦點還給畫面，方向鍵接著能走（用鍵盤按的就留在按鈕上）
    if (e.detail > 0) stageRef.current?.focus({ preventScroll: true });
    const s = soundRef.current;
    const next = !soundOn;
    if (s) s.setOn(next);
    setSoundOn(next);
    localStorage.setItem(SOUND_KEY, next ? "on" : "off");
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!fit || !canvas || !stage) return;
    fitRef.current = fit;
    const posX = readPos();
    let cancelled = false;
    let engine: ExploreEngine | null = null;
    import("./runtime.js")
      .catch((err) => {
        codeFailRef.current = true;
        throw err;
      })
      .then(({ startExplore }) =>
        startExplore({
          canvas,
          keySource: stage,
          base: BASE_PATH,
          scene: EXPLORE_SCENE.dir,
          viewW: fit.viewW,
          viewH: fit.viewH,
          night: nightRef.current,
          reduced: reducedRef.current,
          startSlug: sessionStorage.getItem(LAST_KEY) ?? undefined,
          startX: snapRef.current?.x ?? posX,
          // 站回原處時鏡頭以她為中心（超出場景時引擎會收回來）
          startCam: snapRef.current?.cam ?? (posX != null ? posX - fit.viewW / 2 : undefined),
          startTarget: snapRef.current?.target,
          startRun: snapRef.current?.run,
          startDir: snapRef.current?.dir,
          startPending: snapRef.current?.pending,
          startPendingAt: snapRef.current?.pendingAt,
          onFocus: (t) => {
            if (t && t !== focusRef.current) promptAt.current = performance.now();
            focusRef.current = t;
            setFocus(t);
            // 跑過一排東西時不要連響：一秒多最多一次
            const now = performance.now();
            if (t && now - noticeAt.current > 1200) {
              noticeAt.current = now;
              soundRef.current?.notice();
            }
          },
          onInteract: (t, walkedSince) => {
            if (t.kind === "door") enterDoor(t.id, true);
            // 走去調查的途中焦點離開了畫面（按了 Tab、開了設定）：走到了也不打開，免得把焦點搶回來或開在設定視窗後面。
            // 焦點本來就在外面、這一下才點進來的照樣打開（按下時焦點還沒移過來）
            else if (walkedSince == null || focusLeftAt.current < walkedSince) openDialog(t.id);
          },
          onPad: (b) => {
            if (dialogStateRef.current) {
              if (b === "a") advance();
              else if (b === "b") closeDialog();
            } else if (b === "select") go("/map");
          },
          // 燈城說明框以外的視窗（設定等）開著時，手把不操作背後的燈城
          padBlocked: () =>
            leavingRef.current ||
            Array.from(document.querySelectorAll('dialog[open], [aria-modal="true"]')).some(
              (el) => !el.closest(".px-explore__dialog"),
            ),
          onStep: (kind) => {
            soundRef.current?.step(kind);
            tipStepRef.current(kind);
          },
          onPadUse: () => setPadMode(true),
          onCamera: (camX) => {
            camRef.current = camX;
            place();
          },
          onArea: (a) => {
            setHere(a ? (AREA_SLUG[a.id] ?? a.id) : null);
            if (a) showArea(a.id, a.name);
          },
          onEnd: setAtEnd,
          // 做動作時先收起提示，不蓋住她；哈欠很小，提示照留
          onAct: (name) => {
            if (name && name !== "yawn") stage.dataset.acting = name;
            else delete stage.dataset.acting;
          },
        }),
      )
      .then((e: ExploreEngine) => {
        if (cancelled) {
          e.destroy();
          return;
        }
        engine = e;
        engineRef.current = e;
        widthRef.current = e.width;
        offsetYRef.current = e.offsetY;
        maxWRef.current = e.maxWidth;
        setEngineW(e.width);
        setEngineH(e.height);
        setLabels(e.labels.filter((l) => LABEL_TEXT[l.id]));
        setSpotIds(e.spots.filter((id) => LORE[id]));
        setMarks(e.marks.filter((m) => LORE[m.id]));
        setStatus("ok");
        if (isScreensaverOn()) e.sleep(true);
        // 重建時對話框還開著：維持暫停，焦點還給對話框
        if (dialogStateRef.current) {
          e.setPaused(true);
          dialogRef.current?.focus({ preventScroll: true });
        } else stage.focus({ preventScroll: true });
        // 操作提示：還沒走過就先教走
        if (!tipDone("walk")) setHint("walk");
        // 地名浮現：場景沒有分段時，第一次進來浮場景的名字（分段的由 onArea 一段一段浮）
        if (!e.areas) showArea("scene", e.name ?? EXPLORE_SCENE.name);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setStatus("fallback");
      });
    return () => {
      cancelled = true;
      if (engine) snapRef.current = engine.snapshot();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [fit, place, enterDoor, openDialog, advance, closeDialog, go, showArea, attempt]);

  // 載入很久、失敗後網路恢復
  useEffect(() => {
    if (status !== "loading") return;
    const t = window.setTimeout(() => setSlowLoad(true), 10000);
    return () => window.clearTimeout(t);
  }, [status, attempt]);
  const retry = useCallback(() => {
    if (codeFailRef.current) {
      window.location.reload();
      return;
    }
    setSlowLoad(false);
    setStatus("loading");
    setAttempt((n) => n + 1);
  }, []);
  useEffect(() => {
    if (status !== "fallback") return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [status, retry]);
  // 進門的暗場還沒結束就按瀏覽器上一頁：照上一頁走，不再進那個地點，進門前記下的東西也收掉
  useEffect(() => {
    const cancel = (e?: Event) => {
      // 按上一頁時，暗場剛結束、換頁還在路上也算；其他情況只在計時器還沒到時收
      if (!leaveTimer.current && !(e?.type === "popstate" && leavingRef.current)) return;
      window.clearTimeout(leaveTimer.current);
      leaveTimer.current = 0;
      leavingRef.current = false;
      byDoorRef.current = false;
      sessionStorage.removeItem(ARRIVE_KEY);
      sessionStorage.removeItem(HUD_BACK_KEY);
      setLeaving(false);
      if (!dialogStateRef.current) engineRef.current?.setPaused(false);
    };
    window.addEventListener("popstate", cancel);
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("popstate", cancel);
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, []);
  // 斷網時進門會整頁換頁失敗；按上一頁從瀏覽器快取還原時，暗場和暫停還留著，要清掉才能再走
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted || !leavingRef.current) return;
      leavingRef.current = false;
      setLeaving(false);
      if (!dialogStateRef.current) engineRef.current?.setPaused(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // 離開這頁：走門的回來站在那扇門前；其他方式離開的記下位置，回來站回原處
  // 重新整理不會卸載元件，也在 pagehide 記一次，免得站回上次離開時的舊位置
  useEffect(() => {
    const save = () => {
      // 引擎還在（重新整理）就直接問它；元件卸載時引擎已經收掉，用收掉前記下的快照
      const x = engineRef.current?.snapshot().x ?? snapRef.current?.x;
      // 還在載入、拿不到位置時，留著原本記的位置
      if (byDoorRef.current) sessionStorage.removeItem(POS_KEY);
      else if (x != null) {
        sessionStorage.setItem(POS_KEY, String(Math.round(x)));
        sessionStorage.removeItem(LAST_KEY);
      }
    };
    // 手機切到別的 App 後分頁可能被系統收掉、不一定送 pagehide：畫面藏起來時也記一次
    const onHidden = () => {
      if (document.visibilityState === "hidden") save();
    };
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onHidden);
      save();
    };
  }, []);

  useEffect(() => {
    labelsRef.current = labels;
    marksRef.current = marks;
    place();
  });
  // 用鍵盤的時候才畫畫面的焦點框：按過鍵標上 data-kbd，用滑鼠或觸控點了就拿掉
  useEffect(() => {
    const root = document.documentElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key.startsWith("Arrow")) root.dataset.kbd = "";
    };
    const onPointer = () => delete root.dataset.kbd;
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
      delete root.dataset.kbd;
    };
  }, []);
  // 用滑鼠點了上排的「♪」「設定」或下面的地點按鈕後，焦點留在按鈕上：接著按 ←→ 照樣走，把焦點還給畫面
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const stage = stageRef.current;
      if (!stage || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
      if (!["ArrowLeft", "ArrowRight", "KeyA", "KeyD"].includes(e.code)) return;
      const t = e.target as HTMLElement | null;
      if (!t?.closest(".px-hud--overlay, .px-explore__list")) return;
      if (dialogStateRef.current || leavingRef.current) return;
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return;
      e.preventDefault();
      stage.focus({ preventScroll: true });
      stage.dispatchEvent(
        new KeyboardEvent("keydown", { key: e.key, code: e.code, shiftKey: e.shiftKey, bubbles: true, cancelable: true }),
      );
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    nightRef.current = night;
    engineRef.current?.setNight(night);
    soundRef.current?.setNight(night);
  }, [night]);
  useEffect(() => {
    reducedRef.current = reduced;
    engineRef.current?.setReduced(reduced);
  }, [reduced]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    wakeSound();
    setPadMode(false);
    // 進門的暗場裡不再接按鍵
    if (leavingRef.current) {
      e.preventDefault();
      return;
    }
    // 對話框開著、焦點卻跑到畫面上（例如點了畫布）：按鍵照樣給對話框
    if (dialogStateRef.current) {
      // 從對話框冒上來的已經處理過了（再處理一次 Tab 會把焦點拉回去）
      if (!dialogRef.current?.contains(e.target as Node)) onDialogKey(e);
      return;
    }
    // 按住不放的連發不算（關對話框那一下 Esc 按久了，不會接著跳回標題）
    if (e.repeat) return;
    // 帶 Ctrl、Alt、Meta 的是瀏覽器或系統的快捷鍵，一律不接
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    // 數字鍵和 M 也不接 Shift（Shift 是跑步鍵，跑步時碰到數字不換頁）
    const mod = e.shiftKey;
    if (e.key === "Escape") {
      e.preventDefault();
      router.push("/");
    } else if (mod) {
      // 標成處理過，外層狀態列的 M 也不接（Shift+M 不開地圖）
      if (e.code === "KeyM") e.preventDefault();
      return;
    } else if (e.code === "KeyM") {
      e.preventDefault();
      go("/map");
    } else if (/^(Digit|Numpad)[1-5]$/.test(e.code) && /^[1-5]$/.test(e.key)) {
      // 看 key 不只看 code：數字鍵盤關掉 NumLock 時 4、6、8 是方向鍵，不是去地點
      const loc = LOCATIONS[Number(e.key) - 1];
      if (loc) enterDoor(loc.slug);
    }
  };
  const onDialogKey = (e: React.KeyboardEvent) => {
    if (e.key === "Tab") {
      // 焦點留在對話框裡：對話框本身和裡面的連結之間輪流
      const box = dialogRef.current;
      if (!box) return;
      e.preventDefault();
      const link = box.querySelector<HTMLElement>("a[href]");
      (link && document.activeElement !== link ? link : box).focus({ preventScroll: true });
      return;
    }
    e.stopPropagation();
    // 帶 Ctrl、Alt、Meta 的留給瀏覽器（Alt+→ 下一頁等），不拿來翻頁、關框
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.repeat) {
      e.preventDefault();
      return;
    }
    if (e.target instanceof HTMLAnchorElement && (e.key === "Enter" || e.key === " ")) return;
    if (["Enter", " ", "e", "E", "ArrowUp", "ArrowRight", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      advance();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDialog();
    }
  };

  const shownW = engineW || fit?.viewW || 0;
  const cssW = fit ? (shownW * fit.scale) / fit.dpr : undefined;
  const cssH = fit ? ((engineH || fit.viewH) * fit.scale) / fit.dpr : undefined;
  const lastPage = lore && dialog ? dialog.page === lore.pages.length - 1 : false;

  return (
    <div
      ref={wrapRef}
      className="px-explore"
      // 畫面的實際高度：直放時下面的地點按鈕排在剩下的空間中間
      style={cssH ? ({ "--ex-stage-h": `${cssH}px` } as React.CSSProperties) : undefined}
    >
      <script dangerouslySetInnerHTML={{ __html: SIZE_SCRIPT }} />
      <div className={`px-explore__band${dialog ? " px-explore__band--talk" : ""}`}>
        {status !== "fallback" && (
          <div
            ref={stageRef}
            data-return-focus
            className={`px-explore__stage${dialog ? " px-explore__stage--talk" : ""}${fit ? "" : " px-explore__stage--unsized"}`}
            tabIndex={0}
            role="application"
            aria-label={EXPLORE_SCENE.name}
            aria-describedby={helpHeard ? undefined : "explore-help"}
            onKeyDown={onKeyDown}
            onBlur={(e) => {
              const to = e.relatedTarget as Node | null;
              if (to && !e.currentTarget.contains(to)) focusLeftAt.current = performance.now();
            }}
            onPointerDown={(e) => {
              downAt.current = performance.now();
              downInDialog.current = !!dialogRef.current?.contains(e.target as Node);
              wakeSound();
              setPadMode(false);
              // 對話框開著時點畫面任何地方都是翻頁（點在對話框上的由對話框自己處理）
              // 剛打開或剛翻頁的 500ms 內不算：習慣點兩下的人不會一次跳過一頁
              if (dialogStateRef.current && e.button === 0 && downAt.current - pageAt.current > 500 && !dialogRef.current?.contains(e.target as Node)) {
                e.preventDefault();
                advance();
                if (dialogStateRef.current) dialogRef.current?.focus({ preventScroll: true });
              }
            }}
            style={{ width: cssW, height: cssH }}
          >
            <canvas ref={canvasRef} aria-hidden="true" style={{ width: cssW, height: cssH }} />
            {labels.map((l) => (
              <span
                key={l.id}
                ref={(el) => {
                  if (el) labelEls.current.set(l.id, el);
                  else labelEls.current.delete(l.id);
                }}
                className="px-explore__label"
                aria-hidden="true"
              >
                {LABEL_TEXT[l.id]}
              </span>
            ))}
            {/* 還沒發現的細節：一粒不動的小光點（找到就收掉） */}
            {marks
              .filter((m) => !seen.includes(m.id))
              .map((m) => (
                <span
                  key={m.id}
                  ref={(el) => {
                    if (el) markEls.current.set(m.id, el);
                    else markEls.current.delete(m.id);
                  }}
                  className="px-explore__mark"
                  style={{ width: fit ? Math.max(4, (3 * fit.scale) / fit.dpr) : 4, height: fit ? Math.max(4, (3 * fit.scale) / fit.dpr) : 4 }}
                  aria-hidden="true"
                />
              ))}
            {atEnd && !dialog && (!focus || (focus.far && seen.includes(focus.id))) && (
              <button type="button" className="px-explore__end" onClick={() => go("/map")}>
                橋斷了。
                <span className="px-explore__on-keys">
                  開
                  <span className="px-explore__end-link">
                    地圖<span className="px-hud__key">M</span>
                  </span>
                </span>
                {/* 手機直放上排沒有地圖鈕，直接說點這裡 */}
                <span className="px-explore__on-touch">
                  點這裡開<span className="px-explore__end-link">地圖</span>
                </span>
              </button>
            )}
            {focus && focusName && !dialog && (
              <button
                ref={(el) => {
                  promptRef.current = el;
                  promptSizeRef.current?.disconnect();
                  if (el) {
                    place();
                    if (typeof ResizeObserver !== "undefined") {
                      promptSizeRef.current ??= new ResizeObserver(() => place());
                      promptSizeRef.current.observe(el);
                    }
                  }
                }}
                type="button"
                tabIndex={-1}
                className="px-explore__prompt"
                onPointerDown={() => {
                  promptDown.current = { at: performance.now(), kind: focus.kind, id: focus.id };
                }}
                onClick={(e) => {
                  // 觸控時翻到最後一頁那一下的 click 會落在剛出現的提示上：剛關掉的不馬上再打開
                  const now = performance.now();
                  if (now - closedAt.current < 450) return;
                  const down = promptDown.current;
                  promptDown.current = null;
                  if (e.detail > 0) {
                    // 手指、滑鼠要是在提示框上按下的才算：點畫面後提示剛浮到手指底下、放開的那一下不算
                    if (!down || now - down.at > 1500) return;
                    // 旁邊別的 ◆ 從提示框邊上露出來、點的又是它時，走過去看那一件
                    const hit = markAt(e.clientX, e.clientY, e.currentTarget);
                    if (hit && engineRef.current?.tapMark(hit[0], hit[1])) return;
                    // 她正走著、提示一直換：照按下那時寫的那一件調查
                    engineRef.current?.interactWith(down.kind, down.id);
                    return;
                  }
                  if (now - promptAt.current < 300) return;
                  engineRef.current?.interact();
                }}
              >
                <span className="px-explore__prompt-key" aria-hidden="true">
                  <span className="px-explore__on-keys">↑</span>
                </span>
                {focus.kind === "door" ? `進入 ${focusName}` : seen.includes(focus.id) ? `再看 ${focusName}` : `調查 ${focusName}`}
              </button>
            )}
            {lore && dialog && (
              <div
                ref={dialogRef}
                className={`px-explore__dialog${lore?.low || (dialogY != null && dialogY < 150) ? " px-explore__dialog--low" : dialogY != null && dialogY < 200 ? " px-explore__dialog--mid" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="explore-dialog-name"
                aria-describedby="explore-dialog-text explore-dialog-page"
                tabIndex={-1}
                onKeyDown={onDialogKey}
                onClick={(e) => {
                  // 在提示框上連點兩下時，第二下會落在剛打開、蓋到同一處的說明框上：不算翻頁
                  if (e.detail > 0 && (!downInDialog.current || downAt.current - pageAt.current < 500)) return;
                  if (!(e.target instanceof HTMLAnchorElement)) advance();
                }}
              >
                <div className="px-explore__dialog-head">
                  <p id="explore-dialog-name" className="px-explore__dialog-name">
                    {lore.name}
                  </p>
                  {/* 多頁的不想看完也能直接關（鍵盤用 Esc，讀屏的說明裡有講，所以不放進 Tab 順序） */}
                  <button
                    type="button"
                    className="px-explore__dialog-close"
                    tabIndex={-1}
                    aria-label="關閉說明"
                    title="關閉（Esc）"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeDialog();
                    }}
                  >
                    ✕
                  </button>
                </div>
                <p id="explore-dialog-text" className="px-explore__dialog-text" aria-live="polite" aria-atomic="true">
                  {lore.pages[dialog.page]}
                </p>
                <div className="px-explore__dialog-foot">
                  {lastPage && lore.link ? (
                    <Link
                      href={lore.link.href}
                      className="px-explore__dialog-link"
                      onClick={(e) => {
                        if (e.detail > 0 && performance.now() - pageAt.current < 500) {
                          e.preventDefault();
                          e.stopPropagation();
                          return;
                        }
                        sessionStorage.setItem(HUD_BACK_KEY, JSON.stringify({ path: lore.link!.href, back: "/explore", label: "燈城" }));
                      }}
                    >
                      {lore.link.label} ▶
                    </Link>
                  ) : (
                    <span />
                  )}
                  <span id="explore-dialog-page" className="sr-only" aria-live="polite" aria-atomic="true">
                    {`第 ${dialog.page + 1} 頁，共 ${lore.pages.length} 頁。${
                      lastPage ? (lore.link ? `Tab 選「${lore.link.label}」，Enter 或 Esc 關閉。` : "Enter 或 Esc 關閉。") : "Enter 下一頁，Esc 關閉。"
                    }`}
                  </span>
                  <span className="px-explore__dialog-more" aria-hidden="true">
                    <span className="px-explore__on-keys">
                      {lastPage ? (lore.link ? "Tab 選連結　Enter 關閉" : "Enter 關閉") : "Enter 繼續"}　
                    </span>
                    <span className="px-explore__on-touch">{lastPage ? "點一下關閉" : "點一下繼續"}　</span>
                    {dialog.page + 1}／{lore.pages.length} {lastPage ? "" : "▼"}
                  </span>
                </div>
              </div>
            )}
            {area && (
              <div key={area.title + (area.sub ?? "")} className={`px-explore__area${reduced ? " px-explore__area--still" : ""}`} aria-hidden="true">
                <span className="px-explore__area-name">
                  {area.title}
                  {area.sub && <small className="px-explore__area-sub">{area.sub}</small>}
                </span>
              </div>
            )}
            {hint && (
              <p className={`px-explore__hint${reduced ? " px-explore__hint--still" : ""}`} aria-hidden="true">
                {padMode ? (
                  hint === "walk" ? (
                    <><span className="px-explore__tip-key">十字鍵</span> 走</>
                  ) : (
                    <><span className="px-explore__tip-key">B</span> 跑</>
                  )
                ) : (
                  <>
                    <span className="px-explore__on-keys">
                      <span className="px-explore__tip-key">{hint === "walk" ? "←→" : "Shift"}</span> {hint === "walk" ? "走" : "跑"}
                    </span>
                    <span className="px-explore__on-touch">點或按住地面走</span>
                  </>
                )}
              </p>
            )}
            {leaving && <div className="px-explore__fade" aria-hidden="true" />}
            {status === "loading" && (
              <p className="px-explore__loading">
                {slowLoad ? "載入中…網路較慢，先開地圖也行" : "載入中…"}
              </p>
            )}
          </div>
        )}
        {status === "fallback" && (
          <p className="px-explore__fallback">
            {EXPLORE_SCENE.name}載入不了，連上網路會自動重試。
            <span className="px-explore__fallback-wide">
              先用<Link href="/map">地圖</Link>。
            </span>
            <span className="px-explore__fallback-tall">先用下面的地點。</span>
            <button type="button" className="px-btn px-explore__retry" onClick={retry}>
              重試
            </button>
          </p>
        )}
        <GameHud title={EXPLORE_SCENE.name} back="/" backLabel="標題" overlay>
          {spotIds.length > 0 && (
            <span
              className={`px-explore__found${found === spotIds.length ? " px-explore__found--all" : ""}`}
              aria-live="polite"
            >
              {found === spotIds.length ? (
                <>
                  ✦<span className="px-explore__found-long"> 細節都找到了</span> {found}／{spotIds.length}
                </>
              ) : (
                `發現 ${found}／${spotIds.length}`
              )}
            </span>
          )}
          <Link href="/map" className="px-btn px-explore__hud-map">
            地圖<span className="px-hud__key">M</span>
          </Link>
          <button
            type="button"
            className="px-btn"
            aria-pressed={soundOn}
            aria-label={soundOn ? "聲音：開" : "聲音：關"}
            onClick={toggleSound}
          >
            {soundOn ? "♪ 開" : "♪ 關"}
          </button>
        </GameHud>
        {/* 對話框開著時，螢幕報讀的瀏覽模式也不讀到後面的清單（焦點本來就鎖在對話框裡；觸控照樣點得到） */}
        <nav aria-label="直接前往" className="px-explore__list" aria-hidden={dialog ? true : undefined}>
          <ul>
            {LOCATIONS.map((loc, i) => (
              <li key={loc.slug}>
                <Link
                  href={loc.href}
                  className="px-btn"
                  aria-current={(focus?.kind === "door" ? focus.id === loc.slug : here === loc.slug) ? "location" : undefined}
                  onClick={() => sessionStorage.setItem(LAST_KEY, loc.slug)}
                >
                  <span className="px-explore__on-keys">{i + 1}. </span>
                  {loc.name}
                </Link>
              </li>
            ))}
            {/* 手機直放上排沒有地圖鈕：放在地點後面 */}
            <li className="px-explore__list-map">
              <Link href="/map" className="px-btn">
                地圖
              </Link>
            </li>
          </ul>
          {/* 接在按鈕下面排（按鈕折成幾排都不會疊上去）；放不下時落到畫面外 */}
          <p className="px-explore__turn" aria-hidden="true">
            手機橫放，看得到更遠
          </p>
        </nav>
      </div>
      <p id="explore-help" hidden>
        ←→ 走，Shift 跑，↑、E、Enter 或空白鍵調查、進門，1～5 直接去各地點，Esc 回標題，M 開地圖。
      </p>
      <p id="explore-status" className="sr-only" aria-live="polite">
        {focus && focusName && !dialog
          ? focus.kind === "door"
            ? `${focusName}門口，按 Enter 進入。`
            : seen.includes(focus.id)
              ? `${focusName}，看過了${found === spotIds.length ? `，${spotIds.length} 件都找到了` : `，已發現 ${found}／${spotIds.length}`}。按 Enter 再看。`
              : `${focusName}。按 Enter 調查。`
          : ""}
      </p>
    </div>
  );
}
