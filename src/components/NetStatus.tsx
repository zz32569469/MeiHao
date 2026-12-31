"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/site-config";
import { NAV_PENDING_EVENT } from "@/lib/nav-pending";

/** 換頁超過這麼久還沒換好才說「載入中」，一般網路不會看到 */
const PENDING_MS = 800;
/** 再久就補一句網路可能很慢 */
const SLOW_MS = 8000;
/** 「網路斷了」「網路恢復了」各留多久：會蓋到畫面下方的按鈕，說完就收起 */
const OFFLINE_SHOW_MS = 6000;
const BACK_SHOW_MS = 15000;

type Note = "offline" | "back" | "pending" | "slow" | null;

const norm = (p: string) => p.replace(/\/+$/, "") || "/";

// 網路斷了、恢復了、換頁很久沒反應時，在畫面下方浮一行說明（網站本身不會自己顯示這些）
export default function NetStatus() {
  const pathname = usePathname();
  const [note, setNote] = useState<Note>(null);
  // 「載入中」是從哪一頁開始等的：換到別頁就是換好了，不再顯示
  const [pendingFrom, setPendingFrom] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const offline = useRef(false);

  const clearTimers = () => {
    for (const t of timers.current) window.clearTimeout(t);
    timers.current = [];
  };

  // 斷網、恢復的說明說完就收起
  useEffect(() => {
    if (note !== "offline" && note !== "back") return;
    const t = window.setTimeout(() => setNote((n) => (n === note ? null : n)), note === "offline" ? OFFLINE_SHOW_MS : BACK_SHOW_MS);
    return () => window.clearTimeout(t);
  }, [note]);

  // 換好頁：停掉還沒浮出的「載入中」
  useEffect(() => {
    clearTimers();
  }, [pathname]);

  useEffect(() => {
    const startPending = () => {
      if (offline.current) return;
      clearTimers();
      setPendingFrom(norm(location.pathname.replace(BASE_PATH, "")));
      timers.current.push(
        window.setTimeout(() => setNote("pending"), PENDING_MS),
        window.setTimeout(() => setNote("slow"), SLOW_MS),
      );
    };
    // 冒泡到 window 才算：站內連結自己會擋掉瀏覽器換頁（defaultPrevented），所以不看這個；
    // 不換頁的點擊（連點的第二下、說明框剛翻頁就點到連結）會停止傳遞，到不了這裡
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith(BASE_PATH)) return;
      if (url.pathname === location.pathname) return;
      startPending();
    };
    const onOffline = () => {
      offline.current = true;
      clearTimers();
      setNote("offline");
    };
    const onOnline = () => {
      if (!offline.current) return;
      offline.current = false;
      setNote("back");
    };
    if (!navigator.onLine) onOffline();
    window.addEventListener("click", onClick);
    window.addEventListener(NAV_PENDING_EVENT, startPending);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      clearTimers();
      window.removeEventListener("click", onClick);
      window.removeEventListener(NAV_PENDING_EVENT, startPending);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // 換好頁就清掉：只是藏著的話，之後回到同一頁又會冒出來
  const arrived = (note === "pending" || note === "slow") && pendingFrom !== norm(pathname);
  if (arrived) setNote(null);
  const shown = arrived ? null : note;

  return (
    <div className="net-status" role="status">
      {shown && (
        <p className={`net-status__box${shown === "back" ? " net-status__box--act" : ""}`}>
          {shown === "offline" && "網路斷了，新的頁面暫時打不開。"}
          {shown === "back" && (
            <>
              網路恢復了。剛才沒載到的圖，重新整理就會出來。
              <button type="button" className="px-btn" onClick={() => location.reload()}>
                重新整理
              </button>
              <button type="button" className="px-btn" onClick={() => setNote(null)} aria-label="收起">
                ✕
              </button>
            </>
          )}
          {shown === "pending" && "載入中…"}
          {shown === "slow" && "載入中…網路較慢"}
        </p>
      )}
    </div>
  );
}
