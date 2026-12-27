"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";
import { useScreensaverOn } from "@/lib/screensaver";
import { BASE_PATH } from "@/lib/site-config";

// ALICe 頁開頭：趴桌像素循環；減少動態時只放靜態圖
export default function AliceDeskVideo() {
  const reduce = useReducedMotion();
  // 待機畫面蓋滿時先暫停（同時只播一支影片），收起後接著播
  const saver = useScreensaverOn();
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (saver) v.pause();
    else v.play().catch(() => {});
  }, [saver]);
  const poster = `${BASE_PATH}/idle/alice-desk-poster.jpg`;
  const cls = "block h-auto w-full [image-rendering:pixelated]";
  return reduce ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={poster} alt="ALICe 趴在桌上打瞌睡，旁邊是筆電和一杯咖啡" width={1280} height={720} className={cls} />
  ) : (
    <video
      ref={videoRef}
      className={cls}
      src={`${BASE_PATH}/idle/alice-desk-loop.mp4`}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      disablePictureInPicture
      disableRemotePlayback
      width={1280}
      height={720}
      aria-label="ALICe 趴在桌上打瞌睡，旁邊是筆電和一杯咖啡"
    />
  );
}
