"use client";

import { useState } from "react";
import PixelMenu from "@/components/ui/PixelMenu";
import SettingsDialog from "@/components/ui/SettingsDialog";
import VisitorCounter from "@/components/VisitorCounter";
import { SiteLinks } from "@/components/SiteFooter";
import { useReducedMotion } from "@/lib/motion";
import { BASE_PATH } from "@/lib/site-config";

const VIDEO_SRC = `${BASE_PATH}/idle/alice-desk-loop.mp4`;
const POSTER_SRC = `${BASE_PATH}/idle/alice-desk-poster.jpg`;

// 標題畫面：背景是 ALICe 趴桌像素循環，選單只有開始遊戲、設定
export default function TitleScreen() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <div className="title-screen">
      <div className="title-screen__bg" aria-hidden="true">
        {reduce ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={POSTER_SRC} alt="" className="title-screen__media" />
        ) : (
          <video
            className="title-screen__media"
            src={VIDEO_SRC}
            poster={POSTER_SRC}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
            width={1280}
            height={720}
          />
        )}
      </div>

      <div className="title-screen__content">
        <div className="flex flex-col gap-3">
          <h1 className="title-screen__logo">MeihAO</h1>
          <p className="title-screen__sub">愛玩遊戲的軟體工程師</p>
        </div>

        <div className="flex flex-col gap-4">
        <div className="px-window title-screen__menu">
          <PixelMenu
            label="主選單"
            autoFocus
            hintMode="footer"
            items={[
              { key: "start", label: "開始遊戲", href: "/explore", hint: "走進霧裡的燈城，找找各處的細節" },
              { key: "map", label: "地圖", href: "/map", hint: "直接去作品集、時光屋、ALICe、關於我…" },
              { key: "settings", label: "設定", onSelect: () => setSettingsOpen(true), hint: "白天／夜晚、減少動態" },
            ]}
          />
        </div>

        <p className="title-screen__hint hidden sm:block">↑↓ 選擇　Enter 確定</p>
        </div>
      </div>

      <footer className="title-screen__corner">
        <VisitorCounter />
        <SiteLinks />
      </footer>

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
