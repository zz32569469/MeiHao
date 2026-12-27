"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useThemeColors } from "./useThemeColors";
import { useHighScore } from "./useHighScore";

const WIDTH = 600;
const HEIGHT = 200;
const GROUND_Y = 160;
const GRAVITY = 1800;
const JUMP_VELOCITY = -650;
const JUMP_CUT_MULTIPLIER = 0.45;
const PLAYER_SIZE = 24;
const PLAYER_X = 60;

type Obstacle = { x: number; width: number; height: number };

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

// Obstacle "groups" so difficulty reads clearly: small ones a short tap
// clears, tall ones only clear if you hold jump through most of the
// ~0.36s ascent (short-hop apex is ~24px, full-hold apex is ~117px),
// and paired ones sit side by side so there's no gap to land in between.
function createObstacleGroup(): Obstacle[] {
  const roll = Math.random();

  if (roll < 0.3) {
    // small — short-hop clearable
    return [{ x: 0, width: randomBetween(14, 20), height: randomBetween(12, 20) }];
  }
  if (roll < 0.55) {
    // tall — needs a full held jump
    return [{ x: 0, width: randomBetween(18, 24), height: randomBetween(55, 80) }];
  }
  if (roll < 0.8) {
    // paired side by side
    const firstWidth = randomBetween(14, 18);
    const gap = randomBetween(2, 8);
    return [
      { x: 0, width: firstWidth, height: randomBetween(16, 28) },
      { x: firstWidth + gap, width: randomBetween(14, 18), height: randomBetween(16, 28) },
    ];
  }
  // medium
  return [{ x: 0, width: randomBetween(16, 22), height: randomBetween(26, 40) }];
}

function initialState() {
  return {
    started: false,
    playerY: GROUND_Y - PLAYER_SIZE,
    velocity: 0,
    grounded: true,
    obstacles: [] as Obstacle[],
    speed: 260,
    distance: 0,
    score: 0,
    spawnTimer: 1,
    over: false,
  };
}

export default function DinoGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colors = useThemeColors();
  const [score, setScore] = useState(0);
  const [best, reportScore] = useHighScore("meihao-dino-best");
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const stateRef = useRef(initialState());

  const reset = useCallback(() => {
    const s = initialState();
    s.started = true;
    s.velocity = JUMP_VELOCITY;
    s.grounded = false;
    stateRef.current = s;
    setScore(0);
    setGameOver(false);
    setStarted(true);
  }, []);

  const startJump = useCallback(() => {
    const s = stateRef.current;
    if (s.over) {
      reset();
      return;
    }
    if (!s.started) {
      s.started = true;
      setStarted(true);
    }
    if (s.grounded) {
      s.velocity = JUMP_VELOCITY;
      s.grounded = false;
    }
  }, [reset]);

  const endJump = useCallback(() => {
    const s = stateRef.current;
    if (!s.over && s.velocity < 0) {
      s.velocity *= JUMP_CUT_MULTIPLIER;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const context = ctx;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    canvas.style.width = WIDTH + "px";
    canvas.style.height = HEIGHT + "px";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    function handleKeyDown(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        startJump();
      }
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        endJump();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    let raf = 0;
    let last = performance.now();

    function tick(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const s = stateRef.current;
      const c = colors.current;

      if (!s.over && s.started) {
        s.velocity += GRAVITY * dt;
        s.playerY += s.velocity * dt;
        if (s.playerY >= GROUND_Y - PLAYER_SIZE) {
          s.playerY = GROUND_Y - PLAYER_SIZE;
          s.velocity = 0;
          s.grounded = true;
        }

        s.distance += s.speed * dt;
        s.speed = 260 + Math.min(220, s.distance * 0.02);

        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          s.spawnTimer = 1.1 + Math.random() * 1.3;
          createObstacleGroup().forEach((o) => {
            s.obstacles.push({ ...o, x: WIDTH + 10 + o.x });
          });
        }

        s.obstacles.forEach((o) => (o.x -= s.speed * dt));
        s.obstacles = s.obstacles.filter((o) => o.x + o.width > 0);

        // 先更新這一幀的分數再判斷撞到：撞到時存進最高分的，和畫面上顯示的是同一個數
        const newScore = Math.floor(s.distance / 10);
        if (newScore !== s.score) {
          s.score = newScore;
          setScore(newScore);
        }

        for (const o of s.obstacles) {
          const hit =
            PLAYER_X < o.x + o.width &&
            PLAYER_X + PLAYER_SIZE > o.x &&
            s.playerY < GROUND_Y &&
            s.playerY + PLAYER_SIZE > GROUND_Y - o.height;
          if (hit) {
            s.over = true;
            setGameOver(true);
            reportScore(s.score);
            break;
          }
        }
      }

      context.clearRect(0, 0, WIDTH, HEIGHT);
      context.fillStyle = c.line;
      context.fillRect(0, GROUND_Y, WIDTH, 2);

      context.fillStyle = c.ink;
      context.fillRect(PLAYER_X, s.playerY, PLAYER_SIZE, PLAYER_SIZE);

      context.fillStyle = c.accent;
      s.obstacles.forEach((o) => {
        context.fillRect(o.x, GROUND_Y - o.height, o.width, o.height);
      });

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      cancelAnimationFrame(raf);
    };
  }, [colors, startJump, endJump, reportScore]);

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="sr-only" role="status">
        {gameOver ? `GAME OVER，分數 ${score}，最高 ${best}` : started ? "遊戲開始" : ""}
      </p>
      <div className="game-score flex w-full justify-between font-mono text-xs tracking-wide text-muted" style={{ maxWidth: WIDTH }}>
        <span>SCORE {score}</span>
        <span>BEST {best}</span>
      </div>
      <div
        className="game-frame relative touch-none"
        onPointerDown={() => startJump()}
        onPointerUp={() => endJump()}
        onPointerLeave={() => endJump()}
        onPointerCancel={() => endJump()}
      >
        <canvas ref={canvasRef} className="game-canvas max-w-full border-2 border-line" />
        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/80 font-mono text-sm">
            <p className="font-bold text-status">GAME OVER</p>
            <p className="px-2 text-center text-muted">
              <span className="game-on-keys">點擊畫面或按空白鍵重新開始</span>
              <span className="game-on-touch">點畫面重新開始</span>
            </p>
          </div>
        )}
        {!gameOver && !started && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/80 font-mono text-sm">
            <p className="px-2 text-center font-bold text-ink">
              <span className="game-on-keys">按空白鍵 / ↑ / 點擊畫面開始</span>
              <span className="game-on-touch">點畫面開始・按久跳高</span>
            </p>
          </div>
        )}
      </div>
      <p className="text-center text-muted">
        <span className="game-on-keys">空白鍵 / ↑ / 點擊畫面：跳躍</span>
        <span className="game-on-touch">點畫面跳，按久跳高</span>
      </p>
    </div>
  );
}
