// 字型子集化：掃全站原始碼用到的字，只留這些字做成小字型檔。
// 建置前自動跑（npm run build 的 prebuild）。缺字的動態文字（例：Discord 上的遊戲名稱）
// 由 CSS 字型順序退回完整字型，瀏覽器只有遇到缺字時才會下載完整字型。
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import subsetFont from "subset-font";

const root = path.resolve(import.meta.dirname, "..");
const FONT = "node_modules/@fontsource/fusion-pixel-12px-proportional-tc/files/fusion-pixel-12px-proportional-tc-latin-400-normal.woff2";
const OUT = "public/fonts/fusion-pixel-subset.woff2";
const SCAN = ["src"];
const EXT = new Set([".ts", ".tsx", ".js", ".mjs", ".css", ".json", ".md", ".mdx"]);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (EXT.has(path.extname(entry.name))) yield p;
  }
}

const chars = new Set();
// 英數與常用符號全部保留（動態數字、網址、分數）
for (let c = 0x20; c < 0x7f; c++) chars.add(String.fromCharCode(c));
for (const c of "，。、；：？！「」『』（）【】《》〈〉…—–～·・▶◀◆▲▼★☆♪") chars.add(c);
for (const dir of SCAN) {
  for await (const file of walk(path.join(root, dir))) {
    for (const c of await readFile(file, "utf8")) if (c.codePointAt(0) > 0x7e) chars.add(c);
  }
}

const full = await readFile(path.join(root, FONT));
const subset = await subsetFont(full, [...chars].join(""), { targetFormat: "woff2" });
await mkdir(path.dirname(path.join(root, OUT)), { recursive: true });
await writeFile(path.join(root, OUT), subset);
console.log(`字型子集：${chars.size} 字，${(full.length / 1024).toFixed(0)} KB → ${(subset.length / 1024).toFixed(0)} KB（${OUT}）`);
