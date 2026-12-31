"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import PixelMap from "@/app/(studio)/map/PixelMap";
import ArrivalReveal from "@/components/game/ArrivalReveal";
import GameHud from "@/components/game/GameHud";
import GameScreen from "@/components/game/GameScreen";
import { moveFocusByArrow } from "@/lib/arrow-focus";
import { EXPLORE_SCENE } from "@/lib/explore-scene";
import { LOCATIONS } from "@/lib/locations";
import { LAST_KEY, useStudioStage } from "./StudioStage";

// 地圖頁：一間 3D 工作室，五個物件各開一頁。
// - 點物件：物件先有反應，ALICe 走過去，走到才進去；再點一次就直接開。
// - 下面一排是真的連結：3D 還沒載入時照常換頁，Tab、螢幕閱讀器、開新分頁都可用。
// - 不能用 WebGL2 或載入失敗：退回原本的像素大地圖。
export default function StudioMap() {
  const { failed, busy, current, select, go } = useStudioStage();
  const navRef = useRef<HTMLElement>(null);

  // 回到地圖、或取消進場：焦點放在上次那個地點
  useEffect(() => {
    const last = sessionStorage.getItem(LAST_KEY);
    const a = document.activeElement;
    if (busy || !last || (a && a !== document.body)) return;
    navRef.current?.querySelector<HTMLElement>(`[data-spot="${CSS.escape(last)}"]`)?.focus({ preventScroll: true });
  }, [busy]);

  if (failed)
    return (
      <GameScreen title="地圖" wide fill>
        <PixelMap />
      </GameScreen>
    );

  const loc = LOCATIONS.find((l) => l.slug === current);
  return (
    <>
      <ArrivalReveal name="地圖" />
      <GameHud title="地圖" back="/explore" backLabel={EXPLORE_SCENE.name} />
      <main>
        <nav ref={navRef} className="px-studio__nav" aria-label="地點" onKeyDown={moveFocusByArrow}>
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
                  onFocus={(e) => e.currentTarget.matches(":focus-visible") && select(l.slug)}
                  onMouseEnter={() => select(l.slug)}
                  onClick={(e) => {
                    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
                    if (!go(l.slug)) return;
                    // 她還要走過去，這時還沒換頁：不讓「載入中」的提示當成在換頁
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                >
                  {l.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </>
  );
}
