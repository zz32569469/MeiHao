"use client";

import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import { BASE_PATH } from "@/lib/site-config";

// 這一頁的程式沒載完整（多半是網路斷了或剛好換版）：重新整理會重抓，連結用整頁換頁、不靠沒載到的程式
export default function PageError() {
  return (
    <GameScreen title="載入失敗">
      <PixelWindow title="這一頁沒載完整" className="mx-auto max-w-xl">
        <div className="flex flex-col gap-5">
          <p className="text-muted">可能是網路斷了，或網站剛好在更新。連上網路後重新整理一次就好。</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="px-btn px-btn--primary" onClick={() => location.reload()}>
              重新整理
            </button>
            <a href={`${BASE_PATH}/map/`} className="px-btn">
              回地圖
            </a>
            <a href={`${BASE_PATH}/`} className="px-btn">
              回標題
            </a>
          </div>
        </div>
      </PixelWindow>
    </GameScreen>
  );
}
