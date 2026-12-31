import type { Metadata } from "next";
import Link from "next/link";
import StudioScene, { type SceneTexts } from "@/components/studio/StudioScene";
import { pageMeta } from "@/lib/page-meta";
import { PUBLISHED_POSTS, postHref } from "@/lib/posts";

export const metadata: Metadata = pageMeta("/blog/", "冒險日誌", "MeihAO 的開發紀錄與心得。");

// 翻開的書裡一篇文章一站；路標是全部文章的清單
const TEXTS: SceneTexts = {
  ...Object.fromEntries(
    PUBLISHED_POSTS.map((post) => [
      post.slug,
      {
        title: post.title,
        body: (
          <>
            <time dateTime={post.date} className="text-muted">{post.date.replaceAll("-", "/")}</time>
            <p>{post.summary}</p>
            <div>
              <Link href={postHref(post)} className="px-btn px-btn--primary">讀下去</Link>
            </div>
          </>
        ),
      },
    ]),
  ),
  all: {
    title: "全部文章",
    body: (
      <ul className="flex flex-col gap-4">
        {PUBLISHED_POSTS.map((post) => (
          <li key={post.slug}>
            <time dateTime={post.date} className="block text-muted">{post.date.replaceAll("-", "/")}</time>
            <Link href={postHref(post)} className="text-accent-strong hover:text-ink">{post.title}</Link>
          </li>
        ))}
      </ul>
    ),
  },
};

export default function BlogPage() {
  return <StudioScene scene="blog" texts={TEXTS} />;
}
