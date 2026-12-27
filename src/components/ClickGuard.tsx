"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/** 雙擊的第二下：換頁後這麼久之內的滑鼠、觸控點擊不算（新頁的按鈕常在同一個位置，例返回鍵） */
const GUARD_MS = 500;

// 站內換頁不到 30ms 就換完，連點兩下時第二下會落在新頁、再跳一頁（例：作品詳細 → 作品集 → 燈城）
// 鍵盤的點擊（detail 0）照常接受
export default function ClickGuard() {
  const pathname = usePathname();
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const navAt = performance.now();
    const onClick = (e: MouseEvent) => {
      if (e.detail > 0 && performance.now() - navAt < GUARD_MS) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("click", onClick, true);
    const done = window.setTimeout(() => window.removeEventListener("click", onClick, true), GUARD_MS);
    return () => {
      window.clearTimeout(done);
      window.removeEventListener("click", onClick, true);
    };
  }, [pathname]);
  return null;
}
