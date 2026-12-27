import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import { notFound } from "next/navigation";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import WorkActions from "@/components/works/WorkActions";
import GameShowcase from "@/components/games/GameShowcase";
import { WORKS } from "@/lib/works";

// 作品詳細頁：有站內頁面的作品（ALICe）不做這頁
const DETAIL_WORKS = WORKS.filter((work) => !work.page);

export function generateStaticParams() {
  return DETAIL_WORKS.map((work) => ({ slug: work.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const work = DETAIL_WORKS.find((w) => w.slug === slug);
  return work ? pageMeta(`/works/${work.slug}/`, work.title, work.tagline) : {};
}

export default async function WorkDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const work = DETAIL_WORKS.find((w) => w.slug === slug);
  if (!work) notFound();

  return (
    <GameScreen title={work.title} back="/works" backLabel="作品集">
      <div className="flex flex-col gap-6">
        {/* 能在這頁玩的作品，遊戲放最前面：從「進去玩」進來，第一屏就看得到 */}
        {work.play === "mini-games" && (
          <PixelWindow title="來玩">
            <GameShowcase />
          </PixelWindow>
        )}
        <PixelWindow as="article">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="px-window__title px-window__title--lg px-window__title--flush">{work.title}</h2>
              <span className="text-muted">{work.year}</span>
            </div>
            <p>{work.tagline}</p>
            <WorkActions work={work} showDetail={false} />
            <section className="flex flex-col gap-2">
              <h3 className="text-muted">做了什麼</h3>
              <ul className="flex flex-col gap-2">
                {work.points.map((point) => (
                  <li key={point} className="px-bullet">
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </PixelWindow>
      </div>
    </GameScreen>
  );
}
