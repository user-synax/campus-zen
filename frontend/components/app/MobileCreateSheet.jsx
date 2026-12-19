"use client";

import { SquarePen, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PostComposer } from "@/components/app/PostComposer";
import { useKeyboardInset } from "@/lib/hooks/useKeyboardInset";
import { cn } from "@/lib/utils";

/**
 * Mobile-only floating compose button + bottom sheet (home feed).
 * The button floats above the tab pill at bottom-right; tapping it
 * slides a sheet up over a blurred backdrop with the PostComposer
 * inside. The composer stays mounted while the sheet is closed
 * (it only slides away, `inert`), so a draft with attachments
 * survives closing and reopening. Posting closes the sheet and
 * hands the new post to the feed via onCreated.
 */
export function MobileCreateSheet({ user, onCreated }) {
  const [open, setOpen] = useState(false);
  // Ride above the keyboard: bottom-anchored sheets get covered
  // by it when 100dvh doesn't shrink (iOS), hiding the composer.
  const kbInset = useKeyboardInset(open);
  const inputRef = useRef(null);
  const focusTimer = useRef(null);

  const close = () => setOpen(false);

  const openSheet = () => {
    setOpen(true);
    clearTimeout(focusTimer.current);
    // Focus after the slide-up lands; focusing also expands the
    // composer and raises the keyboard in one motion.
    focusTimer.current = setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 360);
  };

  // Lock page scroll behind the sheet; Escape closes it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(focusTimer.current), []);

  if (!user) return null;

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={openSheet}
        aria-label="Create post"
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed right-4 z-30 grid h-[56px] w-[56px] cursor-pointer place-items-center rounded-full bg-[var(--cz-text-primary)] text-[var(--cz-brand-contrast)] shadow-[var(--shadow-pop)] transition-transform duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)] active:scale-95"
        style={{
          bottom: "calc(70px + max(10px, env(safe-area-inset-bottom)))",
        }}
      >
        <SquarePen className="h-[24px] w-[24px]" strokeWidth={1.9} aria-hidden />
      </button>

      {/* Blurred backdrop over the feed while composing. */}
      <div
        aria-hidden
        onClick={close}
        className={cn(
          "fixed inset-0 z-40 bg-black/35 backdrop-blur-[6px] transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-smooth-out)]",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="New post"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 transition-[transform,bottom] ease-[var(--panel-ease)] duration-[var(--panel-close-dur)] will-change-transform",
          open
            ? "translate-y-0 duration-[var(--panel-open-dur)]"
            : "translate-y-full",
        )}
        style={{ bottom: kbInset }}
      >
        <div
          className="mx-auto flex max-h-[92dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[20px] border-x border-t border-[var(--cz-border)] bg-[var(--cz-bg)] shadow-[var(--shadow-pop)]"
          style={
            kbInset ? { maxHeight: `calc(92dvh - ${kbInset}px)` } : undefined
          }
        >
          <div aria-hidden className="pt-2">
            <span className="mx-auto block h-1 w-10 rounded-full bg-[var(--cz-border-strong)]" />
          </div>
          <div className="flex items-center justify-between px-2 py-1">
            <button
              type="button"
              onClick={close}
              aria-label="Close composer"
              className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-[var(--cz-text-primary)] transition-colors hover:bg-[var(--cz-surface-strong)]"
            >
              <X className="h-5 w-5" aria-hidden />
            </button>
            <span className="text-[15px] font-extrabold text-[var(--cz-text-primary)]">
              New post
            </span>
            <span aria-hidden className="w-9" />
          </div>
          <div className="cz-scrollbar min-h-0 overflow-y-auto">
            <PostComposer
              user={user}
              inputRef={inputRef}
              onCreated={(post) => {
                setOpen(false);
                onCreated?.(post);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
