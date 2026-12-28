import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import { notFound } from "next/navigation";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import { PUBLISHED_POSTS } from "@/lib/posts";
import { BASE_PATH } from "@/lib/site-config";

export const dynamicParams = false;

/** 段落裡的 [文字](https://…) 換成外部連結，其他照原文 */
function Paragraph({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/);
  return (
    <p>
      {parts.map((part, i) =>
        i % 3 === 1 ? (
          <a key={i} href={parts[i + 1]} target="_blank" rel="noopener noreferrer" className="post-link">
            {part}
            <span aria-hidden="true">↗</span>
            <span className="sr-only">（另開分頁）</span>
          </a>
        ) : i % 3 === 2 ? null : (
          part
        ),
      )}
    </p>
  );
}

export function generateStaticParams() {
  return PUBLISHED_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = PUBLISHED_POSTS.find((p) => p.slug === slug);
  return post ? pageMeta(`/blog/${post.slug}/`, post.title, post.summary, "article", { publishedTime: post.date }) : {};
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = PUBLISHED_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <GameScreen title={post.title} back="/blog" backLabel="冒險日誌" next="about">
      <PixelWindow>
        <article className="flex flex-col gap-6">
          <header className="flex flex-col gap-2">
            <time dateTime={post.date} className="text-muted">{post.date.replaceAll("-", "/")}</time>
            <h1 className="px-window__title px-window__title--lg px-window__title--flush">{post.title}</h1>
          </header>
          {post.sections.map((sec, i) => (
            <section key={i} className="flex flex-col gap-4">
              {sec.heading && <h2 className="px-window__title px-window__title--flush mt-2">{sec.heading}</h2>}
              {sec.paragraphs.map((p, j) => (
                <Paragraph key={j} text={p} />
              ))}
              {sec.image && (
                <figure className="post-figure">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 靜態輸出，像素圖要原尺寸 */}
                  <img src={`${BASE_PATH}${sec.image.src}`} alt={sec.image.alt} width={sec.image.width} height={sec.image.height} loading="lazy" />
                  {sec.image.caption && <figcaption className="text-muted">{sec.image.caption}</figcaption>}
                </figure>
              )}
            </section>
          ))}
        </article>
      </PixelWindow>
    </GameScreen>
  );
}
