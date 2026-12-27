"use client";

import { usePathname } from "next/navigation";
import IdleScreensaver from "./IdleScreensaver";

// 標題畫面本身就在播同一支影片，那裡不需要待機畫面
export default function IdleScreensaverGate() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <IdleScreensaver />;
}
