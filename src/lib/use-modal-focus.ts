"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * 自己畫的 modal 面板（不是原生 dialog）用：打開時記住原本的焦點，
 * Tab／Shift+Tab 只在面板裡輪，關掉後把焦點還給打開它的按鈕。
 */
export function useModalFocus(open: boolean, ref: RefObject<HTMLElement | null>) {
  // 面板一打開，裡面的「關閉」就自動拿走焦點；所以平常就記著最後一個在面板外的焦點
  const lastOutside = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      // 用 aria-modal 判斷：「關閉」自動拿焦點的那一刻，面板的 ref 可能還沒接上
      if (e.target instanceof HTMLElement && !e.target.closest('[aria-modal="true"]')) lastOutside.current = e.target;
    };
    // 點到不能拿焦點的東西（例如房間裡的家具）時，焦點其實掉到整頁，不會有 focusin；
    // 這時要把舊的記錄清掉，關面板時才不會跳回很久以前按過的按鈕
    const onPointerDown = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || e.target.closest('[aria-modal="true"]')) return;
      lastOutside.current = e.target.closest<HTMLElement>(FOCUSABLE);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const opener = lastOutside.current;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !ref.current) return;
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const inside = ref.current.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, ref]);
}
