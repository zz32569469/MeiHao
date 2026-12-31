"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import ArrivalReveal from "@/components/game/ArrivalReveal";
import GameHud from "@/components/game/GameHud";
import { moveFocusByArrow } from "@/lib/arrow-focus";
import { SCENES, sceneItems, type SceneId } from "@/lib/studio-scenes";
import { useStudioStage } from "./StudioStage";

const noop = () => () => {};

/** 場景裡一個東西的文字；key 是 studio-scenes.ts 的 id */
export type SceneTexts = Record<string, { title: string; meta?: string; body: React.ReactNode }>;

// 走進物件之後的那一頁：畫面是 3D 場景（或靜態圖），點東西就在旁邊打開它的文字。
// 文字都寫在頁面的 HTML 裡：沒有 JavaScript 時整份直接列出來，搜尋引擎也讀得到。
export default function StudioScene({ scene, texts }: { scene: SceneId; texts: SceneTexts }) {
  const { title, hint } = SCENES[scene];
  const { busy, current, opened, posts, select, open, close, makeRoom } = useStudioStage();
  const items = sceneItems(scene, posts);
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const navRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const lastRef = useRef<string | null>(null);
  // 打開過一次就不用再提示
  const [knows, setKnows] = useState(false);
  if (opened && !knows) setKnows(true);

  // 停穩了：焦點放到頁名，鍵盤從這裡接著 Tab
  useEffect(() => {
    const a = document.activeElement;
    if (!busy && (!a || a === document.body)) document.querySelector<HTMLElement>(".px-hud__title")?.focus({ preventScroll: true });
  }, [busy]);

  // 打開：場景讓出位置、焦點移到標題；收起：焦點回到那顆按鈕
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!opened || !panel) {
      const a = document.activeElement;
      if (lastRef.current && (!a || a === document.body || a.closest(".px-scene__panel")))
        navRef.current?.querySelector<HTMLElement>(`[data-spot="${CSS.escape(lastRef.current)}"]`)?.focus({ preventScroll: true });
      lastRef.current = null;
      return;
    }
    lastRef.current = opened;
    panel.scrollTop = 0;
    panel.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    const fit = () => makeRoom(opened, panel.offsetHeight);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(panel);
    return () => ro.disconnect();
  }, [opened, makeRoom]);

  return (
    <>
      <noscript>
        <style>{`.px-studio{height:auto!important;overflow:visible!important}.px-studio .px-scene__panel{display:block!important;position:static!important;width:auto!important;max-height:none!important}.px-studio__nav,.px-scene__close,.px-studio__box{display:none!important}`}</style>
      </noscript>
      <ArrivalReveal name={title} />
      <GameHud title={title} back="/map" backLabel="工作室" />
      <main>
        <nav ref={navRef} className="px-studio__nav" aria-label={`${title}裡的東西`} onKeyDown={moveFocusByArrow}>
          {!knows && <p className="px-studio__hint px-studio__hint--plate">{`${title}：${hint}`}</p>}
          <ul>
            {items.map((it) => (
              <li key={it.id}>
                <button
                  type="button"
                  className="px-btn"
                  data-spot={it.id}
                  data-hover={current === it.id || undefined}
                  onFocus={(e) => !opened && e.currentTarget.matches(":focus-visible") && select(it.id)}
                  onMouseEnter={() => !opened && select(it.id)}
                  onClick={() => open(it.id)}
                >
                  {it.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        {items.map((it) => {
          const t = texts[it.id];
          const on = opened === it.id;
          return (
            <section key={it.id} ref={on ? panelRef : undefined} className="px-scene__panel" data-on={on || undefined} aria-labelledby={`scene-${it.id}`}>
              <header className="px-scene__head">
                <h2 id={`scene-${it.id}`} tabIndex={-1} className="px-window__title px-window__title--flush">
                  {t.title}
                </h2>
                {t.meta && <span className="text-muted">{t.meta}</span>}
                <button type="button" className="px-btn px-scene__close" onClick={close}>
                  關閉 <span className="px-hud__key">Esc</span>
                </button>
              </header>
              {/* 收著的不留在畫面上跑（影片、像素動作）；第一次送出的 HTML 裡每一份都在 */}
              {(on || !hydrated) && <div className="px-scene__body">{t.body}</div>}
            </section>
          );
        })}
      </main>
    </>
  );
}
