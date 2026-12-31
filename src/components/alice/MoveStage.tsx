"use client";

import { useEffect, useRef, useState } from "react";
import { BREATHE, STAGE_H, STAGE_W, type AliceMove } from "@/lib/alice-moves";
import { useReducedMotion } from "@/lib/motion";
import { useScreensaverOn } from "@/lib/screensaver";
import { BASE_PATH } from "@/lib/site-config";

const cache = new Map<string, Promise<HTMLImageElement>>();
function load(file: string) {
  let p = cache.get(file);
  if (!p) {
    p = (async () => {
      const img = new Image();
      img.src = `${BASE_PATH}/alice/sprites/${file}`;
      await img.decode();
      return img;
    })();
    // 失敗的不留著，下次再按會重抓
    p.catch(() => cache.delete(file));
    cache.set(file, p);
  }
  return p;
}
const loadMove = (m: AliceMove) => Promise.all([load(m.file), ...(m.fx ?? []).map((f) => load(f.file))]);

/** 她站的那一列（舞台座標） */
const FLOOR = 166;

function drawMove(g: CanvasRenderingContext2D, m: AliceMove, imgs: HTMLImageElement[], beat: number, x: number) {
  g.clearRect(0, 0, g.canvas.width, g.canvas.height);
  const frame = m.order[beat];
  const cols = m.cols ?? Infinity;
  const sx = m.cols ? (frame % cols) * m.w : frame * m.w;
  const sy = m.cols ? Math.floor(frame / cols) * m.h : 0;
  const left = m.scene ? 0 : x - m.ax;
  const top = m.scene ? 0 : FLOOR - m.foot;
  const fx = (behind: boolean) =>
    m.fx?.forEach((f, i) => {
      const k = f.at[beat];
      if (k == null || !!f.behind !== behind) return;
      g.drawImage(imgs[i + 1], k * f.w, 0, f.w, f.h, left + f.dx, top + f.dy, f.w, f.h);
    });
  if (!m.scene) {
    // 腳下的影子
    g.fillStyle = "rgb(0 0 0 / 0.28)";
    g.fillRect(x - 20, FLOOR, 41, 2);
    g.fillRect(x - 13, FLOOR + 2, 27, 1);
  }
  fx(true);
  g.drawImage(imgs[0], sx, sy, m.w, m.h, left, top, m.w, m.h);
  fx(false);
}

/**
 * 播 ALICe 的一個動作：放一次，回到呼吸（連背景都有的那兩個停在最後一格）。
 * play 每變一次就重放。照螢幕實際像素取整數倍放大；開「減少動態」時只畫那個動作最看得懂的一格。
 */
export default function MoveStage({
  move,
  play = 0,
  width = STAGE_W,
  heroX = 74,
  maxScale = 3,
  onState,
}: {
  move: AliceMove;
  play?: number;
  /** 舞台寬（像素）；比 STAGE_W 窄時高度不變 */
  width?: number;
  heroX?: number;
  maxScale?: number;
  onState?: (s: "loading" | "playing" | "done" | "error") => void;
}) {
  const reduce = useReducedMotion();
  const saver = useScreensaverOn();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(1);
  const report = useRef(onState);
  useEffect(() => {
    report.current = onState;
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      // 手機橫放時整個舞台也要看得完，所以高度最多佔畫面的七成
      const room = Math.min(el.clientWidth / width, (window.innerHeight * 0.72) / STAGE_H);
      setScale(Math.min(maxScale, Math.max(1, Math.floor(room * dpr)) / dpr));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width, maxScale]);

  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || saver) return;
    g.imageSmoothingEnabled = false;
    let raf = 0;
    let dead = false;
    report.current?.("loading");
    Promise.all([loadMove(move), loadMove(BREATHE)])
      .then(([imgs, rest]) => {
        if (dead) return;
        if (reduce) {
          drawMove(g, move, imgs, move.still, heroX);
          report.current?.("done");
          return;
        }
        report.current?.("playing");
        const loop = move.key === BREATHE.key;
        const t0 = performance.now();
        let last = "";
        let done = false;
        const tick = (now: number) => {
          let beat = Math.max(0, Math.floor(((now - t0) / 1000) * move.fps));
          let cur = move;
          let pics = imgs;
          if (beat >= move.order.length) {
            if (!done && !loop) {
              done = true;
              report.current?.("done");
            }
            if (move.scene) beat = move.order.length - 1;
            else {
              cur = BREATHE;
              pics = rest;
              beat = Math.floor(((now - t0) / 1000 - move.order.length / move.fps) * BREATHE.fps) % BREATHE.order.length;
            }
          }
          const id = `${cur.key}${beat}`;
          if (id !== last) {
            last = id;
            drawMove(g, cur, pics, beat, heroX);
          }
          if (!(done && move.scene)) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      })
      .catch(() => {
        if (!dead) report.current?.("error");
      });
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [move, play, reduce, saver, heroX]);

  return (
    <div ref={box} className="px-moves__stage">
      <canvas
        ref={canvas}
        width={width}
        height={STAGE_H}
        role="img"
        aria-label={`ALICe 的像素動作：${move.name}`}
        style={{ width: width * scale, height: STAGE_H * scale }}
      />
    </div>
  );
}
