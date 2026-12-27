"use client";

import { useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/site-config";
import { isReducedMotion, useReducedMotion } from "@/lib/motion";
import { setScreensaverOn } from "@/lib/screensaver";

// 訪客 2 分鐘沒有任何操作，就把 ALICe 趴桌的像素循環影片蓋滿畫面（像螢幕保護程式）；
// 蓋上後只有按任意鍵、點一下或觸控才收起來（移動滑鼠、滾輪不算）。影片第一格與最後一格相同，loop 起來是無縫的。
const IDLE_MS = 120_000;
const FADE_MS = 700;
// 剛蓋上時瀏覽器可能因為版面改變補發 pointer 事件，這段時間內的事件不算「動了」。
const ARM_DELAY_MS = 400;
const MOVE_THRESHOLD_PX = 3;

const VIDEO_SRC = `${BASE_PATH}/idle/alice-desk-loop.mp4`;
const POSTER_SRC = `${BASE_PATH}/idle/alice-desk-poster.jpg`;

type Phase = "hidden" | "shown" | "leaving";

export default function IdleScreensaver() {
  const [phase, setPhase] = useState<Phase>("hidden");
  // 第一次待機時才放進 <video>，平常逛網站不會下載影片。
  const [mounted, setMounted] = useState(false);
  const reduceMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement>(null);
  const phaseRef = useRef<Phase>("hidden");

  useEffect(() => {

    let idleTimer: number | undefined;
    let leaveTimer: number | undefined;
    let shownAt = 0;
    let lastX = -1;
    let lastY = -1;

    const go = (next: Phase) => {
      phaseRef.current = next;
      setPhase(next);
    };

    const show = () => {
      shownAt = performance.now();
      setMounted(true);
      go("shown");
    };

    const armIdle = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(show, IDLE_MS);
    };

    const dismiss = () => {
      go("leaving");
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(
        () => go("hidden"),
        isReducedMotion() ? 0 : FADE_MS,
      );
    };

    // 還沒蓋上時，任何操作都重新計時。
    const onActivity = () => {
      if (phaseRef.current === "hidden") armIdle();
    };

    // 蓋上後只有按鍵、點擊、觸控、手把能叫醒；手機沒有鍵盤，所以點擊觸控也算。
    const onWake = (event: Event) => {
      if (phaseRef.current === "shown") {
        // 蓋著的時候按鍵只用來叫醒：不要觸發底下有焦點的按鈕或捲動，也不要傳到燈城、小遊戲自己聽的按鍵
        // （例：按 Esc 叫醒卻同時回到標題、按方向鍵叫醒卻同時開始遊戲）
        if (event.type === "keydown") {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
        if (performance.now() - shownAt < ARM_DELAY_MS) return;
        dismiss();
      }
      armIdle();
    };

    // 蓋著時滾輪不收起，也不要捲動底下的頁面。
    const onWheel = (event: WheelEvent) => {
      if (phaseRef.current !== "hidden") event.preventDefault();
      onActivity();
    };

    const onPointerMove = (event: PointerEvent) => {
      const moved =
        Math.abs(event.clientX - lastX) > MOVE_THRESHOLD_PX ||
        Math.abs(event.clientY - lastY) > MOVE_THRESHOLD_PX;
      lastX = event.clientX;
      lastY = event.clientY;
      if (moved) onActivity();
    };

    // 手把不會產生 DOM 事件：有手把時每個畫面影格看一次（短按一下只有約 0.1 秒，隔太久看會漏掉），
    // 按鍵或搖桿有變化就當成操作（蓋著時叫醒）。
    // 只比「變化」：一直按著或卡住的鍵不會讓待機永遠不出現；剛讀到的狀態只記下來、不算一次操作。
    let padSig: string | null = null;
    let padRaf = 0;
    const readPadSig = () => {
      let pads: (Gamepad | null)[] = [];
      try {
        pads = navigator.getGamepads?.() ?? [];
      } catch {
        return null;
      }
      const parts: string[] = [];
      for (const p of pads) {
        if (!p || !p.connected) continue;
        const buttons = p.buttons.map((b) => (b.pressed ? 1 : 0)).join("");
        const axes = p.axes.map((a) => (Math.abs(a) > 0.5 ? Math.sign(a) : 0)).join(",");
        parts.push(`${p.index}:${buttons}:${axes}`);
      }
      return parts.length ? parts.join("|") : null;
    };
    const pollPad = () => {
      const sig = readPadSig();
      if (sig !== null && padSig !== null && sig !== padSig) onWake(new Event("gamepad"));
      padSig = sig;
      padRaf = window.requestAnimationFrame(pollPad);
    };
    const startPadPoll = () => {
      if (!padRaf) padRaf = window.requestAnimationFrame(pollPad);
    };
    const onPadDisconnect = () => {
      if (readPadSig() === null && padRaf) {
        window.cancelAnimationFrame(padRaf);
        padRaf = 0;
        padSig = null;
      }
    };
    window.addEventListener("gamepadconnected", startPadPoll);
    window.addEventListener("gamepaddisconnected", onPadDisconnect);
    padSig = readPadSig();
    if (padSig !== null) startPadPoll();

    const wakeEvents = ["pointerdown", "keydown", "touchstart"] as const;
    for (const name of wakeEvents) {
      window.addEventListener(name, onWake, { capture: true, passive: name !== "keydown" });
    }
    window.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
    window.addEventListener("scroll", onActivity, { capture: true, passive: true });
    window.addEventListener("wheel", onWheel, { capture: true, passive: false });
    armIdle();

    return () => {
      for (const name of wakeEvents) {
        window.removeEventListener(name, onWake, { capture: true });
      }
      window.removeEventListener("pointermove", onPointerMove, { capture: true });
      window.removeEventListener("scroll", onActivity, { capture: true });
      window.removeEventListener("wheel", onWheel, { capture: true });
      window.removeEventListener("gamepadconnected", startPadPoll);
      window.removeEventListener("gamepaddisconnected", onPadDisconnect);
      window.cancelAnimationFrame(padRaf);
      window.clearTimeout(idleTimer);
      window.clearTimeout(leaveTimer);
    };
  }, []);

  // 蓋著時鎖住頁面捲動，桌機右邊的捲軸不露出來；一開始收起就解鎖，
  // 捲軸回來造成的版面寬度變化藏在淡出的畫面底下。overflow: hidden 不會改動捲動位置。
  useEffect(() => {
    if (phase !== "shown") return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = previous;
    };
  }, [phase]);

  // 每次蓋上都從第一格（原圖）開始播，收起後暫停。
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (phase === "shown") {
      video.currentTime = 0;
      video.play().catch(() => {
        // 自動播放被擋時停在海報圖（第一格），畫面一樣完整。
      });
    } else if (phase === "hidden") {
      video.pause();
    }
  }, [phase, mounted]);

  const visible = phase === "shown";

  // 蓋滿時通知底下的頁面（燈城、花瓣、頁內影片）停下來；收起或離開時恢復
  useEffect(() => {
    setScreensaverOn(visible);
    return () => setScreensaverOn(false);
  }, [visible]);

  return (
    <div
      aria-hidden="true"
      className="idle-screensaver fixed inset-0 z-[100] bg-black"
      data-phase={phase}
      style={{
        opacity: visible ? 1 : 0,
        visibility: phase === "hidden" ? "hidden" : "visible",
        pointerEvents: phase === "hidden" ? "none" : "auto",
        transition: reduceMotion ? "none" : `opacity ${FADE_MS}ms ease`,
      }}
    >
      {mounted &&
        (reduceMotion ? (
          // 減少動態：只放第一格靜止圖。
          // eslint-disable-next-line @next/next/no-img-element
          <img src={POSTER_SRC} alt="" className="idle-screensaver__media" />
        ) : (
          <video
            ref={videoRef}
            className="idle-screensaver__media"
            src={VIDEO_SRC}
            poster={POSTER_SRC}
            width={1280}
            height={720}
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            disableRemotePlayback
          />
        ))}
    </div>
  );
}
