import Link from "next/link";
import ArrivalReveal from "./ArrivalReveal";
import GameHud from "./GameHud";
import SiteFooter from "@/components/SiteFooter";
import { LOCATIONS } from "@/lib/locations";
import { EXPLORE_SCENE } from "@/lib/explore-scene";

// 地點頁共用版面：上面狀態列、中間一個遊戲視窗、下面頁尾（返回預設回探索頁，地圖改成按 M 打開）
export default function GameScreen({
  title,
  back = "/explore",
  backLabel = EXPLORE_SCENE.name,
  wide = false,
  next,
  fill = false,
  children,
}: {
  title: string;
  back?: string;
  backLabel?: string;
  wide?: boolean;
  /** 頁面最後的「下一站」連結（地點的 slug） */
  next?: string;
  /** 內容剛好一屏（地圖）：頁尾不要露半截在第一屏底，整排排到下面 */
  fill?: boolean;
  children: React.ReactNode;
}) {
  const nextLoc = next ? LOCATIONS.find((loc) => loc.slug === next) : undefined;
  return (
    <div className={`flex min-h-dvh flex-col${fill ? " game-screen--fill" : ""}`}>
      <ArrivalReveal name={title} />
      <GameHud title={title} back={back} backLabel={backLabel} />
      <main
        data-petal-content
        className={`mx-auto w-full flex-1 px-4 pb-8 sm:px-6 ${wide ? "max-w-[1400px]" : "max-w-4xl"}`}
      >
        {children}
        {nextLoc && (
          <nav aria-label="下一站" className="mt-8 flex justify-end">
            <Link href={nextLoc.href} className="px-btn">
              下一站：{nextLoc.name} ▶
            </Link>
          </nav>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
