import type { Metadata } from "next";
import DiscordPresenceCard from "@/components/room/DiscordPresenceCard";
import StudioScene, { type SceneTexts } from "@/components/studio/StudioScene";
import { pageMeta } from "@/lib/page-meta";

export const metadata: Metadata = pageMeta("/room/", "時光屋", "MeihAO 住過的房間，做成可以逛的像素房間：點家具看當時在玩什麼、做什麼。");

// 住過的房間，新的在前；多一間要先在 3D 引擎裡蓋好，才加在這裡
const ROOMS = [{ id: "2026", label: "起點", period: "2026.01 – 至今" }];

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

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm text-muted">{title}</h3>
      {children}
    </div>
  );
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

const TEXTS: SceneTexts = {
  timeline: {
    title: "房間時間軸",
    body: (
      <>
        <p>我住過的房間，和當時的自己。每搬一次家，就在這裡留下一間。</p>
        <ul className="flex flex-col gap-3">
          {ROOMS.map((room) => (
            <li key={room.id} className="px-bullet">
              {room.label} <span className="text-muted">{room.period}</span>
            </li>
          ))}
        </ul>
      </>
    ),
  },
  hobby: {
    title: "興趣收藏",
    body: <SpecList rows={HOBBY_ITEMS.map((item) => [item.name, item.built])} />,
  },
  wip: {
    title: "筆電",
    body: (
      <>
        <Part title="筆電規格">
          <SpecList rows={PC_SPECS} />
        </Part>
        <Part title="進行中">
          <ul className="flex flex-col gap-2">
            {WIP_ITEMS.map((item) => (
              <li key={item.title} className="border-2 border-line bg-bg px-3 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-ink">{item.title}</span>
                  <span className="shrink-0 text-accent">{item.status}</span>
                </div>
                <p className="text-muted">{item.note}</p>
              </li>
            ))}
          </ul>
        </Part>
      </>
    ),
  },
  monitor: {
    title: "外接螢幕",
    body: (
      <>
        <Part title="即時動態">
          <DiscordPresenceCard />
        </Part>
        <Part title="周邊">
          <SpecList rows={PERIPHERALS} />
        </Part>
      </>
    ),
  },
};

export default function RoomPage() {
  return <StudioScene scene="room" texts={TEXTS} />;
}
