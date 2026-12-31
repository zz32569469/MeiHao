import StudioStage from "@/components/studio/StudioStage";
import { PUBLISHED_POSTS } from "@/lib/posts";

const STOPS = PUBLISHED_POSTS.map(({ slug, title }) => ({ slug, title }));

// 地圖和從地圖走得進去的四頁共用一間 3D 工作室：畫布放在這一層，在這幾頁之間換頁不會重建
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <StudioStage posts={STOPS}>{children}</StudioStage>;
}
