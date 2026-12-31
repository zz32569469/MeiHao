// 探索場景裡可以調查的細節（id 對應 public/explore/<場景>/scene.json 的 spots），內容在各場景的檔案。
// 寫法：場景是世界觀，介紹的東西都是網站裡真的有的（作品、時光屋、ALICe、聯絡方式）；
// 沒有依據的事只寫成傳聞或景物，不寫成屋主的經歷。一頁兩三行，關鍵詞用『』。

import { LANTERN_LORE } from "./explore-lore-lantern";

export type Lore = {
  /** 對話框上的名稱 */
  name: string;
  /** 一頁一段 */
  pages: string[];
  /** 看完可以直接過去的地方 */
  link?: { href: string; label: string };
  /** 說明框一律放下面（要看的東西畫在畫面最上面，例：塔頂的天車） */
  low?: boolean;
  /** 看到最後一頁、關掉之後她做的動作（要讓她站在朝右的位置：場景的 stand 放在東西左邊） */
  act?: "slash" | "cast";
  /** 東西的上緣（場景座標 y）：一整片、比 ◆ 高很多的東西（例：一串散頁），調查提示放在它上面，不蓋住它 */
  top?: number;
};

export const LORE: Record<string, Lore> = LANTERN_LORE;
