import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import StudioScene from "@/components/studio/StudioScene";
import WorkActions from "@/components/works/WorkActions";
import { WORKS } from "@/lib/works";

export const metadata: Metadata = pageMeta("/works/", "作品集", "MeihAO 做過的東西：StoryEditor 劇情編輯器、ALICe AI 專案助手、網頁小遊戲，可以直接試玩。");

// 一件作品一棟房子；作品資料在 lib/works.ts
const TEXTS = Object.fromEntries(
  WORKS.map((work) => [
    work.slug,
    {
      title: work.title,
      meta: work.year,
      body: (
        <>
          <p>{work.tagline}</p>
          <ul className="flex flex-col gap-2">
            {work.points.map((point) => (
              <li key={point} className="px-bullet">
                {point}
              </li>
            ))}
          </ul>
          <WorkActions work={work} />
        </>
      ),
    },
  ]),
);

export default function WorksPage() {
  return <StudioScene scene="works" texts={TEXTS} />;
}
