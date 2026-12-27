import Link from "next/link";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";

export default function NotFound() {
  return (
    <GameScreen title="未探索區域">
      <PixelWindow title="踏入了未探索區域" className="mx-auto max-w-xl">
        <div className="flex flex-col gap-5">
          <p className="text-muted">地圖上沒有這個地方，可能是連結打錯了，或這裡還沒蓋好。</p>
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
