// 冒險日誌的文章。草稿由 Claude 寫、我再改；draft: true 的文章不會出現在網站上。
// 版面規則：一段兩三句就換段、手機一行約 13 個字，所以段落寫短；小標題用來分段落。
// 段落裡寫 [文字](https://…) 會變成連結（另開分頁）。
// 段落後面可以放一張圖：src 是 public 底下的路徑（例 /blog/xxx.png），alt 給看不到圖的人，caption 是圖下面的一行字
export type PostImage = { src: string; alt: string; caption?: string; width: number; height: number };
export type PostSection = { heading?: string; paragraphs: string[]; image?: PostImage };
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
    slug: "ai-prompt-library",
    title: "介紹一個 AI 畫風提示詞庫",
    date: "2026-12-28",
    summary: "@hhxk233 把畫 AI 女孩子用過的提示詞整理成一個庫，一種畫風一頁，附例圖。",
    sections: [
      {
        heading: "這是什麼",
        paragraphs: [
          "在 X 上看到 [@hhxk233 的一篇貼文](https://x.com/hhxk233/status/2137187998001504460)，教怎麼用 AI 畫簡筆畫頭像。",
          "作者把九個 AI 畫成女孩子，這些圖用過的提示詞都整理在一個 GitHub 庫：[My-Life-With-AIs-Library](https://github.com/hhxk233/My-Life-With-AIs-Library)。",
          "一種畫風一頁，放一張例圖和當時真的用過的提示詞。目前有 32 種，還在陸續增加。",
        ],
      },
      {
        heading: "兩張圖各管一件事",
        paragraphs: [
          "畫的時候給 AI 兩張參考圖。",
          "第一張是自己的角色，只管她長什麼樣子。第二張是那種畫風的例圖，只管怎麼畫、畫面留多少白。",
          "提示詞裡也照這樣寫明：第一張只看長相，第二張只看畫法。",
        ],
      },
      {
        heading: "只改三處",
        paragraphs: [
          "提示詞是英文的，大部分照用就好。",
          "換成自己的角色時，只改三個地方：名字、顏色，還有表情和小裝飾。",
          "提示詞全文和例圖在[簡筆畫頭像那一頁](https://github.com/hhxk233/My-Life-With-AIs-Library/blob/main/prompts/08_doodle_avatars.md)。",
        ],
      },
      {
        heading: "庫裡還有什麼",
        paragraphs: [
          "讓頭像動起來的循環動圖：影片的第一格和最後一格放同一張圖，播完會回到原本的姿勢，所以能一直循環。",
          "還有住在桌上的小人短片，和畫四格漫畫的流程。",
          "另一份流程從一張喜歡的圖開始：先整理要學和不要學的地方，畫一張樣張，通過了才畫整套，最後逐張檢查。",
        ],
      },
      {
        heading: "出處",
        paragraphs: [
          "例圖是用 GPT 內建的畫圖功能做的，提示詞由 Claude 和 GPT 一起寫。",
          "作者說提示詞文字可以隨便用，圖片可以當參考，轉載要註明 @hhxk233。",
          "畫風最早來自作者在網路上看到的圖，原圖不在庫裡；角色形象參考了 genderswapai.com 的設定。",
        ],
      },
    ],
  },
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
