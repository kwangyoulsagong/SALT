import { useEffect, useRef } from "react";

const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** `/` 찾기 칸으로 · `p` 문제만 ↔ 전체 — 글자를 치는 동안 · 다른 키와 함께면 단축키로 읽지 않는다 */
export const useFilterShortcuts = (onFocusSearch: () => void, onToggleProblems: () => void) => {
  const handlers = useRef({ onFocusSearch, onToggleProblems });
  handlers.current = { onFocusSearch, onToggleProblems };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      if (event.key === "/") {
        event.preventDefault();
        handlers.current.onFocusSearch();
      } else if (event.key === "p" || event.key === "P") {
        handlers.current.onToggleProblems();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
};
