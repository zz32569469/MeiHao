"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { LOCATIONS } from "@/lib/locations";
import { useReducedMotion } from "@/lib/motion";
import { markNavPending } from "@/lib/nav-pending";
import { BASE_PATH } from "@/lib/site-config";
import { SCENES, sceneItems, sceneOf, type SceneId, type Stop } from "@/lib/studio-scenes";
import { useIsNight } from "@/lib/theme";
import { WORKS } from "@/lib/works";

// 3D 工作室的畫布（three 在背景載入）。這裡管畫布、轉場和網址的先後；文字、按鈕、連結由各頁自己放。
// - 從地圖點東西：她走過去 → 轉場 → 畫面蓋滿時換網址 → 停穩後那一頁的文字才出現。
// - 直接開網址、減少動態：不播轉場。
// - 不能用 WebGL2 或載入失敗：場景頁換成一張靜態圖，文字和按鈕照舊；地圖頁退回像素大地圖。
export const LAST_KEY = "map-last"; // 和像素大地圖共用：回到地圖時她站在上次那個物件旁邊

type Trip = { onCovered?: () => void; onDone?: () => void; onCancel?: () => void; signal?: AbortSignal };
type Engine = {
  select: (id: string | null) => void;
  open: (id: string) => void;
  enter: (id: string, trip: Trip) => void;
  leave: (id: string | null, trip: Pick<Trip, "onDone">) => void;
  show: (id: string | null) => void;
  skip: () => void;
  panel: (id: string | null, size?: { height?: number }) => void;
  dispose: () => void;
  readonly moving: boolean;
};
type Label = { id: string; x: number; y: number; below?: boolean; pull?: boolean };

type Stage = {
  /** 載入失敗，沒有 3D */
  failed: boolean;
  /** 正在轉場（或場景和網址還沒對上）：頁面的文字先收著 */
  busy: boolean;
  /** 滑鼠或鍵盤指著的東西 */
  current: string | null;
  /** 場景裡打開了哪個東西的文字 */
  opened: string | null;
  /** 冒險日誌裡的文章 */
  posts: Stop[];
  select: (id: string | null) => void;
  /** 地圖：去某個地點。回傳 false＝還沒載入，照一般連結換頁 */
  go: (slug: string) => boolean;
  /** 場景：她走過去，打開那個東西的文字 */
  open: (id: string) => void;
  close: () => void;
  /** 文字打開後告訴場景要讓開多少 */
  makeRoom: (id: string, height: number) => void;
};

const StageContext = createContext<Stage | null>(null);
export function useStudioStage() {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("要放在工作室的版面裡");
  return stage;
}

const isScene = (id: string): id is SceneId => Object.hasOwn(SCENES, id);

export default function StudioStage({ posts, children }: { posts: Stop[]; children: React.ReactNode }) {
  const router = useRouter();
  const place = sceneOf(usePathname());
  const night = useIsNight();
  const reduced = useReducedMotion();
  const mode = `${night ? "night" : "day"}-${reduced ? "still" : "anim"}`;
  const boxRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const readyRef = useRef(false);
  /** 網址在哪個場景（null＝地圖） */
  const placeRef = useRef(place);
  /** 3D 正要去、或已經在哪個場景 */
  const headRef = useRef(place);
  /** 正在進場的那一趟 */
  const tripRef = useRef<AbortController | null>(null);
  /** 取消時網址還在換：那一頁到了也不要跟過去 */
  const dropRef = useRef<SceneId | null>(null);

  const [liveMode, setLiveMode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [moving, setMoving] = useState(false);
  const [settled, setSettled] = useState<SceneId | null>(place);
  const [current, setCurrent] = useState<string | null>(null);
  const [label, setLabel] = useState<Label | null>(null);
  const [openedAt, setOpenedAt] = useState<{ scene: string; id: string } | null>(null);
  const live = liveMode === mode;
  const busy = live && (moving || settled !== place);
  const opened = !busy && openedAt?.scene === place ? openedAt.id : null;

  const go = useCallback(
    (slug: string) => {
      const loc = LOCATIONS.find((l) => l.slug === slug);
      const engine = engineRef.current;
      if (!loc) return false;
      sessionStorage.setItem(LAST_KEY, slug);
      if (!engine) return false;
      const trip = new AbortController();
      tripRef.current = trip;
      dropRef.current = null;
      engine.enter(slug, {
        signal: trip.signal,
        onCovered() {
          if (isScene(slug)) headRef.current = slug;
          markNavPending();
          router.push(loc.href);
        },
        onDone() {
          if (tripRef.current === trip) tripRef.current = null;
          if (!isScene(slug)) return;
          setSettled(slug);
          setMoving(false);
        },
        onCancel() {
          if (tripRef.current === trip) tripRef.current = null;
          setMoving(false);
        },
      });
      // 她走到、轉場一開始就把按鈕收起來
      const watch = () => {
        if (tripRef.current !== trip) return;
        if (engine.moving) setMoving(true);
        else requestAnimationFrame(watch);
      };
      watch();
      return true;
    },
    [router],
  );

  const close = useCallback(() => {
    setOpenedAt(null);
    engineRef.current?.panel(null);
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    // 每次都用新的畫布：釋放過 WebGL 的畫布不能再拿來畫
    const canvas = document.createElement("canvas");
    canvas.className = "px-studio__canvas";
    canvas.setAttribute("aria-hidden", "true");
    box.prepend(canvas);
    let cancelled = false;
    let engine: Engine | null = null;
    import("./studioEngine")
      .then(({ createStudio }) => {
        if (cancelled) return;
        headRef.current = placeRef.current;
        engine = createStudio({
          canvas,
          box,
          night,
          calm: reduced,
          base: BASE_PATH,
          start: sessionStorage.getItem(LAST_KEY),
          scene: placeRef.current,
          works: WORKS.map((w) => w.slug),
          posts,
          onSelect: (id: string | null, at: Omit<Label, "id"> | null, _scene: string | null, hint: "pull" | null) => {
            if (!readyRef.current) return;
            setCurrent(id);
            setLabel(id && at ? { id, ...at, pull: hint === "pull" } : null);
            // 打開著文字時改點別的東西：先收起來，她走到再打開新的
            setOpenedAt((o) => (o && o.id !== id ? null : o));
          },
          onOpen: (id: string, scene: string | null) => {
            if (scene) setOpenedAt({ scene, id });
            else go(id);
          },
          onMiss: close,
          onReady: () => {
            readyRef.current = true;
            setMoving(false);
            setSettled(headRef.current);
            setLiveMode(mode);
            // 用鍵盤回到地圖時，焦點已經在上次那個地點：房間裡也標出來
            const el = document.activeElement as HTMLElement | null;
            if (el?.dataset.spot && el.matches(":focus-visible")) engine?.select(el.dataset.spot);
          },
        }) as Engine;
        engineRef.current = engine;
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn("3D 工作室沒載入，改用平面圖", e);
        setFailed(true);
      });
    return () => {
      cancelled = true;
      readyRef.current = false;
      engineRef.current = null;
      tripRef.current = null;
      engine?.dispose();
      canvas.remove();
    };
  }, [night, reduced, mode, posts, go, close]);

  // 網址變了而 3D 不在那裡（返回、上一頁、頁面裡的連結）：讓 3D 跟過去
  useEffect(() => {
    placeRef.current = place;
    if (dropRef.current && dropRef.current === place) return;
    dropRef.current = null;
    const engine = engineRef.current;
    const from = headRef.current;
    if (from === place) return;
    headRef.current = place;
    tripRef.current = null;
    if (!engine) return;
    const arrive = () => {
      setOpenedAt(null);
      setSettled(place);
      setMoving(false);
    };
    if (place === null && readyRef.current) {
      engine.leave(from, { onDone: arrive });
      if (engine.moving) setMoving(true);
    } else {
      engine.show(place);
      arrive();
    }
  }, [place]);

  // 轉場中：Esc 退回去，其他鍵直接到終點。打開著文字時：Esc 收起來。其餘的 Esc、M 由狀態列處理
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented) return;
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return;
      const engine = engineRef.current;
      if (engine?.moving) {
        if (e.key === "Shift" || e.code === "KeyM") return;
        e.preventDefault();
        const trip = tripRef.current;
        if (e.key !== "Escape" || !trip) return engine.skip();
        tripRef.current = null;
        trip.abort();
        if (headRef.current) {
          if (placeRef.current !== headRef.current) dropRef.current = headRef.current;
          headRef.current = null;
          router.replace("/map");
        }
      } else if (e.key === "Escape" && opened) {
        e.preventDefault();
        close();
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [opened, close, router]);

  // 靜態圖和 3D 用同樣的整數倍放大，換過去時大小不變
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      const k = Math.max(1, Math.floor(Math.min((box.clientWidth * dpr) / 360, (box.clientHeight * dpr) / 345)));
      box.style.setProperty("--still-w", `${(740 * k) / dpr}px`);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const stage = useMemo<Stage>(
    () => ({
      failed,
      busy,
      current,
      opened,
      posts,
      select: (id) => engineRef.current?.select(id),
      go,
      open: (id) => {
        if (engineRef.current && readyRef.current) engineRef.current.open(id);
        else if (place) setOpenedAt({ scene: place, id });
      },
      close,
      makeRoom: (id, height) => engineRef.current?.panel(id, { height }),
    }),
    [failed, busy, current, opened, posts, go, close, place],
  );

  const names = place ? sceneItems(place, posts) : LOCATIONS.map((l) => ({ id: l.slug, name: l.name }));
  const named = !busy && label && names.find((n) => n.id === label.id);
  const flat = failed && !place;

  return (
    <StageContext.Provider value={stage}>
      <div
        className={flat ? undefined : "px-studio"}
        data-scene={place ?? undefined}
        data-busy={busy || undefined}
        data-open={opened ? "" : undefined}
      >
        <div ref={boxRef} className="px-studio__box" data-live={live || undefined} hidden={flat}>
          {place && !live && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖要原尺寸 */}
              <img src={`${BASE_PATH}/studio/still/${place}-night.png`} alt="" width={740} height={688} loading="lazy" className="px-studio__still px-studio__still--night" />
              {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖要原尺寸 */}
              <img src={`${BASE_PATH}/studio/still/${place}-day.png`} alt="" width={740} height={688} loading="lazy" className="px-studio__still px-studio__still--day" />
            </>
          )}
          {named && (
            <span className="px-map__plate px-studio__name" data-below={label.below || undefined} style={{ left: label.x, top: label.y }} aria-hidden="true">
              {label.pull ? "往回拖指針" : named.name}
            </span>
          )}
        </div>
        {children}
      </div>
    </StageContext.Provider>
  );
}
