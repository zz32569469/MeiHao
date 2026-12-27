"use client";

import { useSyncExternalStore } from "react";

// 白天＝亮色、夜晚＝暗色（<html class="dark">）。
export const THEME_STORAGE_KEY = "theme";

function isNight() {
  return document.documentElement.classList.contains("dark");
}

export function setNight(night: boolean) {
  document.documentElement.classList.toggle("dark", night);
  localStorage.setItem(THEME_STORAGE_KEY, night ? "dark" : "light");
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function useIsNight() {
  return useSyncExternalStore(subscribe, isNight, () => true); // 預設夜晚
}
