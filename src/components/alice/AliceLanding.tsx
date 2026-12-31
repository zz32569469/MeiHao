"use client";

import MoveStage from "@/components/alice/MoveStage";
import { JUMP } from "@/lib/alice-moves";

// 找不到頁面時：ALICe 跳進這塊沒探索過的地方，落地後站著等
export default function AliceLanding() {
  return <MoveStage move={JUMP} width={140} heroX={64} maxScale={2} />;
}
