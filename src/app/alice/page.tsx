import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import AliceDeskVideo from "@/components/alice/AliceDeskVideo";
import PixelSprite from "@/components/alice/PixelSprite";
import { ALICE_SPRITES } from "@/lib/alice-sprites";

export const metadata: Metadata = pageMeta("/alice/", "ALICe", "ALICe：MeihAO 做的 AI 專案助手，和她的像素美術。");

// 文字是草稿，之後再改；像素動作只放呼吸、哈欠
export default function AlicePage() {
  return (
    <GameScreen title="ALICe" next="blog">
      <div className="flex flex-col gap-8">
        <PixelWindow title="ALICe" titleSize="lg">
          <div className="alice-intro">
            <div className="px-portrait alice-intro__portrait mb-6">
              <AliceDeskVideo />
            </div>
            <div>
              <p>ALICe 是我的 AI 專案助手。</p>
              <p className="mt-4">她在我的電腦上跑一個小服務，記著我手上每個專案做到哪、下一步是什麼。</p>
              <p className="mt-4">我在網頁工作台上按一下，她就把工作分給負責的對話，做完再收回來。</p>
              <p className="mt-4">她也有自己的樣子：下面這兩個像素動作，都是一格一格定案的。</p>
            </div>
          </div>
        </PixelWindow>

        <PixelWindow title="像素動作">
          <ul className="flex flex-wrap items-end justify-center gap-x-2 gap-y-6">
            {ALICE_SPRITES.map((s) => (
              <li key={s.key} className="flex flex-col items-center gap-2">
                <PixelSprite sprite={s} />
                <span className="text-muted">{s.name}</span>
              </li>
            ))}
          </ul>
        </PixelWindow>

        <PixelWindow title="她在哪裡">
          <p>在網站上停著不動兩分鐘，她就會出來趴在桌上打瞌睡；按任意鍵叫醒她。</p>
        </PixelWindow>
      </div>
    </GameScreen>
  );
}
