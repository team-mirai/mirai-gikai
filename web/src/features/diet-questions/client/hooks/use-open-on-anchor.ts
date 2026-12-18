"use client";

import { useEffect, useState } from "react";

export const DIET_QUESTION_OPEN_EVENT = "diet-question:open";

/**
 * ページ内リンクで指された問題を開く。URL のハッシュが一致したときと、
 * 記事のリンクが押されたときに開く。
 */
export function useOpenOnAnchor(anchorId: string) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openIfTarget = () => {
      if (window.location.hash === `#${anchorId}`) setOpen(true);
    };
    const onOpen = (e: Event) => {
      if ((e as CustomEvent<string>).detail === anchorId) setOpen(true);
    };
    openIfTarget();
    window.addEventListener("hashchange", openIfTarget);
    window.addEventListener(DIET_QUESTION_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("hashchange", openIfTarget);
      window.removeEventListener(DIET_QUESTION_OPEN_EVENT, onOpen);
    };
  }, [anchorId]);

  return [open, setOpen] as const;
}
