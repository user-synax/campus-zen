"use client";

import {
  BarChart2,
  Film,
  Image as ImageIcon,
  Loader2,
  Smile,
  Tags,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CzImage } from "@/components/app/CzImage";
import { InterestTagPickerModal } from "@/components/app/InterestTagPickerModal";
import {
  MentionSuggest,
  useMentionAutocomplete,
} from "@/components/app/MentionAutocomplete";
import { useAutogrowTextarea } from "@/components/app/useAutogrowTextarea";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { withAvatarRing } from "@/lib/avatar";
import { MAX_INTEREST_TAGS } from "@/lib/interestTags";
import {
  ACCEPT_POST_MEDIA,
  formatDuration,
  generateVideoPoster,
  getVideoMetadata,
  kindOfFile,
  MEDIA_LIMITS,
  validatePostFile,
} from "@/lib/media";
import { cn } from "@/lib/utils";

const MAX = 500;

let itemSeq = 0;

export function PostComposer({ user, onCreated }) {
  // Desktop layout: one quiet line at rest, grown in place on click. The box
  // stays open while it has a draft, and folds back when the user clicks
  // outside an empty one.
  const [expanded, setExpanded] = useState(false);
  const wrapRef = useRef(null);
  const [text, setText] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);
  const textRef = useRef(null);
  // Up to 3 interest tags route the post into the Interest Hub. Optional —
  // untagged posts never surface there. The picker lives in a modal opened
  // from the action bar (like Image / Poll).
  const [tags, setTags] = useState([]);
  const [tagHint, setTagHint] = useState("");
  const [topicPickerOpen, setTopicPickerOpen] = useState(false);
  const tagHintTimer = useRef(null);

  // Draft persistence — text-only, per user, survives tab switch / close.
  // Media can't go in localStorage, so only text is stored. Topics ride a
  // sibling key so older drafts (plain strings) still hydrate untouched.
  const draftKey = `cz:post-draft:${user?._id || user?.username || "guest"}`;
  const tagsDraftKey = `${draftKey}:tags`;
  const hydratedKeyRef = useRef(null);

  // Restore once per key. Never blank a non-empty box when switching keys
  // (e.g. guest typing before /me loads) — only fill when a saved draft exists.
  useEffect(() => {
    if (hydratedKeyRef.current === draftKey) return;
    hydratedKeyRef.current = draftKey;
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (saved) setText(saved);
      const savedTags = window.localStorage.getItem(tagsDraftKey);
      if (savedTags) {
        const arr = JSON.parse(savedTags);
        if (Array.isArray(arr))
          setTags(
            arr
              .filter((t) => typeof t === "string")
              .slice(0, MAX_INTEREST_TAGS),
          );
      }
    } catch {}
  }, [draftKey, tagsDraftKey]);

  // Save debounced so every keystroke doesn't hit storage.
  useEffect(() => {
    if (hydratedKeyRef.current !== draftKey) return;
    const t = setTimeout(() => {
      try {
        if (text) window.localStorage.setItem(draftKey, text);
        else window.localStorage.removeItem(draftKey);
        if (tags.length)
          window.localStorage.setItem(tagsDraftKey, JSON.stringify(tags));
        else window.localStorage.removeItem(tagsDraftKey);
      } catch {}
    }, 250);
    return () => clearTimeout(t);
  }, [text, tags, draftKey, tagsDraftKey]);

  useEffect(
    () => () => {
      clearTimeout(tagHintTimer.current);
    },
    [],
  );

  // Revoke blob URLs on unmount so multi-preview sessions don't leak.
  useEffect(
    () => () => {
      setItems((prev) => {
        prev.forEach((it) => {
          if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
        });
        return prev;
      });
    },
    [],
  );

  const mention = useMentionAutocomplete({
    value: text,
    setValue: setText,
    inputRef: textRef,
  });
  // 18+ flag — author marks media as sensitive at upload time.
  const [isSensitive, setIsSensitive] = useState(false);
  // Grow with paste/typing up to 200px, then inner scrollbar so long drafts
  // stay reviewable without pushing the feed away.
  useAutogrowTextarea(textRef, text, 200);

  const len = text.length;
  const remaining = MAX - len;
  const over = len > MAX;
  // poll draft (not persisted — text-only drafts per prior choice)
  const [pollOpen, setPollOpen] = useState(false);
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollDays, setPollDays] = useState(1);
  const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
  const pollValid =
    pollOpen &&
    cleanOptions.length >= 2 &&
    cleanOptions.every((o) => o.length <= 80);
  const hasContent = (len > 0 && len <= MAX) || items.length > 0 || pollValid;
  const canPost = hasContent && !loading;

  const resetPoll = () => {
    setPollOpen(false);
    setPollOptions(["", ""]);
    setPollDays(1);
  };

  // Instant optimistic toggle — pure local state, no async in the tap path.
  // Tapping a 4th topic flashes a hint instead of jarring with a disabled UI.
  const toggleTag = (id) => {
    if (tags.includes(id)) {
      setTags(tags.filter((t) => t !== id));
      setTagHint("");
      return;
    }
    if (tags.length >= MAX_INTEREST_TAGS) {
      setTagHint("Up to 3 topics in one post");
      clearTimeout(tagHintTimer.current);
      tagHintTimer.current = setTimeout(() => setTagHint(""), 2500);
      return;
    }
    setTags([...tags, id]);
    setTagHint("");
  };

  const removeItem = (id) => {
    setItems((prev) => {
      const it = prev.find((x) => x.id === id);
      if (it?.previewUrl) URL.revokeObjectURL(it.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const clearItems = () => {
    setItems((prev) => {
      prev.forEach((it) => {
        if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
      });
      return [];
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFilesSelect = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (!picked.length) return;
    if (pollOpen) {
      setError("Remove the poll to add photos, GIFs or video");
      return;
    }

    const kinds = items.map((it) => it.kind);
    const slotsLeft = MEDIA_LIMITS.MAX_FILES - items.length;
    if (picked.length > slotsLeft) {
      setError(`Up to ${MEDIA_LIMITS.MAX_FILES} attachments per post`);
      return;
    }

    for (const file of picked) {
      const err = validatePostFile(file, [
        ...kinds,
        ...picked.slice(0, picked.indexOf(file)).map(kindOfFile),
      ]);
      if (err) {
        setError(err);
        return;
      }
    }
    // Video exclusivity is validated per-file above, but re-check the batch:
    // one video must ride alone.
    const batchKinds = picked.map(kindOfFile);
    if (
      batchKinds.includes("video") &&
      (items.length > 0 || picked.length > 1)
    ) {
      setError("Video can't be combined with other media");
      return;
    }

    setError("");
    for (const file of picked) {
      const kind = kindOfFile(file);
      if (kind === "video") {
        // Check duration before accepting — 60s cap keeps uploads + feed fast.
        const id = `v-${Date.now()}-${itemSeq++}`;
        setItems((prev) => [
          ...prev,
          {
            id,
            file,
            previewUrl: URL.createObjectURL(file),
            kind,
            probing: true,
          },
        ]);
        try {
          const meta = await getVideoMetadata(file);
          if (meta.duration > MEDIA_LIMITS.VIDEO_MAX_DURATION_S + 2) {
            setItems((prev) => {
              const it = prev.find((x) => x.id === id);
              if (it?.previewUrl) URL.revokeObjectURL(it.previewUrl);
              return prev.filter((x) => x.id !== id);
            });
            setError("Video must be 60 seconds or less");
            return;
          }
          // Pre-generate the poster now so submit is instant and the feed
          // gets an image-weight placeholder (no backend transcoding).
          let posterBlob = null;
          try {
            const gen = await generateVideoPoster(file);
            posterBlob = gen.blob || null;
            setItems((prev) =>
              prev.map((x) =>
                x.id === id
                  ? {
                      ...x,
                      probing: false,
                      width: gen.width,
                      height: gen.height,
                      duration: gen.duration || meta.duration,
                      posterBlob,
                    }
                  : x,
              ),
            );
          } catch {
            setItems((prev) =>
              prev.map((x) =>
                x.id === id
                  ? {
                      ...x,
                      probing: false,
                      width: meta.width,
                      height: meta.height,
                      duration: meta.duration,
                    }
                  : x,
              ),
            );
          }
          kinds.push("video");
        } catch {
          setItems((prev) => prev.filter((x) => x.id !== id));
          setError("Couldn't read that video");
          return;
        }
      } else {
        const id = `i-${Date.now()}-${itemSeq++}`;
        setItems((prev) => [
          ...prev,
          { id, file, previewUrl: URL.createObjectURL(file), kind },
        ]);
        kinds.push(kind);
      }
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!canPost) return;
    if (pollOpen && !pollValid) {
      setError("Add at least 2 poll options (max 80 chars each)");
      return;
    }
    if (items.some((it) => it.probing)) {
      setError("Still reading your video — try again in a second");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const poll = pollValid
        ? { options: cleanOptions, durationDays: pollDays }
        : undefined;
      const files = items.map((it) => it.file);
      const posters = items.map((it) => it.posterBlob || null);
      const meta = items.map((it) => ({
        width: it.width || undefined,
        height: it.height || undefined,
        duration: it.duration || undefined,
      }));
      const hasMeta = meta.some((m) => m.width || m.height || m.duration);
      const res = await api.createPost(
        text.trim() || undefined,
        files.length ? files : undefined,
        poll,
        files.length
          ? {
              posters,
              meta: hasMeta ? meta : undefined,
              isSensitive,
              interestTags: tags,
            }
          : { isSensitive, interestTags: tags },
      );
      setText("");
      clearItems();
      resetPoll();
      setExpanded(false);
      setIsSensitive(false);
      setTags([]);
      setTagHint("");
      setTopicPickerOpen(false);
      try {
        window.localStorage.removeItem(draftKey);
        window.localStorage.removeItem(tagsDraftKey);
      } catch {}
      window.dispatchEvent(new Event("cz:hashtag-trending"));
      onCreated?.(res.data?.post);
      // Keep focus in the box so rapid post → post stays keyboard-first.
      requestAnimationFrame(() => textRef.current?.focus());
    } catch (err) {
      const data = err.data || {};
      setError(data.message || err.message || "Failed to post");
    } finally {
      setLoading(false);
    }
  };

  const initials = (user?.fullName || user?.username || "U")
    .trim()
    .slice(0, 1)
    .toUpperCase();

  const avatarNode = (
    <span
      className={withAvatarRing(
        user,
        "grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--cz-border-strong)] text-[13px] font-bold text-[var(--cz-text-primary)]",
      )}
    >
      {user?.avatarUrl ? (
        <CzImage
          src={user.avatarUrl}
          alt={user?.username}
          className="h-full w-full rounded-full"
          imgClassName="h-full w-full"
        />
      ) : (
        initials
      )}
    </span>
  );

  const open = expanded || hasContent || pollOpen;

  const openComposer = () => {
    setExpanded(true);
    requestAnimationFrame(() => textRef.current?.focus());
  };

  const closeComposer = useCallback(() => {
    if (hasContent || pollOpen) return;
    setExpanded(false);
  }, [hasContent, pollOpen]);

  // Click outside or press Escape to fold an empty composer back to one line.
  useEffect(() => {
    if (!expanded) return;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        closeComposer();
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") closeComposer();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded, closeComposer]);

  return (
    <form onSubmit={onSubmit} className="cz-row px-4 py-3" ref={wrapRef}>
      <div className="flex gap-3">
        {avatarNode}

        <div className="min-w-0 flex-1">
          {/* Collapsed line: folds away as the composer grows in place. */}
          <div
            className={cn("t-collapse", open ? "is-closed" : "is-open")}
            aria-hidden={open}
          >
            <div>
              <button
                type="button"
                onClick={openComposer}
                tabIndex={open ? -1 : 0}
                className={cn(
                  "flex h-[46px] w-full items-center rounded-full bg-[var(--cz-surface-strong)] px-4 text-left text-[15px] text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-border)]",
                  open && "pointer-events-none opacity-0",
                )}
              >
                What&apos;s happening on campus?
              </button>
            </div>
          </div>

          {/* Full composer: 0fr → 1fr in CSS, so the height is real. */}
          <div
            className={cn("t-collapse", open ? "is-open" : "is-closed")}
            aria-hidden={!open}
            inert={!open}
          >
            <div>
          <div className="relative">
            {/* DESIGN.md — the composer is bare text on the surface, not a box. */}
            <textarea
              ref={textRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onSelect={mention.recheck}
              onKeyDown={(e) => {
                if (mention.handleKeyDown(e)) return;
                // Cmd/Ctrl+Enter posts from anywhere in the box.
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  onSubmit(e);
                }
              }}
              onBlur={() => setTimeout(() => mention.close(), 150)}
              placeholder="What's happening?"
              aria-label="Post text"
              rows={2}
              maxLength={520}
              className="max-h-[200px] min-h-[56px] w-full resize-none overflow-y-auto bg-transparent pb-2 text-[20px] leading-[24px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)]"
            />
            <MentionSuggest
              open={mention.open}
              users={mention.users}
              active={mention.active}
              onSelect={mention.insert}
              onHover={mention.setActive}
            />
          </div>

          {/* Topics are chosen in the action bar's picker modal — nothing
              inline, the composer stays visually bare like before. */}

          {items.length ? (
            <div
              className={cn(
                "mt-2 grid gap-1 overflow-hidden rounded-[16px] border border-[var(--cz-border)]",
                items.length > 1 && "grid-cols-2",
              )}
            >
              {items.map((it) => (
                <div
                  key={it.id}
                  className="relative overflow-hidden bg-black/5"
                >
                  {it.kind === "video" ? (
                    // eslint-disable-next-line jsx-a11y/media-has-caption
                    <video
                      src={it.previewUrl}
                      preload="metadata"
                      playsInline
                      muted
                      className="max-h-[300px] w-full object-cover"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={it.previewUrl}
                      alt={`${it.kind} attachment preview`}
                      className="max-h-[300px] w-full object-cover"
                    />
                  )}
                  {it.kind === "gif" ? (
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white">
                      GIF
                    </span>
                  ) : null}
                  {it.kind === "video" && it.duration ? (
                    <span className="absolute right-2 bottom-2 rounded-full bg-black/70 px-2 py-0.5 text-[12px] font-bold text-white tabular-nums">
                      {formatDuration(it.duration)}
                    </span>
                  ) : null}
                  {it.probing ? (
                    <span className="absolute inset-0 grid place-items-center bg-black/30">
                      <Loader2
                        className="h-5 w-5 animate-spin text-white"
                        aria-hidden
                      />
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => removeItem(it.id)}
                    className="absolute top-2 left-2 grid h-8 w-8 place-items-center rounded-full bg-black/65 text-white transition-colors hover:bg-black/85"
                    aria-label="Remove attachment"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {pollOpen ? (
            <div className="mt-2 overflow-hidden rounded-[16px] border border-[var(--cz-border)]">
              <div className="flex items-center justify-between border-b border-[var(--cz-border)] px-3 py-2">
                <span className="text-[14px] font-bold text-[var(--cz-text-primary)]">
                  Poll
                </span>
                <button
                  type="button"
                  onClick={resetPoll}
                  aria-label="Remove poll"
                  className="grid h-[28px] w-[28px] place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="flex flex-col gap-2 p-3">
                {pollOptions.map((opt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="cz-input flex h-[40px] flex-1 items-center rounded-[8px] px-3">
                      <input
                        value={opt}
                        onChange={(e) =>
                          setPollOptions((prev) =>
                            prev.map((p, j) => (j === i ? e.target.value : p)),
                          )
                        }
                        placeholder={`Option ${i + 1}`}
                        maxLength={80}
                        aria-label={`Poll option ${i + 1}`}
                        className="h-full flex-1 bg-transparent text-[15px] text-[var(--cz-text-primary)] outline-none placeholder:text-[var(--cz-text-secondary)]"
                      />
                    </div>
                    {pollOptions.length > 2 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPollOptions((prev) =>
                            prev.filter((_, j) => j !== i),
                          )
                        }
                        aria-label={`Remove option ${i + 1}`}
                        className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]"
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                ))}
                {pollOptions.length < 4 ? (
                  <button
                    type="button"
                    onClick={() => setPollOptions((prev) => [...prev, ""])}
                    className="self-start text-[14px] font-bold text-[var(--cz-accent)] hover:underline"
                  >
                    + Add option
                  </button>
                ) : null}
                <label className="flex items-center gap-2 text-[14px] text-[var(--cz-text-secondary)]">
                  Runs for
                  <select
                    value={pollDays}
                    onChange={(e) => setPollDays(Number(e.target.value))}
                    aria-label="Poll duration"
                    className="cz-input h-[36px] rounded-[8px] bg-transparent px-2 text-[14px] text-[var(--cz-text-primary)] outline-none"
                  >
                    <option value={1}>1 day</option>
                    <option value={3}>3 days</option>
                    <option value={7}>7 days</option>
                  </select>
                </label>
              </div>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="mt-2 text-[13px] text-[var(--cz-error)]">
              {error}
            </p>
          ) : null}
          {isSensitive ? (
            <p className="mt-2 text-[13px] font-bold text-[var(--cz-error)]">
              Marked 18+ — media will be blurred unless viewers enable Show 18+.
            </p>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={pollOpen || items.length >= MEDIA_LIMITS.MAX_FILES}
                aria-label="Add photos, GIF or video"
                title="Photos, GIFs, video (25MB / 60s). Tip: Cmd+Enter to post"
                className="grid hover:cursor-pointer h-[40px] w-[40px] shrink-0 place-items-center rounded-full text-[var(--cz-accent)] transition-colors hover:bg-[var(--cz-accent-soft)] disabled:opacity-40 disabled:hover:bg-transparent sm:h-[44px] sm:w-[44px]"
              >
                {items.some((it) => it.kind === "video") ? (
                  <Film
                    className="h-[18px] w-[18px] sm:h-[20px] sm:w-[20px]"
                    strokeWidth={1.9}
                    aria-hidden
                  />
                ) : (
                  <ImageIcon
                    className="h-[18px] w-[18px] sm:h-[20px] sm:w-[20px]"
                    strokeWidth={1.9}
                    aria-hidden
                  />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPollOpen((v) => !v);
                  setError("");
                }}
                disabled={items.length > 0}
                aria-label={pollOpen ? "Remove poll" : "Add poll"}
                aria-pressed={pollOpen}
                className={cn(
                  "grid h-[40px] w-[40px] hover:cursor-pointer shrink-0 place-items-center rounded-full transition-colors sm:h-[44px] sm:w-[44px]",
                  pollOpen
                    ? "bg-[var(--cz-accent-soft)] text-[var(--cz-accent)]"
                    : "text-[var(--cz-accent)] hover:bg-[var(--cz-accent-soft)]",
                  items.length > 0 && "opacity-40 hover:bg-transparent",
                )}
              >
                <BarChart2
                  className="h-[18px] w-[18px] sm:h-[20px] sm:w-[20px]"
                  strokeWidth={1.9}
                  aria-hidden
                />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTopicPickerOpen(true);
                  setTagHint("");
                }}
                aria-haspopup="dialog"
                aria-expanded={topicPickerOpen}
                aria-label={
                  tags.length
                    ? `Edit post topics — ${tags.length} selected`
                    : "Choose post topics"
                }
                title="Post topics (optional) — pick up to 3, they route this post into the Interest Hub"
                className={cn(
                  "relative grid hover:cursor-pointer h-[40px] w-[40px] shrink-0 place-items-center rounded-full transition-colors sm:h-[44px] sm:w-[44px]",
                  tags.length
                    ? "bg-[var(--cz-accent-soft)] text-[var(--cz-accent)]"
                    : "text-[var(--cz-accent)] hover:bg-[var(--cz-accent-soft)]",
                )}
              >
                <Tags
                  className="h-[18px] w-[18px] sm:h-[20px] sm:w-[20px]"
                  strokeWidth={1.9}
                  aria-hidden
                />
                {tags.length ? (
                  <span
                    aria-hidden
                    className="absolute right-[4px] top-[4px] grid h-[14px] min-w-[14px] place-items-center rounded-full bg-[var(--cz-accent)] px-[3px] text-[9px] font-bold leading-none text-[var(--cz-text-inverse)] sm:right-[6px] sm:top-[6px] sm:h-[15px] sm:min-w-[15px] sm:text-[10px]"
                  >
                    {tags.length}
                  </span>
                ) : null}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPT_POST_MEDIA}
                multiple
                onChange={handleFilesSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setIsSensitive((v) => !v)}
                aria-pressed={isSensitive}
                aria-label={isSensitive ? "Unmark as 18+" : "Mark as 18+"}
                title="Mark media as 18+ — blurred unless viewer enables Show 18+"
                className={cn(
                  "grid h-[30px] hover:cursor-pointer min-w-[44px] shrink-0 place-items-center rounded-full border px-2 text-[13px] font-extrabold tracking-wide transition-colors sm:h-[32px] sm:min-w-[48px]",
                  isSensitive
                    ? "border-[var(--cz-error)] bg-[var(--cz-error)] text-white"
                    : "border-[var(--cz-border-strong)] text-[var(--cz-text-secondary)] hover:bg-[var(--cz-surface-strong)] hover:text-[var(--cz-text-primary)]",
                )}
              >
                18+
              </button>
              {len > 0 ? (
                <span
                  className={cn(
                    "hidden text-[13px] tabular-nums whitespace-nowrap sm:inline",
                    over
                      ? "text-[var(--cz-error)]"
                      : remaining <= 40
                        ? "text-[var(--cz-warn)]"
                        : "text-[var(--cz-text-secondary)]",
                  )}
                  aria-live="polite"
                  aria-label={`${remaining} characters remaining`}
                >
                  {len}/{MAX}
                </span>
              ) : null}
              {items.length ? (
                <span className="hidden text-[13px] text-[var(--cz-text-secondary)] sm:inline">
                  {items.length}/{MEDIA_LIMITS.MAX_FILES}
                </span>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={!canPost}
              size="sm"
              className="ml-auto min-w-[92px]"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Posting
                </>
              ) : (
                <>
                  <Smile className="h-4 w-4" aria-hidden />
                  Post
                </>
              )}
            </Button>
          </div>

          {/* Mobile counter — its own line under all the options, only
              while typing; desktop keeps it inline in the row above. */}
          {len > 0 ? (
            <p
              className={cn(
                "flex justify-end text-[12px] tabular-nums sm:hidden",
                over
                  ? "text-[var(--cz-error)]"
                  : remaining <= 40
                    ? "text-[var(--cz-warn)]"
                    : "text-[var(--cz-text-secondary)]",
              )}
            >
              {len}/{MAX}
            </p>
          ) : null}

          {/* Topic picker modal — bottom sheet on phones, dialog on desktop. */}
          <InterestTagPickerModal
            open={topicPickerOpen}
            tags={tags}
            onToggle={toggleTag}
            hint={tagHint}
            onClose={() => setTopicPickerOpen(false)}
          />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
