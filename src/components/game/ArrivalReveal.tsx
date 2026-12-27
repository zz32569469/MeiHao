"use client";

import { useEffect, useState } from "react";
import { ARRIVE_KEY } from "@/lib/explore-keys";

// 從探索頁的門走進來時：黑幕慢慢退開，地點名稱浮一下（直接打網址、點清單進來的不播）。
// 減少動態效果時不播。
export default function ArrivalReveal({ name }: { name: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!sessionStorage.getItem(ARRIVE_KEY)) return;
    sessionStorage.removeItem(ARRIVE_KEY);
    if (document.documentElement.classList.contains("reduce-motion")) return;
    const start = window.setTimeout(() => setShow(true), 0);
    const end = window.setTimeout(() => setShow(false), 1400);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(end);
    };
  }, []);
  if (!show) return null;
  return (
    <div className="px-arrive" aria-hidden="true">
      <span className="px-explore__area-name">{name}</span>
    </div>
  );
}
