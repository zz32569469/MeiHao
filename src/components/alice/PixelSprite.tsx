"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/lib/motion";
import { BASE_PATH } from "@/lib/site-config";
import type { AliceSprite } from "@/lib/alice-sprites";

// 播 sprite sheet：照定案的播放序換格，最近鄰放大。開「減少動態」時停在第一格。
export default function PixelSprite({ sprite, scale = 2 }: { sprite: AliceSprite; scale?: number }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % sprite.order.length), 1000 / sprite.fps);
    return () => window.clearInterval(id);
  }, [reduce, sprite]);

  const frame = sprite.order[reduce ? 0 : step];
  return (
    <div
      role="img"
      aria-label={`ALICe ${sprite.name}`}
      style={{
        width: sprite.frameW * scale,
        height: sprite.frameH * scale,
        backgroundImage: `url(${BASE_PATH}${sprite.src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `auto ${sprite.frameH * scale}px`,
        backgroundPosition: `${-frame * sprite.frameW * scale}px 0`,
        imageRendering: "pixelated",
      }}
    />
  );
}
