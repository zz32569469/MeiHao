// ALICe 已定案的像素動作：播放序、每秒幾格、腳的位置、疊在身上的光。
// ALICe 頁（MoveStage）、找不到頁面（404）和燈城（explore/runtime.js）共用這一份。
//
// 圖都是真像素、朝畫面右；朝左的另外畫，不能把這些左右翻（蝴蝶結、長襪左右不同）。
// order 是播放序（第幾格，從 0 起，重複就是停拍）；ax、foot 是兩腳中間那一欄、腳底那一列，換動作時對齊用。

export type MoveFx = {
  /** public/alice/sprites/ 底下的檔名，橫排 */
  file: string;
  w: number;
  h: number;
  /** 疊在本體格子的哪裡（左上角，可以超出格子） */
  dx: number;
  dy: number;
  /** 第幾拍（從 0 起）放第幾格 */
  at: Record<number, number>;
  /** 畫在她後面 */
  behind?: boolean;
};

export type AliceMove = {
  key: string;
  name: string;
  /** 一句話說明 */
  note: string;
  file: string;
  w: number;
  h: number;
  /** 一排幾格（沒寫就是全部排一排） */
  cols?: number;
  ax: number;
  foot: number;
  fps: number;
  order: number[];
  fx?: MoveFx[];
  /** 圖裡連背景都有，鋪滿整個舞台 */
  scene?: boolean;
  /** 減少動態時停在第幾拍 */
  still: number;
};

/** 從第 from 拍開始，一拍一格放 n 格 */
const run = (from: number, n: number, first = 0) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [from + i, first + i]));
/** [格, 停拍] 攤成播放序 */
const beats = (...list: [number, number][]) => list.flatMap(([frame, n]) => Array<number>(n).fill(frame));
const seq = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const BREATHE: AliceMove = {
  key: "breathe",
  name: "呼吸",
  note: "平常站著的樣子。",
  file: "breathe.png",
  w: 58,
  h: 122,
  ax: 29,
  foot: 119,
  fps: 6,
  order: [0, 0, 0, 0, 0, 0, 1, 3, 2, 2, 3, 1],
  still: 0,
};

export const YAWN: AliceMove = {
  key: "yawn",
  name: "哈欠",
  note: "站久了會睏。",
  file: "yawn.png",
  w: 61,
  h: 122,
  ax: 31,
  foot: 119,
  fps: 6,
  order: [1, 2, 3, 4, 4, 4, 4, 4, 4, 3, 2, 5],
  still: 5,
};

export const CHEER: AliceMove = {
  key: "cheer",
  name: "歡呼",
  note: "事情做完的時候。",
  file: "cheer.png",
  w: 96,
  h: 133,
  ax: 47,
  foot: 130,
  fps: 6,
  order: [0, 0, 1, 1, 2, 3, 4, 4, 4, 4, 5, 6, 6, 7],
  fx: [{ file: "cheer-fx.png", w: 72, h: 64, dx: 12, dy: -36, at: run(6, 3) }],
  still: 6,
};

export const JUMP: AliceMove = {
  key: "jump",
  name: "跳躍落地",
  note: "落地要蹲一下，再喘口氣。",
  file: "jump.png",
  w: 112,
  h: 160,
  ax: 55,
  foot: 154,
  fps: 6,
  order: [0, 1, 1, 2, 3, 4, 5, 6, 7, 7, 8, 0, 0],
  fx: [
    { file: "jump-dust.png", w: 112, h: 40, dx: 0, dy: 124, at: run(7, 3) },
    { file: "jump-sigh.png", w: 40, h: 28, dx: 71, dy: 71, at: run(8, 2) },
  ],
  still: 5,
};

export const SPIN: AliceMove = {
  key: "spin",
  name: "跳起轉一圈",
  note: "轉完沒站穩，有點害羞。",
  file: "spin.png",
  w: 200,
  h: 190,
  ax: 99,
  foot: 172, // 離地的高度已經畫在格子裡
  fps: 12,
  order: beats([0, 5], [1, 3], [2, 1], [3, 2], [4, 2], [5, 1], [6, 1], [7, 3], [8, 2], [9, 5], [10, 12]),
  still: 26,
};

export const SLASH: AliceMove = {
  key: "slash",
  name: "揮擊",
  note: "揮完會把袖口理好。",
  file: "slash.png",
  w: 190,
  h: 170,
  ax: 87,
  foot: 156,
  fps: 12,
  order: beats([0, 3], [1, 1], [2, 1], [3, 1], [4, 3], [5, 1], [6, 4], [7, 1], [8, 1], [9, 2], [10, 1], [11, 3]),
  fx: [{ file: "slash-fx.png", w: 190, h: 170, dx: 0, dy: 0, at: run(9, 4), behind: true }],
  still: 9,
};

export const ORB: AliceMove = {
  key: "orb",
  name: "施法",
  note: "把光攢在手心，推出去。",
  file: "orb.png",
  w: 112,
  h: 160,
  ax: 56,
  foot: 154,
  fps: 6,
  order: beats([0, 1], [1, 2], [2, 1], [3, 1], [4, 2], [5, 1], [6, 1], [7, 1], [8, 1], [0, 2]),
  fx: [{ file: "orb-fx.png", w: 164, h: 52, dx: 36, dy: 52, at: { ...run(1, 2), ...run(5, 4, 2) } }],
  still: 6,
};

export const CAST: AliceMove = {
  key: "cast",
  name: "捧光",
  note: "捧著光，帶到腰後再送出。",
  file: "cast.png",
  w: 160,
  h: 160,
  ax: 80,
  foot: 154,
  fps: 12,
  order: beats([0, 2], [1, 2], [2, 6], [3, 2], [4, 4], [5, 1], [6, 1], [7, 4], [8, 2], [9, 2], [10, 2], [11, 2], [12, 2], [0, 3]),
  fx: [{ file: "cast-fx.png", w: 192, h: 60, dx: 40, dy: 60, at: run(2, 22) }],
  still: 7,
};

/** 舞台的大小（像素）：和「大魔法」的場景一樣大 */
export const STAGE_W = 250;
export const STAGE_H = 186;

export const MAGIC_YAWN: AliceMove = {
  key: "magic-yawn",
  name: "睏睏的大魔法",
  note: "哈欠打到一半也能施法。",
  file: "magic-yawn.webp",
  w: STAGE_W,
  h: STAGE_H,
  cols: 8,
  ax: 0,
  foot: 0,
  fps: 12,
  order: [...beats([0, 6]), ...seq(1, 42)],
  scene: true,
  still: 25,
};

export const MAGIC: AliceMove = {
  key: "magic",
  name: "大魔法",
  note: "從詠唱到收招，完整一次。",
  file: "magic.webp",
  w: STAGE_W,
  h: STAGE_H,
  cols: 10,
  ax: 0,
  foot: 0,
  fps: 12,
  order: [0, 0, 0, 0, 1, 1, 2, 3, 4, 5, 3, 6, 7, 7, 8, 8, 8, ...seq(9, 99), 99, 100, 101, 102, 102, 103, 103],
  scene: true,
  still: 79,
};

/** ALICe 頁的動作清單，照這個順序排 */
export const ALICE_MOVES: AliceMove[] = [BREATHE, YAWN, CHEER, JUMP, SPIN, SLASH, ORB, CAST, MAGIC_YAWN, MAGIC];
