"use client";

import { useEffect, useRef } from "react";
import { setReducedMotion, useReducedMotion } from "@/lib/motion";
import { setNight, useIsNight } from "@/lib/theme";

function Choice({
  label,
  options,
}: {
  label: string;
  options: { text: string; pressed: boolean; onClick: () => void }[];
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span>{label}</span>
      <div role="group" aria-label={label} className="flex gap-2">
        {options.map((o) => (
          <button
            key={o.text}
            type="button"
            aria-pressed={o.pressed}
            onClick={o.onClick}
            className="px-btn"
          >
            {o.text}
          </button>
        ))}
      </div>
    </div>
  );
}

// 設定視窗：白天／夜晚、減少動態
// 燈城的完整操作：動作、鍵盤、觸控、手把（標準配置）
const KEY_ROWS: [string, string, string, string][] = [
  ["走", "← →", "點地面、按住", "十字鍵"],
  ["跑", "Shift", "點遠處", "B"],
  ["調查、進門", "↑ 或 Enter", "點提示", "A"],
  ["地圖", "M", "地圖鈕", "Select"],
  ["去地點", "1～5", "", ""],
  ["回標題", "Esc", "", ""],
];

export default function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  /** 打開的時間：點兩下「設定」時，第二下落在視窗外不要當成「點外面關閉」 */
  const openedAt = useRef(0);
  /** 按下的位置在視窗外：從視窗裡拖選文字拖到外面放開，不算點外面 */
  const downOutside = useRef(false);
  const outside = (e: React.MouseEvent) => {
    const r = ref.current?.getBoundingClientRect();
    return !!r && e.target === ref.current && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
  };
  const night = useIsNight();
  const reduce = useReducedMotion();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      openedAt.current = performance.now();
      // 焦點放在目前選中的那顆，不然焦點框和選中框會同時出現在兩顆按鈕上
      dialog.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onPointerDown={(e) => {
        downOutside.current = outside(e);
      }}
      onClick={(e) => {
        const ok = downOutside.current && outside(e) && performance.now() - openedAt.current > 500;
        downOutside.current = false;
        if (ok) onClose();
      }}
      aria-labelledby="settings-title"
      className="px-window px-dialog"
    >
      <h2 id="settings-title" className="px-window__title">
        設定
      </h2>
      <div className="flex flex-col gap-5">
        <Choice
          label="時間"
          options={[
            { text: "白天", pressed: !night, onClick: () => setNight(false) },
            { text: "夜晚", pressed: night, onClick: () => setNight(true) },
          ]}
        />
        <Choice
          label="減少動態"
          options={[
            { text: "關", pressed: !reduce, onClick: () => setReducedMotion(false) },
            { text: "開", pressed: reduce, onClick: () => setReducedMotion(true) },
          ]}
        />
        <p className="text-muted">減少動態：背景停下不動，鏡頭一頁一頁換。</p>
        {/* 完整的按鍵表放這裡，想看的人自己打開；燈城裡只在用到的那一刻提示一句 */}
        <details className="settings-keys">
          <summary>燈城的操作</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">動作</th>
                <th scope="col">鍵盤</th>
                <th scope="col">觸控</th>
                <th scope="col">手把</th>
              </tr>
            </thead>
            <tbody>
              {KEY_ROWS.map(([act, ...keys]) => (
                <tr key={act}>
                  <th scope="row">{act}</th>
                  {keys.map((k, i) => (
                    <td key={i}>{k}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <div className="flex justify-end">
          <button type="button" className="px-btn" onClick={onClose}>
            關閉
          </button>
        </div>
      </div>
    </dialog>
  );
}
