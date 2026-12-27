"use client";

import { useState } from "react";
import { ROOMS } from "./rooms";

export default function RoomGallery() {
  // 預設顯示最新那間（清單第一筆）
  const [activeId, setActiveId] = useState(ROOMS[0].id);
  const active = ROOMS.find((room) => room.id === activeId) ?? ROOMS[0];
  const Scene = active.Scene;

  return (
    <div className="room-gallery flex flex-col gap-4">
      {/* 房間時間軸：每搬一次家多一間 */}
      <nav aria-label="房間時間軸" className="flex flex-wrap items-center gap-2">
        <span className="text-muted">房間時間軸</span>
        {/* 只有一間時不做成按鈕（按了也不會換，會被當成壞掉） */}
        {ROOMS.length === 1 ? (
          <span>
            {active.label} <span className="text-muted">{active.period}</span>
          </span>
        ) : ROOMS.map((room) => (
          <button
            key={room.id}
            type="button"
            className="px-btn"
            aria-pressed={room.id === active.id}
            onClick={() => setActiveId(room.id)}
          >
            {room.label} <span className="text-muted">{room.period}</span>
          </button>
        ))}
      </nav>

      <Scene key={active.id} />
    </div>
  );
}
