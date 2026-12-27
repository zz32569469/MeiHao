// ALICe 已定案的像素動作。
// 網站只放呼吸、哈欠兩個安靜的動作。
// order 是播放序（sheet 第幾格，從 0 起），fps 是每秒幾格；格高 122，腳底對齊。
export type AliceSprite = {
  key: string;
  name: string;
  src: string;
  frameW: number;
  frameH: number;
  order: number[];
  fps: number;
};

export const ALICE_SPRITES: AliceSprite[] = [
  { key: "breathe", name: "呼吸", src: "/alice/sprites/breathe.png", frameW: 58, frameH: 122, order: [0, 0, 0, 0, 0, 0, 1, 3, 2, 2, 3, 1], fps: 6 },
  { key: "yawn", name: "哈欠", src: "/alice/sprites/yawn.png", frameW: 61, frameH: 122, order: [1, 2, 3, 4, 4, 4, 4, 4, 4, 3, 2, 5], fps: 6 },
];
