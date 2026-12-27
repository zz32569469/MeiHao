"use client";

import { useEffect, useRef, useState } from "react";
import { isReducedMotion } from "@/lib/motion";
import DinoGame from "./DinoGame";
import SnakeGame from "./SnakeGame";
import PacmanGame from "./PacmanGame";

const GAMES = [
  { key: "dino", label: "小恐龍", Component: DinoGame },
  { key: "snake", label: "貪食蛇", Component: SnakeGame },
  { key: "pacman", label: "小精靈", Component: PacmanGame },
] as const;

type GameKey = (typeof GAMES)[number]["key"];

export default function GameShowcase() {
  const [active, setActive] = useState<GameKey>("dino");
  const ActiveGame = GAMES.find((game) => game.key === active)!.Component;
  const boardRef = useRef<HTMLDivElement>(null);
  const picked = useRef(false);

  // 觸控時切遊戲：遊戲區（分數、畫布、方向鍵、說明）在畫面下面看不到時，往下捲到都看得到
  // （最多捲到畫布上緣貼齊上排下面，不把畫布捲出畫面）
  useEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    if (!window.matchMedia("(hover: none) and (pointer: coarse)").matches) return;
    const game = boardRef.current?.firstElementChild;
    const canvas = boardRef.current?.querySelector(".game-board__canvas, .game-frame");
    if (!game || !canvas) return;
    const hud = document.querySelector(".px-hud");
    const top = hud && getComputedStyle(hud).position === "sticky" ? hud.getBoundingClientRect().bottom : 0;
    const canvasLimit = canvas.getBoundingClientRect().top - top - 4;
    let over = Math.min(game.getBoundingClientRect().bottom + 12 - window.innerHeight, canvasLimit);
    // 停下來時頁籤不要被上排切到一半：會切到就再捲一點，讓整列頁籤捲過上排（看起來像破版）
    const tabs = boardRef.current?.parentElement?.querySelector('[aria-label="選遊戲"]')?.getBoundingClientRect();
    if (tabs && over > tabs.top - top && over < tabs.bottom - top) over = Math.min(tabs.bottom - top + 4, Math.max(over, canvasLimit));
    if (over > 0) window.scrollBy({ top: over, behavior: isReducedMotion() ? "auto" : "smooth" });
  }, [active]);

  return (
    <div className="flex flex-col gap-4">
      <p className="game-showcase__hint text-muted">選一個玩玩看。</p>

      <div role="group" aria-label="選遊戲" className="game-showcase__tabs flex flex-wrap gap-2">
        {GAMES.map((game) => (
          <button
            key={game.key}
            type="button"
            onClick={() => {
              picked.current = true;
              setActive(game.key);
            }}
            aria-pressed={active === game.key}
            className="px-btn"
          >
            {game.label}
          </button>
        ))}
      </div>

      <div ref={boardRef} className="flex justify-center overflow-x-auto pt-1">
        <ActiveGame key={active} />
      </div>
    </div>
  );
}
