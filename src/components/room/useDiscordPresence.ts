"use client";

import { useEffect, useState } from "react";

// 已加入 discord.gg/lanyard，填入使用者 ID 後卡片顯示即時狀態。
export const DISCORD_USER_ID = "377075673203736576";

export type PresenceStatus = "online" | "idle" | "dnd" | "offline";

export type Presence = {
  status: PresenceStatus;
  name: string;
  avatarUrl: string | null;
  customStatus: string | null;
  game: string | null;
  detail: string | null;
  live: boolean;
  /** 連線失敗（還沒拿到過即時資料） */
  failed: boolean;
};

// 拿到即時資料之前：不放看起來像真的狀態，卡片只顯示讀取中
const PENDING: Presence = {
  status: "offline",
  name: "MeihAO",
  avatarUrl: null,
  customStatus: null,
  game: null,
  detail: null,
  live: false,
  failed: false,
};

type LanyardActivity = { type: number; name?: string; details?: string; state?: string };

export const STATUS_META: Record<PresenceStatus, { label: string; color: string }> = {
  online: { label: "線上", color: "#3ba55d" },
  idle: { label: "閒置", color: "#faa81a" },
  dnd: { label: "勿擾", color: "#ed4245" },
  offline: { label: "離線", color: "#747f8d" },
};

export function useDiscordPresence(): Presence {
  const [presence, setPresence] = useState<Presence>(PENDING);

  useEffect(() => {
    if (!DISCORD_USER_ID) return; // 沒設定 ID，維持讀取中
    let active = true;

    const load = async () => {
      try {
        const res = await fetch(`https://api.lanyard.rest/v1/users/${DISCORD_USER_ID}`);
        const json = await res.json();
        if (!active) return;
        if (!json.success) throw new Error("lanyard");
        const d = json.data;
        const activities = (d.activities as LanyardActivity[] | undefined) ?? [];
        const playing = activities.find((a) => a.type === 0);
        const custom = activities.find((a) => a.type === 4);
        const user = d.discord_user;
        setPresence({
          status: d.discord_status as PresenceStatus,
          name: user?.global_name || user?.username || "Discord",
          avatarUrl: user?.avatar
            ? `https://cdn.discordapp.com/avatars/${DISCORD_USER_ID}/${user.avatar}.png?size=80`
            : null,
          customStatus: custom?.state ?? null,
          game: playing?.name ?? null,
          detail: playing?.details ?? playing?.state ?? null,
          live: true,
          failed: false,
        });
      } catch {
        // 抓不到：有拿到過就保留前一次資料；從沒拿到過就改說取不到
        if (active) setPresence((prev) => (prev.live ? prev : { ...prev, failed: true }));
      }
    };

    load();
    const id = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return presence;
}
