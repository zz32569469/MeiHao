import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import { notFound } from "next/navigation";
import GameScreen from "@/components/game/GameScreen";
import PixelWindow from "@/components/ui/PixelWindow";
import { PUBLISHED_POSTS } from "@/lib/posts";

export const dynamicParams = false;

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
                <p key={j}>{p}</p>
              ))}
            </section>
          ))}
        </article>
      </PixelWindow>
    </GameScreen>
  );
}
