// runtime.js 的型別
export type ExploreLabel = { id: string; x: number; y: number; far?: boolean };
export type ExploreTarget = { kind: "door" | "spot"; id: string; x: number; y: number; /** 在遠景層、走不到 */ far?: boolean };

/** 重建前記下的狀態：位置、鏡頭，和走到一半的目標 */
export type ExploreSnap = { x: number; cam: number; dir?: number; target?: number | null; run?: boolean; pending?: string | null; pendingAt?: number };

/** 站著做的動作 */
export type ExploreAct = "yawn" | "cheer" | "slash" | "cast";

export type ExploreEngine = {
  /** scene.json 的 name（沒有就是 undefined） */
  name?: string;
  /** 場景有分段（scene.json 的 areas）時為 true */
  areas: boolean;
  width: number;
  /** 場景圖撐得起的最大寬（再寬也一樣） */
  maxWidth: number;
  height: number;
  offsetY: number;
  labels: ExploreLabel[];
  spots: string[];
  /** 調查點的位置（標還沒發現的細節用） */
  marks: ExploreLabel[];
  setNight(v: boolean): void;
  setReduced(v: boolean): void;
  snapshot(): ExploreSnap;
  heroAt(): { x: number; top: number };
  spotX(id: string): number;
  hasDoor(id: string): boolean;
  setPaused(v: boolean): void;
  sleep(v: boolean): void;
  /** 站著做一個動作；正在走、減少動態、圖還沒載到就不做（回傳 false） */
  act(name: ExploreAct): boolean;
  interact(): void;
  interactWith(kind: "spot" | "door", id: string): void;
  tapMark(clientX: number, clientY: number): boolean;
  destroy(): void;
};

export const VIEW_H: number;
export const MIN_W: number;
export const MAX_W: number;
export const MAX_H: number;
export const MIN_H: number;

export function startExplore(o: {
  canvas: HTMLCanvasElement;
  keySource: HTMLElement;
  base: string;
  viewW: number;
  /** 畫面高（MIN_H～MAX_H）：比 360 高時上下延伸，比 360 矮時上下各裁一點 */
  viewH?: number;
  night: boolean;
  reduced: boolean;
  startSlug?: string;
  /** 重建時接著站的位置和鏡頭 */
  startX?: number;
  startCam?: number;
  /** 重建時接著走的目標、跑不跑、面向 */
  startTarget?: number | null;
  startRun?: boolean;
  startDir?: number;
  /** 重建時正走去調查的那件（走到站位後打開） */
  startPending?: string | null;
  startPendingAt?: number;
  onFocus: (t: ExploreTarget | null) => void;
  /** walkedSince：走去調查、走到了才打開時，開始走的時間（performance.now）；當下就打開的沒有 */
  onInteract: (t: { kind: "door" | "spot"; id: string }, walkedSince?: number) => void;
  onPad?: (button: "a" | "b" | "select") => void;
  /** 手把有新的一下（走、按鈕）：提示改用手把的說法 */
  onPadUse?: () => void;
  /** 回傳 true 時手把不操作燈城（設定這類別的視窗開著） */
  padBlocked?: () => boolean;
  onStep?: (kind: "walk" | "run") => void;
  onCamera?: (camX: number) => void;
  /** 走進 scene.json areas 的某一段時（離開所有段時是 null） */
  onArea?: (area: { id: string; name: string } | null) => void;
  /** 開始做一個動作、做完或中斷時（null） */
  onAct?: (name: ExploreAct | null) => void;
  /** 走到（離開）右邊盡頭時 */
  onEnd?: (atEnd: boolean) => void;
  /** public/explore/ 底下的場景資料夾 */
  scene?: string;
}): Promise<ExploreEngine>;
