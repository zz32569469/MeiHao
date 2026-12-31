import type { Metadata } from "next";
import { pageMeta } from "@/lib/page-meta";
import StudioMap from "@/components/studio/StudioMap";

export const metadata: Metadata = pageMeta("/map/", "地圖", "要去哪裡？作品集、時光屋、ALICe、冒險日誌、關於我。");

export default function MapPage() {
  return <StudioMap />;
}
