import { useLayoutEffect, useRef } from "react";

// 點面板外面（暗幕）關閉：
// - 要在暗幕上按下、也在暗幕上放開才算（從面板裡拖選文字拖到外面放開，不會把面板關掉）
// - 剛打開的 500ms 內不算（點兩下打開時，第二下落在剛蓋上來的暗幕上）
export function useBackdropClose(open: boolean, onClose: () => void) {
  const openedAt = useRef(0);
  const downOnBackdrop = useRef(false);
  const upOnBackdrop = useRef(false);
  useLayoutEffect(() => {
    if (open) openedAt.current = performance.now();
  }, [open]);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      downOnBackdrop.current = e.target === e.currentTarget;
    },
    // 按下和放開在不同元素上時，click 會落在兩者共同的上層（就是暗幕本身），所以放開的位置也要記
    onPointerUp: (e: React.PointerEvent) => {
      upOnBackdrop.current = e.target === e.currentTarget;
    },
    onClick: (e: React.MouseEvent) => {
      const ok = e.target === e.currentTarget && downOnBackdrop.current && upOnBackdrop.current && performance.now() - openedAt.current > 500;
      downOnBackdrop.current = false;
      upOnBackdrop.current = false;
      if (ok) onClose();
    },
  };
}
