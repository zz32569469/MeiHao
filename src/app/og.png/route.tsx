import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";

export const dynamic = "force-static";

// 分享預覽圖：標題畫面的 ALICe 趴桌像素圖，疊上像素字標題（和網站標題畫面同一套樣式）
const SIZE = { width: 1200, height: 630 };
const FONT = "node_modules/@fontsource/fusion-pixel-12px-proportional-tc/files/fusion-pixel-12px-proportional-tc-latin-400-normal.woff";

export async function GET() {
  const root = process.cwd();
  const [fontData, poster] = await Promise.all([
    readFile(path.join(root, FONT)),
    // 1280×720 → 1120×630（最近鄰保持像素邊緣），整張往右放，左邊留黑底放字，臉在右半
    sharp(path.join(root, "public/idle/alice-desk-poster.jpg"))
      .resize(1120, 630, { kernel: "nearest" })
      .modulate({ brightness: 0.75 })
      .jpeg({ quality: 85 })
      .toBuffer(),
  ]);
  const bg = `data:image/jpeg;base64,${poster.toString("base64")}`;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#000" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og 只吃 img */}
        <img src={bg} width={1120} height={630} alt="" style={{ position: "absolute", left: 400, top: 0 }} />
        <div
          style={{
            position: "absolute",
            left: 400,
            top: 0,
            width: 320,
            height: 630,
            backgroundImage: "linear-gradient(to right, #000, rgba(0,0,0,0))",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            padding: "96px 64px",
            width: 640,
            fontFamily: "Fusion Pixel",
          }}
        >
          <div style={{ display: "flex", fontSize: 132, lineHeight: 1, color: "#ffd79a", textShadow: "8px 8px 0 #6b3a12" }}>
            MeihAO
          </div>
          <div style={{ display: "flex", fontSize: 48, color: "#e8c99a" }}>
            愛玩遊戲的軟體工程師
          </div>
          <div style={{ display: "flex", fontSize: 36, color: "#f3e6cc", marginTop: 48 }}>
            ▶ 開始遊戲
          </div>
        </div>
      </div>
    ),
    { ...SIZE, fonts: [{ name: "Fusion Pixel", data: fontData, style: "normal", weight: 400 }] },
  );
}
