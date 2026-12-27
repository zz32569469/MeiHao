"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { BASE_PATH } from "@/lib/site-config";
import { LOCATIONS } from "@/lib/locations";
import PixelMenu from "@/components/ui/PixelMenu";
import { useIsNight } from "@/lib/theme";
import spotsData from "@/lib/map-spots.json";

// 像素大地圖（480×270 透明 PNG，日夜共用熱點）。
// 整數倍放大，上下透明邊裁掉；畫面比地圖窄時（手機）以島的中心裁切兩側。
// 2 倍以上：名稱牌是真的連結（Tab、螢幕閱讀器可用），←→↑↓（或 WASD）往那個方向最近的地點移游標。
// 只能 1 倍時（手機、大字縮放）：地圖上不放 12px 名稱牌，改在下面列大字地點清單，
// 游標停的那棟上面出現 ▼。建築的多邊形範圍都可以點。

const MAP_W = 480;
const MAP_H = 270;
const VIEW_TOP = 8; // 地圖上下是透明邊（島在 y 18～245），只顯示 y 8～248（ALICe 名稱牌頂在 y 10.5）
const VIEW_H = 240;
const CENTER_X = 240; // 島的中心（x 48～431），裁切時對齊這裡
const LAST_KEY = "map-last";
const FIRST_VISIT = "works";
const noop = () => () => {};

type Spot = {
  id: string;
  name: string;
  rect: number[];
  poly: number[][];
  label: number[];
};

const SPOTS = (spotsData.spots as Spot[])
  .map((spot) => ({ spot, loc: LOCATIONS.find((loc) => loc.slug === spot.id) }))
  .filter((s): s is { spot: Spot; loc: (typeof LOCATIONS)[number] } => Boolean(s.loc));

function useMapScale(wrapRef: React.RefObject<HTMLDivElement | null>) {
  const [box, setBox] = useState<{ scale: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const width = el.clientWidth;
      // 高度只扣上面狀態列：125% 縮放（1024×640）也維持 2 倍，說明列往下捲一點就好
      const byHeight = Math.floor((window.innerHeight - 100) / VIEW_H);
      const byWidth = Math.floor(width / MAP_W);
      const scale = Math.max(1, Math.min(byWidth, byHeight));
      setBox({ scale, width: Math.min(width, MAP_W * scale) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [wrapRef]);
  return box;
}

// 往某個方向最近的地點：方向上的距離為主，偏離方向的距離加倍計
function nearest(fromIndex: number, dx: number, dy: number) {
  const [fx, fy] = SPOTS[fromIndex].spot.label;
  let best = -1;
  let bestScore = Infinity;
  SPOTS.forEach(({ spot }, i) => {
    if (i === fromIndex) return;
    const vx = spot.label[0] - fx;
    const vy = spot.label[1] - fy;
    const along = vx * dx + vy * dy;
    if (along <= 0) return;
    const across = Math.abs(vx * dy - vy * dx);
    const score = along + across * 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

export default function PixelMap() {
  const router = useRouter();
  const night = useIsNight();
  const wrapRef = useRef<HTMLDivElement>(null);
  const box = useMapScale(wrapRef);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const last = useSyncExternalStore(
    noop,
    () => sessionStorage.getItem(LAST_KEY) ?? FIRST_VISIT,
    () => FIRST_VISIT,
  );
  const lastIndex = Math.max(0, SPOTS.findIndex((s) => s.spot.id === last));
  const [active, setActive] = useState<number | null>(null);
  const current = active ?? lastIndex;

  const compact = box !== null && box.scale < 2;

  useEffect(() => {
    if (box && box.scale >= 2) linkRefs.current[lastIndex]?.focus({ preventScroll: true });
  }, [box, lastIndex]);

  function go(i: number) {
    sessionStorage.setItem(LAST_KEY, SPOTS[i].spot.id);
    router.push(SPOTS[i].loc.href);
  }
  // 房子不是連結：Ctrl／⌘／Shift＋點或中鍵時照連結的習慣開新分頁，目前這頁不動
  function openNew(i: number) {
    window.open(`${BASE_PATH}${SPOTS[i].loc.href}`, "_blank", "noopener");
  }
  // 滑鼠移到房子上：焦點本來在地點牌子上時跟著換過去，▶ 和焦點指同一個地點，按 Enter 才不會去錯地方
  function hoverTo(i: number) {
    setActive(i);
    const el = linkRefs.current[i];
    if (el && el !== document.activeElement && linkRefs.current.includes(document.activeElement as HTMLAnchorElement)) {
      el.focus({ preventScroll: true });
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const dirs: Record<string, [number, number]> = {
      arrowleft: [-1, 0],
      a: [-1, 0],
      arrowright: [1, 0],
      d: [1, 0],
      arrowup: [0, -1],
      w: [0, -1],
      arrowdown: [0, 1],
      s: [0, 1],
    };
    const dir = dirs[e.key.toLowerCase()];
    if (!dir) return;
    e.preventDefault();
    const next = nearest(current, dir[0], dir[1]);
    if (next < 0) return;
    setActive(next);
    linkRefs.current[next]?.focus({ preventScroll: true });
  }

  const scale = box?.scale ?? 1;
  const width = box?.width ?? MAP_W;
  // 裁切時讓島的中心留在畫面中間，但不露出地圖外面
  const offsetX = Math.min(0, Math.max(width - MAP_W * scale, width / 2 - CENTER_X * scale));
  const src = `${BASE_PATH}/map/map-${night ? "night" : "day"}.png`;
  const plateSize = Math.min(24, 12 * scale);

  return (
    <div className="px-map">
      <div ref={wrapRef} className="px-map__wrap">
        <div
          className="px-map__stage"
          style={{
            width,
            height: VIEW_H * scale,
            visibility: box ? "visible" : "hidden",
          }}
          onKeyDown={onKeyDown}
        >
          <div
            className="px-map__layer"
            style={{ width: MAP_W * scale, height: MAP_H * scale, left: offsetX, top: -VIEW_TOP * scale }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖要原尺寸整數倍放大 */}
            <img
              src={src}
              alt=""
              width={MAP_W}
              height={MAP_H}
              className="px-map__img"
              draggable={false}
            />
            <svg
              className="px-map__hit"
              viewBox={`0 0 ${MAP_W} ${MAP_H}`}
              aria-hidden="true"
            >
              {SPOTS.map(({ spot }, i) => (
                <polygon
                  key={spot.id}
                  points={spot.poly.map((p) => p.join(",")).join(" ")}
                  data-active={i === current ? "true" : undefined}
                  onMouseEnter={() => hoverTo(i)}
                  onMouseDown={(e) => {
                    // 中鍵按下不要變成瀏覽器的自動捲動
                    if (e.button === 1) e.preventDefault();
                  }}
                  onAuxClick={(e) => {
                    if (e.button === 1) openNew(i);
                  }}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey) openNew(i);
                    else go(i);
                  }}
                />
              ))}
            </svg>
            {compact && (
              <span
                className="px-map__marker"
                aria-hidden="true"
                style={{
                  left: (SPOTS[current].spot.rect[0] + SPOTS[current].spot.rect[2] / 2) * scale,
                  top: SPOTS[current].spot.rect[1] * scale,
                }}
              >
                <span className="px-map__marker-name">{SPOTS[current].loc.name}</span>▼
              </span>
            )}
            {!compact && (
            <ul className="px-map__plates" aria-label="地點">
              {SPOTS.map(({ spot, loc }, i) => (
                <li
                  key={spot.id}
                  style={{
                    left: spot.label[0] * scale,
                    top: spot.label[1] * scale,
                    fontSize: plateSize,
                  }}
                >
                  <Link
                    href={loc.href}
                    ref={(el) => {
                      linkRefs.current[i] = el;
                    }}
                    className="px-map__plate"
                    data-active={i === current ? "true" : undefined}
                    onFocus={() => setActive(i)}
                    onMouseEnter={() => hoverTo(i)}
                    onClick={() => sessionStorage.setItem(LAST_KEY, spot.id)}
                  >
                    {loc.name}
                  </Link>
                </li>
              ))}
            </ul>
            )}
          </div>
        </div>
      </div>
      {compact ? (
        <PixelMenu
          label="地點"
          className="px-map__list"
          hintMode="footer"
          autoFocus
          initialKey={SPOTS[lastIndex].spot.id}
          onPick={(key) => sessionStorage.setItem(LAST_KEY, key)}
          onActiveChange={(key) => setActive(SPOTS.findIndex((s) => s.spot.id === key))}
          items={SPOTS.map(({ spot, loc }) => ({
            key: spot.id,
            label: loc.name,
            hint: loc.blurb,
            href: loc.href,
          }))}
        />
      ) : (
        <div className="px-map__hint">
          <p aria-live="polite">
            <span className="px-map__hint-name">{SPOTS[current].loc.name}</span>
            {SPOTS[current].loc.blurb}
          </p>
          <p className="px-map__keys" aria-hidden="true">
            <span className="px-explore__on-keys">點地點，或 ← ↑ ↓ → 選、Enter 進入</span>
            <span className="px-explore__on-touch">點一個地點就過去</span>
          </p>
        </div>
      )}
    </div>
  );
}
