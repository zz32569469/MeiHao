import { WORKS } from "./works";

// 工作室裡走得進去的場景。id 對應 3D 引擎裡的物件；名稱用在名稱牌和按鈕上，文字內容寫在各自的頁面
export type SceneId = "works" | "about" | "alice" | "blog" | "room";

type Item = { id: string; name: string };
type Scene = { title: string; hint: string; items: Item[] };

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
  blog: {
    title: "冒險日誌",
    hint: "點一站",
    items: [{ id: "all", name: "全部文章" }],
  },
  room: {
    title: "時光屋",
    hint: "點一件家具",
    items: [
      { id: "timeline", name: "房間時間軸" },
      { id: "hobby", name: "興趣收藏" },
      { id: "wip", name: "筆電" },
      { id: "monitor", name: "外接螢幕" },
    ],
  },
};

/** 冒險日誌的一站；只帶標題，文章全文不進瀏覽器的程式裡 */
export type Stop = { slug: string; title: string };
const STOPS = 3; // 書裡最多放三站，其他文章在「全部文章」裡

export function sceneItems(scene: SceneId, posts: Stop[]): Item[] {
  const { items } = SCENES[scene];
  return scene === "blog" ? [...posts.slice(0, STOPS).map((p) => ({ id: p.slug, name: p.title })), ...items] : items;
}

export function sceneOf(pathname: string | null): SceneId | null {
  const slug = (pathname ?? "").replace(/^\/|\/$/g, "");
  return Object.hasOwn(SCENES, slug) ? (slug as SceneId) : null;
}
