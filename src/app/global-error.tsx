"use client";

import { BASE_PATH } from "@/lib/site-config";

// 連最外層都沒載起來時的備用頁：樣式可能也沒載到，只用最少的行內樣式
export default function GlobalError() {
  return (
    <html lang="zh-Hant">
      <body style={{ margin: 0, minHeight: "100vh", background: "#1c1a16", color: "#e9e0cb", fontFamily: "monospace" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "48px 24px", lineHeight: 1.6 }}>
          <h1 style={{ fontSize: 24, color: "#c9a45c" }}>這一頁沒載完整</h1>
          <p>可能是網路斷了，或網站剛好在更新。連上網路後重新整理一次就好。</p>
          <p style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button type="button" onClick={() => location.reload()} style={{ font: "inherit", padding: "8px 16px", minHeight: 44 }}>
              重新整理
            </button>
            <a href={`${BASE_PATH}/`} style={{ color: "#c9a45c", padding: "8px 0", minHeight: 44 }}>
              回標題
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
