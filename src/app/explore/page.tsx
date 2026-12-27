import type { Metadata } from "next";
import { preload } from "react-dom";
import { BASE_PATH } from "@/lib/site-config";
import { pageMeta } from "@/lib/page-meta";
import ExploreStage from "./ExploreStage";
import { EXPLORE_SCENE } from "@/lib/explore-scene";

export const metadata: Metadata = pageMeta("/explore/", EXPLORE_SCENE.name, `沿著${EXPLORE_SCENE.name}走，進每個地點：時光屋、作品集、ALICe、冒險日誌、關於我。`);

// 夜晚（預設）那一套：和程式一起開始下載，不等程式跑到才一張一張抓（白天的人之後還是會用到這套）
const SCENE_DIR = `${BASE_PATH}/explore/${EXPLORE_SCENE.dir}`;
const NIGHT_LAYERS = ["sky", "far", "midfar", "mid", "fog", "play", "near"].map((n) => `${SCENE_DIR}/soul-${n}-night.png`);
const NIGHT_EXTRA = [`${SCENE_DIR}/sprite-flame-night.png`, `${SCENE_DIR}/sprite-moths.png`, `${BASE_PATH}/explore/alice/breath-r-night.png`, `${BASE_PATH}/explore/alice/walk-r-night.png`];

export default function ExplorePage() {
  preload(`${SCENE_DIR}/scene.json`, { as: "fetch", crossOrigin: "anonymous" });
  for (const src of [...NIGHT_LAYERS, ...NIGHT_EXTRA]) preload(src, { as: "image" });
  return (
    <main data-petal-content>
      <ExploreStage />
    </main>
  );
}
