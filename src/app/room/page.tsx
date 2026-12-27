import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import GameScreen from "@/components/game/GameScreen";
import RoomGallery from "@/components/room/RoomGallery";

export const metadata: Metadata = pageMeta("/room/", "時光屋", "MeihAO 住過的房間，做成可以逛的像素房間：點家具看當時在玩什麼、做什麼。");

export default function RoomPage() {
  return (
    <GameScreen title="時光屋" next="works">
      <div className="room-page theme-dusk flex flex-col gap-4 sm:gap-6">
        <p className="text-muted text-balance">我住過的房間，和當時的自己。每搬一次家，就在這裡留下一間。</p>
        <RoomGallery />
      </div>
    </GameScreen>
  );
}
