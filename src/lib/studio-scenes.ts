import { WORKS } from "./works";

// 工作室裡走得進去的場景。id 對應 3D 引擎裡的物件；名稱用在名稱牌和按鈕上，文字內容寫在各自的頁面
export type SceneId = "works" | "about" | "alice";

type Scene = { title: string; hint: string; items: { id: string; name: string }[] };

export const SCENES: Record<SceneId, Scene> = {
  works: {
    title: "作品集",
    hint: "點一棟房子",
    items: WORKS.map((w) => ({ id: w.slug, name: w.title })),
  },
  about: {
    title: "關於我",
    hint: "點一個東西",
    items: [
      { id: "status", name: "狀態" },
      { id: "skills", name: "技能" },
      { id: "quests", name: "任務" },
      { id: "contact", name: "聯絡" },
    ],
  },
  alice: {
    title: "ALICe",
    hint: "點一個東西",
    items: [
      { id: "board", name: "任務板" },
      { id: "send", name: "分派工作" },
      { id: "stage", name: "像素動作" },
      { id: "desk", name: "她在哪裡" },
    ],
  },
};

export function sceneOf(pathname: string | null): SceneId | null {
  const slug = (pathname ?? "").replace(/^\/|\/$/g, "");
  return Object.hasOwn(SCENES, slug) ? (slug as SceneId) : null;
}
