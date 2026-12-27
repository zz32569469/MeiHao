import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import TitleScreen from "@/components/game/TitleScreen";

// 首頁：canonical 指向自己（標題和介紹用根版面的）
export const metadata: Metadata = pageMeta("/", null, "MeihAO 的像素遊戲風個人網站：作品、ALICe、開發日誌，和我住過的房間。");

export default function Home() {
  return <TitleScreen />;
}
