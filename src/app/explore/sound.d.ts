// sound.js 的型別
export type ExploreSound = {
  readonly on: boolean;
  setOn(v: boolean): boolean;
  setNight(v: boolean): void;
  step(kind: "walk" | "run"): void;
  notice(): void;
  inspect(): void;
  page(): void;
  door(): void;
  area(): void;
  destroy(): void;
};
export function createSound(): ExploreSound;
