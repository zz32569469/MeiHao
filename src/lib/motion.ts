"use client";

import { useSyncExternalStore } from "react";

// 「減少動態」：設定裡選的優先，沒選過就跟系統的 prefers-reduced-motion。
// 啟動時由 layout 的初始化腳本把結果寫成 <html class="reduce-motion">，之後都看這個 class。
export const MOTION_STORAGE_KEY = "motion";
const MOTION_CLASS = "reduce-motion";

export function isReducedMotion(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains(MOTION_CLASS);
}

export function setReducedMotion(reduce: boolean) {
  document.documentElement.classList.toggle(MOTION_CLASS, reduce);
  localStorage.setItem(MOTION_STORAGE_KEY, reduce ? "reduce" : "full");
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function useReducedMotion() {
  return useSyncExternalStore(subscribe, isReducedMotion, () => false);
}
