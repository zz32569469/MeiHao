import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import AliceDeskVideo from "@/components/alice/AliceDeskVideo";
import AliceMoves from "@/components/alice/AliceMoves";

export const metadata: Metadata = pageMeta("/alice/", "ALICe", "ALICe：MeihAO 做的 AI 專案助手，和她的像素美術。");

// 文字是草稿，之後再改；像素動作的資料在 lib/alice-moves.ts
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
              <p className="mt-4">她也有自己的樣子：下面這些像素動作，都是一格一格定案的。</p>
            </div>
          </div>
        </PixelWindow>

        <PixelWindow title="像素動作">
          <AliceMoves />
        </PixelWindow>

        <PixelWindow title="她在哪裡">
          <p>停著不動兩分鐘，她會趴在桌上打瞌睡。按任意鍵叫醒她。</p>
        </PixelWindow>
      </div>
    </GameScreen>
  );
}
