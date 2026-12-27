"use client";

import { useEffect, useRef, useState } from "react";
import { useModalFocus } from "@/lib/use-modal-focus";
import { useBackdropClose } from "@/lib/use-backdrop-close";

export const EMAIL = "zz32569469@gmail.com";

// 頁尾的 EMAIL：點開小面板顯示地址，沿用房間熱點面板的外框樣式，不開啟郵件軟體。
export default function EmailPanel() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  // 手機上長按選字不好操作：給一顆按鈕直接複製；瀏覽器不給剪貼簿時改成把地址選起來，讓訪客自己複製
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.getElementById("email-address");
      if (el) window.getSelection()?.selectAllChildren(el);
    }
  };
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, panelRef);
  const backdrop = useBackdropClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 cursor-pointer items-center px-2 text-accent hover:text-accent-strong"
      >
        [ EMAIL ]
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Email"
          className="pixel-room__overlay pixel-room__overlay--dim"
          {...backdrop}
        >
          <section className="px-window w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="px-window__title !mb-0">Email</h2>
              <button type="button" className="px-btn" onClick={() => { setOpen(false); setCopied(false); }} autoFocus>
                關閉 <span className="px-key text-xs text-muted">Esc</span>
              </button>
            </div>
            <p id="email-address" className="select-all break-all text-[24px] leading-normal text-ink">
              {EMAIL}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <button type="button" className="px-btn" onClick={copy}>
                複製
              </button>
              <span className="text-muted" role="status">
                {copied ? "已複製" : ""}
              </span>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
