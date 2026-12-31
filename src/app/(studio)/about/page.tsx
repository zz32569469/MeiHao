import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import Image from "next/image";
import StudioScene, { type SceneTexts } from "@/components/studio/StudioScene";
import { SiteLinks } from "@/components/SiteFooter";
import { BASE_PATH } from "@/lib/site-config";

export const metadata: Metadata = pageMeta("/about/", "關於我", "MeihAO：愛玩遊戲的軟體工程師。聯絡方式與簡介。");

// 文字是草稿，之後再改；頭像等像素版畫好換
const STATUS: [string, string][] = [
  ["職業", "軟體工程師"],
  ["喜歡", "玩遊戲，然後想自己做一個"],
  ["最近", "學怎麼跟 AI 一起做東西"],
];

const SKILLS: [string, string][] = [
  ["網頁", "Next.js、React、Canvas：這個網站和小遊戲"],
  ["遊戲", "Unity：StoryEditor 的劇情播放器"],
  ["AI 協作", "Claude Code、本機 AI 繪圖：ALICe 和她的像素美術"],
];

const QUESTS = ["ALICe：讓她能幫我管更多專案", "這個網站：我的像素頭像、更多文章"];

// 房間裡四個地方：牆上的螢幕、層架、桌上的任務卡、床頭的手機
const TEXTS: SceneTexts = {
  status: {
    title: "狀態",
    body: (
      <>
        <div className="flex items-center gap-6">
          <div className="px-portrait relative h-24 w-24 flex-none overflow-hidden">
            <Image src={`${BASE_PATH}/avatar.jpg`} alt="MeihAO" fill className="object-cover" />
          </div>
          <p className="px-window__title px-window__title--lg px-window__title--flush">MeihAO</p>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {STATUS.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </>
    ),
  },
  skills: {
    title: "技能",
    body: (
      <dl className="flex flex-col gap-4">
        {SKILLS.map(([k, v]) => (
          <div key={k}>
            <dt className="px-bullet text-accent-strong">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    ),
  },
  quests: {
    title: "進行中的任務",
    body: (
      <ul className="flex flex-col gap-3">
        {QUESTS.map((q) => (
          <li key={q} className="px-bullet">{q}</li>
        ))}
      </ul>
    ),
  },
  contact: {
    title: "聯絡",
    body: (
      <>
        <p>想聊聊作品或合作，可以從這裡找到我。</p>
        <div className="px-contact">
          <SiteLinks />
        </div>
      </>
    ),
  },
};

export default function AboutPage() {
  return <StudioScene scene="about" texts={TEXTS} />;
}
