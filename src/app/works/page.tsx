import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import Link from "next/link";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import WorkActions from "@/components/works/WorkActions";
import { WORKS, workHref } from "@/lib/works";
import { BASE_PATH } from "@/lib/site-config";

export const metadata: Metadata = pageMeta("/works/", "作品集", "MeihAO 做過的東西：StoryEditor 劇情編輯器、ALICe AI 專案助手、網頁小遊戲，可以直接試玩。");

export default function WorksPage() {
  return (
    <GameScreen title="作品集" next="alice">
      <div className="theme-dusk flex flex-col gap-6">
        {WORKS.map((work) => (
          <PixelWindow key={work.slug} as="article">
            <div className="works-card">
            {/* 燈城裡收著這件作品的那盞燈（從燈城的壁龕裁下來），白天夜晚各一張 */}
            <span className="works-card__lamp" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖要原尺寸 */}
              <img src={`${BASE_PATH}/works/lamp-${work.slug}-night.png`} alt="" width={80} height={120} loading="lazy" className="works-card__lamp-night" />
              {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖要原尺寸 */}
              <img src={`${BASE_PATH}/works/lamp-${work.slug}-day.png`} alt="" width={80} height={120} loading="lazy" className="works-card__lamp-day" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 className="px-window__title px-window__title--lg px-window__title--flush">
                  <Link href={workHref(work)} className="hover:text-accent-strong">
                    {work.title}
                  </Link>
                </h2>
                <span className="text-muted">{work.year}</span>
              </div>
              <p>{work.tagline}</p>
              <WorkActions work={work} />
            </div>
            </div>
          </PixelWindow>
        ))}
      </div>
    </GameScreen>
  );
}
