"use client";

import { useSyncExternalStore } from "react";

// 待機畫面蓋滿整個螢幕時，<html> 上有這個 class；底下的頁面看這個把動畫、影片停下來
const SCREENSAVER_CLASS = "screensaver-on";

export function isScreensaverOn(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains(SCREENSAVER_CLASS);
}

export function setScreensaverOn(on: boolean) {
  document.documentElement.classList.toggle(SCREENSAVER_CLASS, on);
}

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

export function useScreensaverOn() {
  return useSyncExternalStore(subscribe, isScreensaverOn, () => false);
}
