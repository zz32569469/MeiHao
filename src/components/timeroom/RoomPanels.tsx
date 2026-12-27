"use client";

import Link from "next/link";
import GameShowcase from "@/components/games/GameShowcase";
import { WORKS } from "@/lib/works";
import WorkActions from "@/components/works/WorkActions";
import { EMAIL } from "@/components/EmailPanel";
import DiscordPresenceCard from "@/components/room/DiscordPresenceCard";

// 時光屋裡每件家具點開後的內容（從舊的 SVG 房間 RoomScene 搬來，內容不變，樣式改成像素視窗）。
// 熱點名稱和 roomEngine.js 裡家具掛的 hotspot 一樣。
export type HotspotId = "monitor" | "hobby" | "wip" | "works" | "contact" | "about";

export const HOTSPOT_LABEL: Record<HotspotId, string> = {
  monitor: "外接螢幕",
  hobby: "興趣收藏",
  wip: "筆電",
  works: "作品集",
  contact: "聯絡我",
  about: "關於我",
};

// 按鈕列的順序：照家具在畫面上由左到右
export const HOTSPOT_ORDER: HotspotId[] = ["about", "hobby", "wip", "monitor", "works", "contact"];

export const isHotspot = (name: string | null | undefined): name is HotspotId =>
  !!name && name in HOTSPOT_LABEL;

const HOBBY_ITEMS = [
  { name: "RG 攻擊自由", built: "2023" },
  { name: "HG 鋼彈", built: "2023" },
  { name: "HG 風靈", built: "2025" },
  { name: "RG 紅異端", built: "2025" },
];

const WIP_ITEMS = [
  { title: "個人網站・像素遊戲版", status: "進行中", note: "把整個網站做成像素遊戲：標題畫面、地圖，和這間時光屋。" },
];

// 筆電規格——2026-07-26 以 Win32 WMI 實機掃描填入
const PC_SPECS: [string, string][] = [
  ["機型", "MSI Katana 15 B13VFK"],
  ["CPU", "Intel Core i5-13420H（8 核 / 12 緒）"],
  ["GPU", "GeForce RTX 4060 Laptop 8GB"],
  ["RAM", "32GB DDR5-5600（16GB×2）"],
  ["儲存", "2TB NVMe SSD（1TB×2, Gen4）"],
];

// 外接螢幕那組周邊（螢幕型號實機掃描，鍵鼠由使用者提供）
const PERIPHERALS: [string, string][] = [
  ["螢幕", "MSI G255F"],
  ["鍵盤", "HyperX Alloy Core"],
  ["滑鼠", "Logitech G502"],
];

function SubTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="text-sm text-muted">{children}</h3>;
}

function SpecList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="border-2 border-line bg-bg">
      {rows.map(([k, v], i) => (
        <div key={k} className={`flex justify-between gap-4 px-3 py-1 ${i > 0 ? "border-t-2 border-line" : ""}`}>
          <dt className="shrink-0 whitespace-nowrap text-muted">{k}</dt>
          <dd className="min-w-0 text-right text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function RoomPanelBody({ id }: { id: HotspotId }) {
  switch (id) {
    case "monitor":
      return (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <SubTitle>即時動態</SubTitle>
            <DiscordPresenceCard />
          </div>
          <div className="flex flex-col gap-2">
            <SubTitle>周邊</SubTitle>
            <SpecList rows={PERIPHERALS} />
          </div>
        </div>
      );
    case "hobby":
      return (
        <ul className="flex flex-col gap-2">
          {HOBBY_ITEMS.map((item) => (
            <li key={item.name} className="flex justify-between gap-2 border-2 border-line bg-bg px-3 py-1">
              <span className="text-ink">{item.name}</span>
              <span className="text-muted">{item.built}</span>
            </li>
          ))}
        </ul>
      );
    case "wip":
      return (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <SubTitle>筆電規格</SubTitle>
            <SpecList rows={PC_SPECS} />
          </div>
          <div className="flex flex-col gap-2">
            <SubTitle>進行中</SubTitle>
            <ul className="flex flex-col gap-2">
              {WIP_ITEMS.map((item) => (
                <li key={item.title} className="border-2 border-line bg-bg px-3 py-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-ink">{item.title}</span>
                    <span className="text-accent">{item.status}</span>
                  </div>
                  <p className="text-muted">{item.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      );
    case "works":
      return (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <SubTitle>作品</SubTitle>
            <ul className="flex flex-col gap-2">
              {WORKS.map((work) => (
                <li key={work.title} className="border-2 border-line bg-bg px-3 py-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-ink">{work.title}</span>
                    <span className="text-muted">{work.year}</span>
                  </div>
                  <p className="text-muted">{work.tagline}</p>
                  <div className="mt-2">
                    <WorkActions work={work} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            <SubTitle>小遊戲</SubTitle>
            <GameShowcase />
          </div>
        </div>
      );
    case "contact":
      return (
        <ul className="flex flex-col gap-2">
          <li>
            <span className="text-muted">EMAIL　</span>
            <span className="select-all text-ink">{EMAIL}</span>
          </li>
          <li>
            <a href="https://github.com/zz32569469" target="_blank" rel="noopener noreferrer" className="px-btn">
              GitHub
            </a>
          </li>
        </ul>
      );
    case "about":
      return (
        <div className="flex flex-col items-start gap-3">
          <p className="text-ink">軟體工程師，愛玩遊戲。正在學用 AI 做自己想做的東西。</p>
          <Link href="/about/" className="px-btn">
            去「關於我」看更多
          </Link>
        </div>
      );
  }
}
