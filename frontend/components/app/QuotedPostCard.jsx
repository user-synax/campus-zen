"use client";

import { Ghost } from "lucide-react";
import Link from "next/link";
import { CzImage } from "@/components/app/CzImage";
import { RichText } from "@/components/app/RichText";
import { UserBadge } from "@/components/ui/verified-badge";
import { withAvatarRing } from "@/lib/avatar";
import { cn } from "@/lib/utils";

/**
 * The embedded original inside a quote post (X-style). Used both
 * in feed cards (below the quoting text/media) and inside the
 * quote composer. Renders nothing for unpopulated refs, so older
 * surfaces that don't populate quotedPost degrade gracefully.
 */
export function QuotedPostCard({ post, className }) {
  if (!post || typeof post !== "object" || !post._id) return null;

  const author = post.author || {};
  const isAnon = Boolean(post.isAnonymous);
  const name = isAnon
    ? post.anonAlias || "Anonymous"
    : author.fullName || author.username || "Unknown";
  const text = post.kind === "article" ? post.title || post.text : post.text;
  const firstMedia =
    (post.media || []).find((m) => m.kind === "image" || m.kind === "gif") ||
    (post.media || [])[0];
  const thumb = firstMedia?.posterUrl || firstMedia?.url || post.imageUrl;
  const date = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      })
    : null;

  return (
    <Link
      href={`/app/p/${post._id}`}
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "mt-2 block overflow-hidden rounded-[16px] border border-[var(--cz-border)] transition-colors hover:bg-[var(--cz-surface-strong)]",
        className,
      )}
    >
      <div className="p-3">
        <div className="flex items-center gap-2">
          {isAnon ? (
            <span
              role="img"
              aria-label={name}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--cz-surface-strong)] text-[var(--cz-text-secondary)]"
            >
              <Ghost className="h-4 w-4" aria-hidden />
            </span>
          ) : author.avatarUrl ? (
            <CzImage
              src={author.avatarUrl}
              alt=""
              width={64}
              className="h-8 w-8 shrink-0 rounded-full"
              imgClassName="h-8 w-8 rounded-full"
            />
          ) : (
            <span
              className={withAvatarRing(
                author,
                "grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--cz-border-strong)] text-[11px] font-bold text-[var(--cz-text-primary)]",
              )}
            >
              {name.trim().slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-[14px] font-bold text-[var(--cz-text-primary)]">
            {name}
          </span>
          {!isAnon ? <UserBadge user={author} size="sm" /> : null}
          <span className="shrink-0 truncate text-[13px] text-[var(--cz-text-secondary)]">
            {isAnon ? null : `@${author.username}`}
            {author.username && date ? " · " : ""}
            {date}
          </span>
        </div>
        {text ? (
          <div className="mt-1.5 line-clamp-3 text-[14px] leading-[19px] text-[var(--cz-text-primary)]">
            <RichText text={text} />
          </div>
        ) : null}
        {thumb ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumb}
            alt=""
            loading="lazy"
            className="mt-2 h-[120px] w-full rounded-[12px] object-cover"
          />
        ) : null}
      </div>
    </Link>
  );
}
