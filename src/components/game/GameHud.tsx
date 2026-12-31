"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import SettingsButton from "@/components/ui/SettingsButton";
import { HUD_BACK_KEY } from "@/lib/hud-back";

const noop = () => () => {};
const trim = (p: string) => p.replace(/\/+$/, "") || "/";

// 各地點頁上方的狀態列：返回、地點名稱、地圖、設定。按 Esc 也會返回、按 M 開地圖（有視窗開著、在打字時不算）。
export default function GameHud({
  title,
  back,
  backLabel,
  overlay = false,
  children,
}: {
  title: string;
  back: string;
  backLabel: string;
  /** 疊在探索畫面上：沒有底色、標題只給螢幕報讀 */
  overlay?: boolean;
  /** 設定按鈕左邊多放的按鈕 */
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const titleRef = useRef<HTMLHeadingElement>(null);
  // 從燈城的燈直接進來的頁（例：作品詳細）：返回回燈城，不是回上一層
  const stored = useSyncExternalStore(noop, () => sessionStorage.getItem(HUD_BACK_KEY), () => null);
  let from: { path: string; back: string; label: string } | null = null;
  try {
    from = stored ? JSON.parse(stored) : null;
  } catch {}
  const fromHere = !overlay && !!from && trim(from.path) === trim(pathname);
  const backHref = fromHere && from ? from.back : back;
  const backText = fromHere && from ? from.label : backLabel;

  // 走到別頁就忘掉（之後從作品集點進同一頁，返回照常回作品集）
  useEffect(() => {
    if (!overlay && stored && !fromHere) sessionStorage.removeItem(HUD_BACK_KEY);
  }, [overlay, stored, fromHere]);

  // 換頁後焦點會掉到 body：移到頁名，鍵盤從這裡接著 Tab、螢幕報讀從這裡念（頁面自己放了焦點的不搶）
  useEffect(() => {
    if (overlay) return;
    const id = window.setTimeout(() => {
      const a = document.activeElement;
      if (!a || a === document.body) titleRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(id);
  }, [overlay, pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // 帶 Ctrl、Alt、Meta 的是瀏覽器或系統的快捷鍵，Esc 和 M 都不接
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const isMap = e.code === "KeyM" && !e.shiftKey;
      // 按住不放的連發不算：關掉對話框那一下按久了，不會接著跳頁
      if ((e.key !== "Escape" && !isMap) || e.defaultPrevented || e.repeat) return;
      if (document.querySelector('dialog[open], [aria-modal="true"]')) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (isMap) {
        if (window.location.pathname.replace(/\/$/, "").endsWith("/map")) return;
        router.push("/map");
      } else router.push(backHref);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [backHref, router]);

  return (
    <header className={overlay ? "px-hud px-hud--overlay" : "px-hud"}>
      <Link href={backHref} className="px-btn">
        ◀ {backText}
        <span className="px-hud__key">Esc</span>
      </Link>
      <h1 ref={titleRef} tabIndex={overlay ? undefined : -1} className={overlay ? "sr-only" : "px-hud__title"}>
        {title}
      </h1>
      <div className="px-hud__right">
        {children}
        {!overlay && title !== "地圖" && backHref !== "/map" && (
          <Link href="/map" className="px-btn">
            地圖
            <span className="px-hud__key">M</span>
          </Link>
        )}
        <SettingsButton />
      </div>
    </header>
  );
}
