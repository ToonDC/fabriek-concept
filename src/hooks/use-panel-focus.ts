import { useRef } from "react";

// Some panels are opened by the store and have no Radix Trigger to return to.
export function usePanelFocus(onOpen?: (e: Event) => void, onClose?: (e: Event) => void) {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus(e: Event) {
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      onOpen?.(e);
    },
    onCloseAutoFocus(e: Event) {
      onClose?.(e);
      const target = opener.current;
      if (
        e.defaultPrevented ||
        !target ||
        target === document.body ||
        !target.isConnected ||
        target.closest("[aria-hidden=true]") ||
        target.matches(":disabled")
      )
        return;
      e.preventDefault();
      target.focus({ preventScroll: true });
    },
  };
}
