// 冒險日誌的文章。草稿由 Claude 寫、我再改；draft: true 的文章不會出現在網站上。
// 版面規則：一段兩三句就換段、手機一行約 13 個字，所以段落寫短；小標題用來分段落。
export type PostSection = { heading?: string; paragraphs: string[] };
export type Post = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  summary: string;
  sections: PostSection[];
  draft?: boolean;
};

export const POSTS: Post[] = [
  {
    slug: "pixel-redesign",
    title: "把個人網站改成一款像素遊戲",
    date: "2026-12-21",
    summary: "從梅花明體字的作品集，改成有標題畫面、地圖和時光屋的像素遊戲風網站。",
    sections: [
      {
        paragraphs: [
          "原本的網站是一頁作品集：梅花、明體字、往下捲。",
          "它沒什麼不好，只是不像我。我喜歡遊戲，網站卻一點也不好玩。",
          "所以這次整個重做：進來先看到標題畫面，按「開始遊戲」才出發。",
        ],
      },
      {
        heading: "標題畫面",
        paragraphs: [
          "背景是 ALICe 趴在桌上打瞌睡的像素動畫，咖啡還冒著煙。",
          "選單有「開始遊戲」「地圖」「設定」三個。設定裡有白天、夜晚和減少動態。",
        ],
      },
      {
        heading: "燈城和地點",
        paragraphs: [
          "開始遊戲之後會走進一座被霧淹沒的燈城，從時光屋門口出發，路上的東西都可以調查看看。其他地點（作品集、ALICe、冒險日誌、關於我）按 M 或點上方的「地圖」一步就到。",
          "每個地點是一頁遊戲視窗，左上角回燈城，最下面有「下一站」，一路點下去就能逛完。",
          "不想走路的話，隨時按 M 打開地圖：一座小島，白天、夜晚各一張，點房子就能進去，也可以用方向鍵選。",
        ],
      },
      {
        heading: "時光屋",
        paragraphs: [
          "時光屋是之前做的像素房間，用 three.js 擺在畫面中間。",
          "白天、夜晚各一張，點房間裡的東西會打開對應的面板。",
        ],
      },
      {
        heading: "字",
        paragraphs: [
          "全站用同一套像素字。完整的中文字型將近 600 KB，對一個小網站太重了。",
          "現在建置前會掃一遍網站用到的字，只留下這些，縮到大約 30 KB。",
          "遇到沒收進去的字，瀏覽器才會去下載完整的字型補上。",
        ],
      },
      {
        heading: "接下來",
        paragraphs: [
          "我的像素頭像、地圖上的小 ALICe，還有更多文章。",
          "如果你看到這篇，代表網站已經換好了，歡迎到處逛逛。",
        ],
      },
    ],
  },
];

export const PUBLISHED_POSTS = POSTS.filter((p) => !p.draft).sort((a, b) => b.date.localeCompare(a.date));
export const postHref = (post: Post) => `/blog/${post.slug}`;
