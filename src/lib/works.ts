// 作品資料：作品集頁、作品詳細頁（/works/<slug>）與時光屋的作品面板共用
// 文字是草稿，之後再改；作品清單：StoryEditor、小遊戲、ALICe，其他之後補
export type Work = {
  slug: string;
  title: string;
  year: string;
  tagline: string;
  points: string[];
  /** 外部試玩網址 */
  demo?: string;
  /** 原始碼網址 */
  repo?: string;
  /** 站內有自己的頁面時（例：ALICe），按鈕直接連過去，不做詳細頁 */
  page?: { href: string; label: string };
  /** 詳細頁裡直接嵌入可玩的東西 */
  play?: "mini-games";
};

export const WORKS: Work[] = [
  {
    slug: "story-editor",
    title: "StoryEditor",
    year: "2026",
    tagline: "遊戲劇情／對話編輯器。編輯器跑在網頁，播放器在 Unity，兩端共用一份 .story.json。",
    points: [
      "分支選項、條件、變數的完整對話系統",
      "文字特效用內嵌標記，網頁預覽與 Unity 共用同一份標籤定義",
      "Excel 雙向同步，匯回時以三方合併處理衝突",
    ],
    demo: "https://zz32569469.github.io/StoryEditor/",
    repo: "https://github.com/zz32569469/StoryEditor",
  },
  {
    slug: "alice",
    title: "ALICe",
    year: "2026",
    tagline: "我的 AI 專案助手：本機服務加網頁工作台，幫我分派、追蹤各個專案，也有自己的像素美術。",
    points: [
      "本機服務保存專案卡、任務與進度，網頁工作台在手機上也能看",
      "接上 Claude Code，多個工作 session 分工，要我決定的事集中到收件匣遠端回答",
      "像素角色、待機動畫和房間，也是這個專案的一部分",
    ],
    page: { href: "/alice", label: "去 ALICe 那裡" },
  },
  {
    slug: "mini-games",
    title: "網頁小遊戲",
    year: "2026",
    tagline: "練手時自己用 Canvas 刻的三個小遊戲：小恐龍、貪食蛇、小精靈，在這裡就能玩。",
    points: [
      "沒有用遊戲引擎，遊戲迴圈、碰撞和計分都自己寫",
      "調過手感：小恐龍按越久跳越高，小精靈的鬼放慢到抓得住節奏",
      "最高分存在瀏覽器裡，下次來還在",
    ],
    play: "mini-games",
  },
];

export function workHref(work: Work) {
  return work.page?.href ?? `/works/${work.slug}`;
}
