/** 一排按鈕或連結：方向鍵移到上一個、下一個 */
export function moveFocusByArrow(e: React.KeyboardEvent<HTMLElement>) {
  const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (!step) return;
  const all = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a, button"));
  const i = all.indexOf(document.activeElement as HTMLElement);
  if (i < 0) return;
  e.preventDefault();
  all[(i + step + all.length) % all.length].focus();
}
