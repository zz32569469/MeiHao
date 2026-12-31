import Link from "next/link";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import AliceLanding from "@/components/alice/AliceLanding";

export default function NotFound() {
  return (
    <GameScreen title="未探索區域">
      <PixelWindow title="踏入了未探索區域" className="mx-auto max-w-xl">
        <div className="flex flex-col gap-5">
          <AliceLanding />
          <p className="text-muted">地圖上沒有這個地方。</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/map" className="px-btn px-btn--primary">
              回地圖
            </Link>
            <Link href="/" className="px-btn">
              回標題
            </Link>
          </div>
        </div>
      </PixelWindow>
    </GameScreen>
  );
}
