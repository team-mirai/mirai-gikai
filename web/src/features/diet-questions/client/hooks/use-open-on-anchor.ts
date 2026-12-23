"use client";

import { useEffect, useState } from "react";

export const DIET_QUESTION_OPEN_EVENT = "diet-question:open";

/**
 * ページ内リンクで指された論点を開く。URL のハッシュが一致したときと、
 * 記事のリンクが押されたときに開く。id を複数渡したときは、どれか1つが
 * 指されると開き、指された id を3つ目の値で返す。
 */
export function useOpenOnAnchor(anchorIds: string | readonly string[]) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<{ id: string } | null>(null);
  // 呼び出し側が毎回新しい配列を渡しても購読し直さないよう、文字列にして比べる。id に空白は入らない
  const key = typeof anchorIds === "string" ? anchorIds : anchorIds.join(" ");

  useEffect(() => {
    const ids = new Set(key.split(" "));
    const openOn = (id: string) => {
      if (!ids.has(id)) return;
      setOpen(true);
      setTarget({ id });
    };
    const openIfTarget = () => openOn(window.location.hash.slice(1));
    const onOpen = (e: Event) => openOn((e as CustomEvent<string>).detail);
    openIfTarget();
    window.addEventListener("hashchange", openIfTarget);
    window.addEventListener(DIET_QUESTION_OPEN_EVENT, onOpen);
    return () => {
      window.removeEventListener("hashchange", openIfTarget);
      window.removeEventListener(DIET_QUESTION_OPEN_EVENT, onOpen);
    };
  }, [key]);

  return [open, setOpen, target] as const;
}
