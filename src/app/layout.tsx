import type { Metadata } from "next";
import "@fontsource/fusion-pixel-12px-proportional-tc";
import PetalField from "@/components/PetalField";
import IdleScreensaverGate from "@/components/IdleScreensaverGate";
import NetStatus from "@/components/NetStatus";
import ClickGuard from "@/components/ClickGuard";
import { BASE_PATH, SITE_URL } from "@/lib/site-config";
import { OG_IMAGE, SITE_NAME } from "@/lib/page-meta";
import "./globals.css";

const description = "MeihAO 的像素遊戲風個人網站：作品、ALICe、開發日誌，和我住過的房間。";

export const metadata: Metadata = {
  title: { default: "MeihAO", template: "%s | MeihAO" },
  description,
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: `${BASE_PATH}/icon.png`,
  },
  // 首頁和沒有自己分享資料的頁（例 404）用這份；其他頁用 pageMeta 換成自己的
  openGraph: {
    title: SITE_NAME,
    description,
    url: `${BASE_PATH}/`,
    siteName: SITE_NAME,
    images: [OG_IMAGE],
    locale: "zh_TW",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description,
    images: [OG_IMAGE.url],
  },
};

// 白天／夜晚與減少動態：設定裡選過的優先。沒選過時日夜預設夜晚（燈城以夜景為主），減少動態跟系統
// 瀏覽器封鎖 storage（例：封鎖所有 Cookie、舊版私密模式寫入會丟錯）時，換成只存在這一頁記憶體裡的替代品，
// 頁面照常顯示，只是記不住設定和發現數
const settingsInitScript = `
  (function () {
    function memory() {
      var d = {};
      return {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : null; },
        setItem: function (k, v) { d[k] = String(v); },
        removeItem: function (k) { delete d[k]; },
        clear: function () { d = {}; },
        key: function (i) { return Object.keys(d)[i] || null; },
        get length() { return Object.keys(d).length; }
      };
    }
    ['localStorage', 'sessionStorage'].forEach(function (name) {
      try {
        var s = window[name];
        s.setItem('__probe', '1');
        s.removeItem('__probe');
      } catch (e) {
        try { Object.defineProperty(window, name, { value: memory(), configurable: true }); } catch (e2) {}
      }
    });
  })();
  (function () {
    function apply() {
      try {
        var html = document.documentElement;
        var theme = localStorage.getItem('theme');
        html.classList.toggle('dark', theme ? theme === 'dark' : true);
        var motion = localStorage.getItem('motion');
        html.classList.toggle('reduce-motion', motion ? motion === 'reduce' : matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch (e) {}
    }
    apply();
    // 按上一頁從瀏覽器快取還原的頁面不會重跑這段：在別頁改過的設定要重新套用
    addEventListener('pageshow', function (e) { if (e.persisted) apply(); });
  })();
`;

// 搜尋引擎用的人物資料
const personJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Person",
  name: "MeihAO",
  jobTitle: "軟體工程師",
  url: `${SITE_URL}${BASE_PATH}/`,
  sameAs: ["https://github.com/zz32569469"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant" className="h-full" suppressHydrationWarning>
      <head>
        {/* 放在 head 直接執行：第一次畫出來之前就套好日夜與減少動態，不會先閃一下別的配色 */}
        <script id="settings-init" dangerouslySetInnerHTML={{ __html: settingsInitScript }} />
        <link rel="preload" href={`${BASE_PATH}/fonts/fusion-pixel-subset.woff2`} as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body className="min-h-full">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personJsonLd }} />
        {children}
        <PetalField />
        <IdleScreensaverGate />
        <ClickGuard />
        <NetStatus />
      </body>
    </html>
  );
}
