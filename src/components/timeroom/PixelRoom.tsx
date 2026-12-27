"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useIsNight } from "@/lib/theme";
import { useReducedMotion } from "@/lib/motion";
import { useModalFocus } from "@/lib/use-modal-focus";
import { useBackdropClose } from "@/lib/use-backdrop-close";
import { BASE_PATH } from "@/lib/site-config";
import { HOTSPOT_LABEL, HOTSPOT_ORDER, RoomPanelBody, isHotspot, type HotspotId } from "./RoomPanels";

// 時光屋：three.js 像素房間（240×180，整數倍放大）。
// - 靜圖先出：不等 three，一開頁就看得到房間；three 在背景載入，第一張畫好才換上。
// - 白天／夜晚跟網站設定：切換時拆掉舊的 three、換一張新畫布重建。夜晚有 30 格的開燈進場（12 fps），減少動態時直接全亮。
// - 只在變化時重畫：白天 1 次、夜晚進場 30 次，之後 0 次；hover 描框畫在另一層 2D 畫布，用熱點 ID 圖判斷。
// - 熱點有鍵盤替代：房間下面一排按鈕。
// 手機橫放這類矮螢幕：房間放左邊、說明和家具按鈕排右邊（版面在 globals.css 的同一個 media query）
const SIDE_MQ = "(max-height: 500px) and (orientation: landscape)";
// 和 layout() 一樣的算法，給伺服器輸出的 HTML 在 React 接手前先用（結果寫進外框的 --room-scale）。
// 先用 1 倍量：預設的 2 倍在手機上比外框寬，會把按鈕列撐寬、少折一行，量出來的高度就不對
const SIZE_SCRIPT = `(function(){try{var n=document.currentScript,w=n.parentElement;w.style.setProperty('--room-scale','1');var v=w.querySelector('nav'),d=window.devicePixelRatio||1,nr=innerWidth<480,s=matchMedia('${SIDE_MQ}').matches,h=w.closest('.room-page'),aw=Math.max(240,s?(h?h.clientWidth:innerWidth)*0.5:nr?innerWidth-8:w.clientWidth),t=(s?w.firstElementChild:w).getBoundingClientRect().top+scrollY,b=s?12:(v?v.offsetHeight:60)+32,ah=Math.max(180,innerHeight-t-b),k=Math.max(1,Math.floor(Math.min(aw*d/240,ah*d/180)));w.style.setProperty('--room-scale',String(k/d))}catch(e){}})()`;
const W = 240;
const H = 180;
const FPS = 12;
const OUTLINE: [number, number, number] = [0xe8, 0xc4, 0xa4];

type Engine = {
  prepare: () => Promise<unknown>;
  setFrame: (f: number) => void;
  idMap: () => { ids: Uint8Array; names: (string | null)[] };
  dispose: () => void;
  FRAMES: number;
};

const ROOM_ALT = "時光屋：書桌、電腦推車、層架、床、床頭櫃、衣櫃";

export default function PixelRoom() {
  const night = useIsNight();
  const reduced = useReducedMotion();

  const wrapRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const hlRef = useRef<HTMLCanvasElement>(null);
  const panelBoxRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const checkMore = useCallback(() => {
    const el = panelBoxRef.current;
    setMore(!!el && el.scrollHeight - el.clientHeight - el.scrollTop > 8);
  }, []);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const idsRef = useRef<{ ids: Uint8Array; names: (string | null)[] } | null>(null);

  // 每個房間像素佔幾個 CSS px；量好之前是 null，大小用 SIZE_SCRIPT 在畫面出來前先算好的 --room-scale
  const [scale, setScale] = useState<number | null>(null);
  const mode = `${night ? "night" : "day"}-${reduced ? "still" : "anim"}`;
  const [liveMode, setLiveMode] = useState<string | null>(null); // three 第一張畫好的是哪個模式
  const live = liveMode === mode;
  const [gl2, setGl2] = useState(true);
  const [hover, setHover] = useState<HotspotId | null>(null);
  const [open, setOpen] = useState<HotspotId | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open !== null, panelRef);
  const backdrop = useBackdropClose(open !== null, () => setOpen(null));
  // 面板打開、內容長高（例：即時動態晚一點才載到）或視窗大小改變時，重算底部的「往下還有」
  useEffect(() => {
    const el = panelBoxRef.current;
    if (!open || !el) return;
    checkMore();
    const ro = new ResizeObserver(checkMore);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => ro.disconnect();
  }, [open, checkMore]);

  const willAnimate = night && !reduced && gl2;

  // ---- 整數倍放大：以裝置像素算，取放得下的最大整數倍 ------------------------------------------------
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const layout = () => {
      const dpr = window.devicePixelRatio || 1;
      // 窄螢幕（手機）拿掉外框、可以吃進頁面左右的內距，房間才放得到 3 個裝置像素（375 寬放 360）
      const narrow = window.innerWidth < 480;
      // 橫放矮螢幕：外框變成 display: contents（沒有自己的大小），房間最多佔頁面寬度一半（右欄說明才不會折成三行）、從頁面內容頂端排到底
      const side = window.matchMedia(SIDE_MQ).matches;
      const host = wrap.closest(".room-page");
      const availW = Math.max(W, side ? (host?.clientWidth ?? window.innerWidth) * 0.5 : narrow ? window.innerWidth - 8 : wrap.clientWidth);
      // 一屏放完：扣掉房間上方（狀態列、說明、時間軸）和下方按鈕列，不出捲軸
      const top = ((side ? boxRef.current : null) ?? wrap).getBoundingClientRect().top + window.scrollY;
      const below = side ? 12 : (navRef.current?.offsetHeight ?? 60) + 16 + 16;
      const availH = Math.max(H, window.innerHeight - top - below);
      const k = Math.max(1, Math.floor(Math.min((availW * dpr) / W, (availH * dpr) / H)));
      setScale(k / dpr);
    };
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(wrap);
    const host = wrap.closest(".room-page");
    if (host) ro.observe(host);
    window.addEventListener("resize", layout);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", layout);
    };
  }, []);

  // ---- three 背景載入；白天夜晚或減少動態一變就重建 --------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    let engine: Engine | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    idsRef.current = null;

    const canvas = canvasRef.current;
    let ok = false;
    try {
      ok = !!document.createElement("canvas").getContext("webgl2");
    } catch {}
    if (!ok) {
      Promise.resolve().then(() => !cancelled && setGl2(false)); // 沒有 WebGL2：留最後一格的靜圖
      return () => {
        cancelled = true;
      };
    }
    if (!canvas) return;

    import("./roomEngine")
      .then(({ createRoom }) => {
        if (cancelled) return;
        const eng = createRoom({ canvas, night }) as Engine;
        engine = eng;
        return eng
          .prepare()
          .catch(() => {})
          .then(() => {
            if (cancelled) return;
            if (night && !reduced) {
              let f = 0;
              eng.setFrame(0);
              setLiveMode(mode);
              const step = () => {
                if (cancelled) return;
                f += 1;
                eng.setFrame(f);
                if (f < eng.FRAMES - 1) timer = setTimeout(step, 1000 / FPS);
              };
              timer = setTimeout(step, 1000 / FPS);
            } else {
              eng.setFrame(eng.FRAMES - 1);
              setLiveMode(mode);
            }
            // 熱點圖要多畫兩次再讀回：等第一張畫好、主執行緒空下來再算（之前點房間的話，下面的按鈕照樣能用）
            const later = (cb: () => void) =>
              "requestIdleCallback" in window ? window.requestIdleCallback(cb, { timeout: 1500 }) : setTimeout(cb, 300);
            later(() => {
              if (!cancelled) idsRef.current = eng.idMap();
            });
          });
      })
      .catch((e) => {
        console.warn("時光屋的 three 沒載入，留靜圖", e);
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      engine?.dispose();
    };
  }, [night, reduced, mode]);

  // ---- hover／聚焦：只在 2D 圖層描外框（1 px，畫在家具外側） -----------------------------------------
  useEffect(() => {
    const hl = hlRef.current;
    const ctx = hl?.getContext("2d");
    if (!hl || !ctx) return;
    ctx.clearRect(0, 0, W, H);
    const map = idsRef.current;
    if (!hover || !map || !live) return;
    const id = map.names.indexOf(hover);
    if (id < 1) return;
    const { ids } = map;
    const img = ctx.createImageData(W, H);
    const at = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && ids[y * W + x] === id;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (at(x, y)) continue;
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) {
          const i = (y * W + x) * 4;
          img.data[i] = OUTLINE[0];
          img.data[i + 1] = OUTLINE[1];
          img.data[i + 2] = OUTLINE[2];
          img.data[i + 3] = 255;
        }
      }
    ctx.putImageData(img, 0, 0);
  }, [hover, live]);

  const spotAt = useCallback(
    (ev: React.PointerEvent | React.MouseEvent): HotspotId | null => {
      const map = idsRef.current;
      const box = boxRef.current;
      if (!map || !box) return null;
      const r = box.getBoundingClientRect();
      const x = Math.floor(((ev.clientX - r.left) * W) / r.width);
      const y = Math.floor(((ev.clientY - r.top) * H) / r.height);
      if (x < 0 || y < 0 || x >= W || y >= H) return null;
      const name = map.names[map.ids[y * W + x]];
      return isHotspot(name) ? name : null;
    },
    [],
  );

  // 面板開著時按 Esc 關面板（不會連帶離開時光屋）
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div ref={wrapRef} className="pixel-room-wrap flex w-full flex-col items-center gap-4">
      <div
        ref={boxRef}
        className="pixel-room"
        style={{
          width: scale ? W * scale : `calc(${W}px * var(--room-scale, 2))`,
          height: scale ? H * scale : `calc(${H}px * var(--room-scale, 2))`,
          cursor: hover ? "pointer" : undefined,
        }}
        onPointerMove={(ev) => setHover(spotAt(ev))}
        onPointerLeave={() => setHover(null)}
        onClick={(ev) => {
          const n = spotAt(ev);
          if (n) setOpen(n);
        }}
      >
        {/* 靜圖：白天、夜晚兩張都輸出，由 <html> 的 dark class 決定顯示哪張（伺服器輸出時還不知道日夜，不會先閃錯的那張） */}
        {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖不經 next/image */}
        <img
          className="pixel-room__layer pixel-room__still--day"
          src={`${BASE_PATH}/room/day.png`}
          width={W}
          height={H}
          alt={night ? "" : ROOM_ALT}
          hidden={live}
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- 同上 */}
        <img
          className="pixel-room__layer pixel-room__still--night"
          src={`${BASE_PATH}/room/${willAnimate ? "night0" : "night"}.png`}
          width={W}
          height={H}
          alt={night ? ROOM_ALT : ""}
          hidden={live}
        />
        <canvas key={mode} ref={canvasRef} className="pixel-room__layer" width={W} height={H} hidden={!live} aria-hidden="true" />
        <canvas ref={hlRef} className="pixel-room__layer pointer-events-none" width={W} height={H} aria-hidden="true" />
      </div>

      <nav ref={navRef} aria-label="房間裡的東西" className="flex flex-wrap justify-center gap-2">
        <p className="w-full text-center text-muted" aria-hidden="true">
          點家具，或用下面的按鈕打開
        </p>
        {HOTSPOT_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            className="px-btn"
            data-hover={hover === id || undefined}
            onMouseEnter={() => setHover(id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(id)}
            onBlur={() => setHover(null)}
            onClick={() => setOpen(id)}
          >
            {HOTSPOT_LABEL[id]}
          </button>
        ))}
      </nav>
      {/* 頁面一解析到這裡就先算好房間的整數倍（和下面 layout() 同一套算法），不會先用預設大小再縮放 */}
      <script dangerouslySetInnerHTML={{ __html: SIZE_SCRIPT }} />

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={HOTSPOT_LABEL[open]}
          className="pixel-room__overlay pixel-room__overlay--bottom"
          {...backdrop}
        >
          <section className="px-window pixel-room__panel" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="px-window__title !mb-0">{HOTSPOT_LABEL[open]}</h2>
              <button type="button" className="px-btn" onClick={() => setOpen(null)} autoFocus>
                關閉 <span className="px-key text-xs text-muted">Esc</span>
              </button>
            </div>
            {/* 標題和關閉鈕固定在上面，內容在下面這一塊裡捲 */}
            {/* 可以 Tab 到內容區，只用鍵盤的人用方向鍵、PageDown 捲（不然唯一能 Tab 到的是「關閉」） */}
            <div
              ref={panelBoxRef}
              className="pixel-room__scroll"
              onScroll={checkMore}
              tabIndex={0}
              role="region"
              aria-label={`${HOTSPOT_LABEL[open]}內容`}
            >
              <RoomPanelBody id={open} />
            </div>
            {/* 內容放不下、還沒捲到底時，在內容下面單獨一列提示（不蓋在內容上；捲到底就收起） */}
            <p className="pixel-room__more" aria-hidden="true" hidden={!more}>
              ▼ 往下還有
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
