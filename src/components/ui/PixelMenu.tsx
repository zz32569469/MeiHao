"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type PixelMenuItem = {
  key: string;
  label: string;
  hint?: string;
  href?: string;
  onSelect?: () => void;
};

// 遊戲選單：↑↓（或 W／S）移動、Enter 確定，滑鼠移上去也會換游標；手機直接點。
// 每一項都是真的連結或按鈕，所以 Tab 和螢幕閱讀器照常可用。
export default function PixelMenu({
  items,
  label,
  autoFocus = false,
  className = "",
  initialKey,
  onPick,
  onActiveChange,
  hintMode = "inline",
}: {
  items: PixelMenuItem[];
  label: string;
  autoFocus?: boolean;
  className?: string;
  /** 一開始游標停在哪一項（預設第一項） */
  initialKey?: string;
  /** 選了某一項時（點或 Enter）通知外面，例：地圖記住上次去的地點 */
  onPick?: (key: string) => void;
  /** 游標換到某一項時通知外面，例：地圖跟著標出那棟建築 */
  onActiveChange?: (key: string) => void;
  /** inline：說明寫在每一項下面；footer：選單下面一行，跟著游標換 */
  hintMode?: "inline" | "footer";
}) {
  const initialIndex = Math.max(0, items.findIndex((item) => item.key === initialKey));
  const [active, setActiveIndex] = useState(initialIndex);
  function setActive(i: number) {
    setActiveIndex(i);
    onActiveChange?.(items[i].key);
  }
  const refs = useRef<(HTMLAnchorElement | HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (autoFocus) refs.current[initialIndex]?.focus({ preventScroll: true });
  }, [autoFocus, initialIndex]);

  function move(delta: number) {
    const next = (active + delta + items.length) % items.length;
    setActive(next);
    refs.current[next]?.focus({ preventScroll: true });
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const key = e.key.toLowerCase();
    if (key === "arrowdown" || key === "s") {
      e.preventDefault();
      move(1);
    } else if (key === "arrowup" || key === "w") {
      e.preventDefault();
      move(-1);
    }
  }

  return (
    <nav aria-label={label} className={className}>
      <ul className="px-menu" onKeyDown={onKeyDown}>
        {items.map((item, i) => {
          const content = (
            <>
              <span className="px-menu__label">{item.label}</span>
              {hintMode === "inline" && item.hint && <span className="px-menu__hint">{item.hint}</span>}
            </>
          );
          const common = {
            className: "px-menu__item",
            "data-active": i === active ? "true" : undefined,
            onFocus: () => setActive(i),
            // 只有滑鼠滑過才換選中：手指點下去時換了說明，選單會跟著動、手指底下變成別項
            // 焦點本來就在選單裡時跟著滑鼠移過去：▶ 和焦點指同一項，這時按 Enter 才會去 ▶ 那一項
            onPointerEnter: (e: React.PointerEvent) => {
              if (e.pointerType !== "mouse") return;
              setActive(i);
              const el = refs.current[i];
              if (el && el !== document.activeElement && refs.current.includes(document.activeElement as HTMLAnchorElement)) {
                el.focus({ preventScroll: true });
              }
            },
            onClick: () => {
              onPick?.(item.key);
              item.onSelect?.();
            },
          };
          return (
            <li key={item.key}>
              {item.href ? (
                <Link
                  href={item.href}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  {...common}
                >
                  {content}
                </Link>
              ) : (
                <button
                  type="button"
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  {...common}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {hintMode === "footer" && items[active]?.hint && (
        <p className="px-menu__footer" aria-live="polite">
          <span>{items[active].hint}</span>
          {/* 幾段說明疊在同一格、看不見：高度固定成最長那段，換說明時選單不會上下移 */}
          {items.map((item) =>
            item.hint ? (
              <span key={item.key} className="px-menu__footer-sizer" aria-hidden="true">
                {item.hint}
              </span>
            ) : null,
          )}
        </p>
      )}
    </nav>
  );
}
