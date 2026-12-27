// 地圖上的地點（slug 對應像素地圖 map-spots.json 的 id）
export type Location = {
  slug: string;
  name: string;
  href: string;
  blurb: string;
};

export const LOCATIONS: Location[] = [
  { slug: "room", name: "時光屋", href: "/room", blurb: "我住過的房間，和當時的自己。" },
  { slug: "works", name: "作品集", href: "/works", blurb: "做過的東西，可以直接試玩。" },
  { slug: "alice", name: "ALICe", href: "/alice", blurb: "我做的 AI 助手，和她的像素美術。" },
  { slug: "blog", name: "冒險日誌", href: "/blog", blurb: "開發紀錄與心得。" },
  { slug: "about", name: "關於我", href: "/about", blurb: "我是誰、怎麼聯絡我。" },
];
