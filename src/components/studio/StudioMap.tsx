"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import PixelMap from "@/app/map/PixelMap";
import ArrivalReveal from "@/components/game/ArrivalReveal";
import GameHud from "@/components/game/GameHud";
import GameScreen from "@/components/game/GameScreen";
import { EXPLORE_SCENE } from "@/lib/explore-scene";
import { LOCATIONS } from "@/lib/locations";
import { useReducedMotion } from "@/lib/motion";
import { BASE_PATH } from "@/lib/site-config";
import { useIsNight } from "@/lib/theme";

// 地圖頁：一間 3D 工作室，五個物件各開一頁（three 在背景載入）。
// - 點物件：物件先有反應，ALICe 走過去，走到才換頁；再點一次就直接開。
// - 下面一排是真的連結：three 還沒載入時照常換頁，Tab、螢幕閱讀器、開新分頁都可用。
// - 不能用 WebGL2 或載入失敗：退回原本的像素大地圖。
const LAST_KEY = "map-last"; // 和像素大地圖共用：回到地圖時她站在上次那個物件旁邊
const noop = () => () => {};

type Studio = {
  select: (id: string | null) => void;
  open: (id: string) => void;
  dispose: () => void;
};
type Label = { id: string; x: number; y: number };

export default function StudioMap() {
  const router = useRouter();
  const night = useIsNight();
  const reduced = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const studioRef = useRef<Studio | null>(null);
  const last = useSyncExternalStore(
    noop,
    () => sessionStorage.getItem(LAST_KEY),
    () => null,
  );
  const mode = `${night ? "night" : "day"}-${reduced ? "still" : "anim"}`;
  const [liveMode, setLiveMode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [label, setLabel] = useState<Label | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    // 每次都用新的畫布：釋放過 WebGL 的畫布不能再拿來畫
    const canvas = document.createElement("canvas");
    canvas.className = "px-studio__canvas";
    canvas.setAttribute("aria-hidden", "true");
    box.prepend(canvas);
    let cancelled = false;
    let studio: Studio | null = null;
    import("./studioEngine")
      .then(({ createStudio }) => {
        if (cancelled) return;
        studio = createStudio({
          canvas,
          box,
          night,
          calm: reduced,
          base: BASE_PATH,
          start: sessionStorage.getItem(LAST_KEY),
          onSelect: (id: string | null, at: { x: number; y: number } | null) => {
            setCurrent(id);
            setLabel(id && at ? { id, ...at } : null);
          },
          onOpen: (id: string) => {
            const loc = LOCATIONS.find((l) => l.slug === id);
            if (!loc) return;
            sessionStorage.setItem(LAST_KEY, id);
            router.push(loc.href);
          },
          onReady: () => {
            setLiveMode(mode);
            // 用鍵盤回到地圖時，焦點已經在上次那個地點：房間裡也標出來
            const el = document.activeElement as HTMLElement | null;
            if (el?.dataset.spot && el.matches(":focus-visible")) studio?.select(el.dataset.spot);
          },
        }) as Studio;
        studioRef.current = studio;
      })
      .catch((e) => {
        if (cancelled) return;
        console.warn("3D 工作室沒載入，改用像素地圖", e);
        setFailed(true);
      });
    return () => {
      cancelled = true;
      studioRef.current = null;
      studio?.dispose();
      canvas.remove();
    };
  }, [night, reduced, mode, router]);

  if (failed)
    return (
      <GameScreen title="地圖" wide fill>
        <PixelMap />
      </GameScreen>
    );

  const loc = LOCATIONS.find((l) => l.slug === current);
  const named = label && LOCATIONS.find((l) => l.slug === label.id);

  function onKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!step) return;
    const links = Array.from(e.currentTarget.querySelectorAll("a"));
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (i < 0) return;
    e.preventDefault();
    links[(i + step + links.length) % links.length].focus();
  }

  return (
    <div className="px-studio">
      <ArrivalReveal name="地圖" />
      <GameHud title="地圖" back="/explore" backLabel={EXPLORE_SCENE.name} />
      <main className="px-studio__main">
        <div ref={boxRef} className="px-studio__box" data-live={liveMode === mode || undefined}>
          {named && (
            <span className="px-map__plate px-studio__name" style={{ left: label.x, top: label.y }} aria-hidden="true">
              {named.name}
            </span>
          )}
        </div>
        <nav className="px-studio__nav" aria-label="地點" onKeyDown={onKeyDown}>
          <p className="px-studio__hint" aria-live="polite">
            {loc ? loc.blurb : "點一個東西，ALICe 帶你過去。"}
          </p>
          <ul>
            {LOCATIONS.map((l) => (
              <li key={l.slug}>
                <Link
                  href={l.href}
                  className="px-btn"
                  data-spot={l.slug}
                  data-hover={current === l.slug || undefined}
                  autoFocus={last === l.slug}
                  onFocus={() => studioRef.current?.select(l.slug)}
                  onMouseEnter={() => studioRef.current?.select(l.slug)}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                    sessionStorage.setItem(LAST_KEY, l.slug);
                    if (!studioRef.current) return;
                    e.preventDefault();
                    studioRef.current.open(l.slug);
                  }}
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
