import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import Link from "next/link";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import { PUBLISHED_POSTS, postHref } from "@/lib/posts";

export const metadata: Metadata = pageMeta("/blog/", "冒險日誌", "MeihAO 的開發紀錄與心得。");

export default function BlogPage() {
  return (
    <GameScreen title="冒險日誌" next="about">
      <div className="flex flex-col gap-8">
        {PUBLISHED_POSTS.map((post) => (
          <PixelWindow key={post.slug}>
            <article className="flex flex-col gap-3">
              <time dateTime={post.date} className="text-muted">{post.date.replaceAll("-", "/")}</time>
              <h2 className="px-window__title px-window__title--lg px-window__title--flush">
                <Link href={postHref(post)} className="hover:text-accent-strong">{post.title}</Link>
              </h2>
              <p>{post.summary}</p>
              <div>
                <Link href={postHref(post)} className="px-btn px-btn--primary">讀下去</Link>
              </div>
            </article>
          </PixelWindow>
        ))}
      </div>
    </GameScreen>
  );
}
