"use client";

import { useState } from "react";
import MoveStage from "@/components/alice/MoveStage";
import { ALICE_MOVES, BREATHE } from "@/lib/alice-moves";

// ALICe 頁的動作清單：按一個，上面的舞台放一次；再按同一個就重放
export default function AliceMoves() {
  const [move, setMove] = useState(BREATHE);
  const [play, setPlay] = useState(0);
  const [state, setState] = useState("loading");
  return (
    <div className="px-moves">
      <MoveStage move={move} play={play} onState={setState} />
      <p className="px-moves__note" aria-live="polite">
        {state === "error" ? "這個動作沒有載到，再按一次試試。" : move.note}
      </p>
      <ul className="px-moves__list" aria-label="像素動作">
        {ALICE_MOVES.map((m) => (
          <li key={m.key}>
            <button
              type="button"
              className="px-btn"
              aria-pressed={m === move}
              onClick={() => {
                setMove(m);
                setPlay((n) => n + 1);
              }}
            >
              {m.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
