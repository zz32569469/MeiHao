"use client";

import { useRef, useState } from "react";
import SettingsDialog from "./SettingsDialog";

export default function SettingsButton() {
  const [open, setOpen] = useState(false);
  const byPointer = useRef(false);
  return (
    <>
      <button
        type="button"
        className="px-btn"
        onClick={(e) => {
          byPointer.current = e.detail > 0;
          setOpen(true);
        }}
      >
        設定
      </button>
      <SettingsDialog
        open={open}
        onClose={() => {
          setOpen(false);
          // 用滑鼠開的：關掉後焦點還給頁面上要接鍵盤的地方（例：探索畫面），方向鍵馬上能走
          if (byPointer.current)
            window.setTimeout(() => document.querySelector<HTMLElement>("[data-return-focus]")?.focus({ preventScroll: true }), 0);
        }}
      />
    </>
  );
}
