"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { PostComposer } from "@/components/app/PostComposer";
import { useAnimatedMount } from "@/components/app/useAnimatedMount";
import { useKeyboardInset } from "@/lib/hooks/useKeyboardInset";

/**
 * Quote-post composer: a modal (bottom sheet on phones, centered
 * dialog on desktop) wrapping PostComposer with the quoted
 * original embedded in it. Posting closes the modal and hands
 * the new post back via onCreated. The panel lifts above the
 * on-screen keyboard on mobile (visualViewport inset).
 */
export function QuotePostModal({ post, open, user, onClose, onCreated }) {
  const { show, mountClass } = useAnimatedMount(open);
  const inputRef = useRef(null);
  const kbInset = useKeyboardInset(show);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 120);
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, onClose]);

  if (!show || !post || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      style={{ paddingBottom: kbInset }}
    >
      <button
        type="button"
        aria-label="Close quote composer"
        tabIndex={-1}
        onClick={onClose}
        className={`t-backdrop ${mountClass} absolute inset-0 m-0 cursor-default border-0 bg-black/45 p-0 backdrop-blur-md`}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quote post"
        className={`t-modal relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[24px] border border-[var(--cz-border)] bg-[var(--cz-bg)] shadow-[var(--shadow-pop)] sm:max-w-[600px] sm:rounded-[24px] ${mountClass}`}
      >
        <div className="flex h-[56px] shrink-0 items-center border-b border-[var(--cz-border)] px-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
          <span className="flex-1 text-center text-[16px] font-extrabold text-[var(--cz-text-primary)]">
            Quote post
          </span>
          <span aria-hidden className="w-9 shrink-0" />
        </div>
        <div className="cz-scrollbar min-h-0 overflow-y-auto">
          <PostComposer
            user={user}
            inputRef={inputRef}
            quotedPost={post}
            onCreated={(newPost) => {
              onClose?.();
              onCreated?.(newPost);
            }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
