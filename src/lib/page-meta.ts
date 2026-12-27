import type { Metadata } from "next";
import { BASE_PATH } from "@/lib/site-config";

export const SITE_NAME = "MeihAO";
export const OG_IMAGE = {
  url: `${BASE_PATH}/og.png`,
  width: 1200,
  height: 630,
  alt: "MeihAO：趴在桌上的 ALICe 像素圖和網站標題",
};

// 每頁自己的分享資料：分享出去的標題、介紹、網址都是這一頁的，canonical 指向自己
// （子頁的 openGraph 會整個取代根版面的，所以圖、網站名稱、語系都要一起給）
export function pageMeta(path: string, title: string | null, description: string, type: "website" | "article" = "website", extra: { publishedTime?: string } = {}): Metadata {
  const url = `${BASE_PATH}${path}`;
  const full = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: url },
    openGraph: {
      title: full,
      description,
      url,
      siteName: SITE_NAME,
      images: [OG_IMAGE],
      locale: "zh_TW",
      type,
      ...(type === "article" && extra.publishedTime ? { publishedTime: extra.publishedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: full,
      description,
      images: [OG_IMAGE.url],
    },
  };
}
