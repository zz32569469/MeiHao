/** 站內換頁開始（例：燈城進門用 router.push，不是點連結）：網路慢時讓 NetStatus 浮出「載入中」 */
export const NAV_PENDING_EVENT = "site-nav-pending";

export function markNavPending() {
  window.dispatchEvent(new Event(NAV_PENDING_EVENT));
}
