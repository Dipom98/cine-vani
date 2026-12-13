"use client";

import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Star,
  Tv,
} from "lucide-react";
import { ALL_PLATFORMS_MAP } from "@/lib/constants";
import type { MovieItem, WatchStatus } from "@/types/movie";

interface MovieCardProps {
  movie: MovieItem;
  watchStatus?: WatchStatus;
  savingStatus?: boolean;
  onSelect: (movie: MovieItem) => void;
  onSetWatchStatus: (movie: MovieItem, targetStatus: WatchStatus) => void;
}

function formatBadgeLabel(movie: MovieItem): string {
  if (movie.hindiMatchType === "south_indian_hindi_dub") {
    return movie.originTag
      ? `${movie.originTag} · Hindi Dub`
      : "South Indian · Hindi Dub";
  }
  if (movie.hindiMatchType === "original") {
    return "Hindi Original";
  }
  if (movie.hindiMatchType === "dubbed") {
    return "Hindi Dubbed";
  }
  if (movie.hindiMatchType === "other_language") {
    return movie.originTag ? `${movie.originTag} Cinema` : "Multi-Audio";
  }
  return "Hindi Audio";
}

export function MovieCard({
  movie,
  watchStatus,
  savingStatus = false,
  onSelect,
  onSetWatchStatus,
}: MovieCardProps) {
  const offersByPlatform = new Map<string, string[]>();
  for (const offer of movie.offers) {
    const existing = offersByPlatform.get(offer.serviceId) ?? [];
    if (!existing.includes(offer.countryCode)) {
      existing.push(offer.countryCode);
    }
    offersByPlatform.set(offer.serviceId, existing);
  }

  const primaryOffer = movie.offers[0];
  const primaryWatchUrl = primaryOffer?.link ?? movie.imdbUrl;
  const primaryPlatformName = primaryOffer
    ? ALL_PLATFORMS_MAP[primaryOffer.serviceId]?.name || primaryOffer.serviceName
    : "IMDb";

  const isWant = watchStatus === "want_to_watch";
  const isWatched = watchStatus === "watched";
  const isSeries = movie.showType === "series";
  const yearLabel = isSeries
    ? movie.firstAirYear
      ? movie.lastAirYear && movie.lastAirYear !== movie.firstAirYear
        ? `${movie.firstAirYear}–${movie.lastAirYear}`
        : `${movie.firstAirYear}`
      : "—"
    : (movie.releaseYear ?? "—");

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#13151C] transition-colors hover:border-white/25">
      <button
        type="button"
        onClick={() => onSelect(movie)}
        className="relative aspect-[2/3] w-full overflow-hidden bg-[#1B1E28] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F5C518]"
      >
        {movie.posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={movie.posterUrl}
            alt={`${movie.title} poster`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#767E8E]">
            <Film className="h-8 w-8" />
            <span className="text-xs">No Poster</span>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent p-2.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#F5C518] ring-1 ring-[#F5C518]/35">
            <Star className="h-3 w-3 fill-[#F5C518] text-[#F5C518]" />
            {movie.ratingOutOf10.toFixed(1)}
          </span>
          <span className="rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-medium text-[#FDBA74] ring-1 ring-[#F97316]/40">
            {formatBadgeLabel(movie)}
          </span>
        </div>

        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F4F1EA] ring-1 ring-white/20">
          {isSeries ? (
            <>
              <Tv className="h-3 w-3 text-[#00A8E1]" />
              <span>Web Series</span>
            </>
          ) : (
            <>
              <Film className="h-3 w-3 text-[#F5C518]" />
              <span>Movie</span>
            </>
          )}
        </span>

        {isWatched ? (
          <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-emerald-950/90 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
            <CheckCircle2 className="h-3 w-3" />
            <span>Watched</span>
          </div>
        ) : isWant ? (
          <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-amber-950/90 px-2 py-0.5 text-[11px] font-semibold text-[#F5C518] ring-1 ring-[#F5C518]/40">
            <BookmarkCheck className="h-3 w-3" />
            <span>In Watchlist</span>
          </div>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onSelect(movie)}
            className="line-clamp-1 text-left text-sm font-semibold text-[#F4F1EA] transition-colors hover:text-[#F5C518] focus-visible:outline-none focus-visible:underline"
            title={movie.title}
          >
            {movie.title}
          </button>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tabular-nums text-[#A6ADBB]">
            <span>{yearLabel}</span>
            {isSeries && movie.seasonCount ? (
              <span className="inline-flex items-center gap-1">
                <Tv className="h-3 w-3 text-[#00A8E1]" />
                {movie.seasonCount}S{movie.episodeCount ? ` · ${movie.episodeCount}Ep` : ""}
              </span>
            ) : movie.runtime ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-[#767E8E]" />
                {movie.runtime}m
              </span>
            ) : null}
            <span className="truncate font-sans text-[#767E8E]">
              {movie.genres
                .slice(0, 2)
                .map((g) => g.name)
                .join(" · ")}
            </span>
          </div>
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-[#A6ADBB]">
          {movie.overview || "Synopsis not provided by upstream catalog."}
        </p>

        {/* Platform + Region Chips */}
        <div className="mt-auto flex flex-col gap-1.5 pt-1">
          {Array.from(offersByPlatform.entries())
            .slice(0, 3)
            .map(([platformId, regions]) => {
              const style = ALL_PLATFORMS_MAP[platformId] ?? {
                name: platformId,
                textClass: "text-[#F4F1EA]",
                bgClass: "border-white/20 bg-white/10",
              };
              return (
                <div
                  key={platformId}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1 text-[11px] ${style.bgClass}`}
                >
                  <span className={`font-semibold ${style.textClass}`}>
                    {style.name}
                  </span>
                  <span className="truncate font-mono text-[10px] text-[#F4F1EA]/90">
                    {regions.join(", ")}
                  </span>
                </div>
              );
            })}
        </div>

        {/* Watchlist + Watched Actions */}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            disabled={savingStatus}
            onClick={() => onSetWatchStatus(movie, "want_to_watch")}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
              isWant
                ? "border-[#F5C518]/60 bg-[#F5C518]/15 text-[#F5C518]"
                : "border-white/10 bg-[#1B1E28]/70 text-[#D4D7DF] hover:border-white/25"
            }`}
          >
            {isWant ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>{isWant ? "Saved" : "Watchlist"}</span>
          </button>

          <button
            type="button"
            disabled={savingStatus}
            onClick={() => onSetWatchStatus(movie, "watched")}
            className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
              isWatched
                ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-300"
                : "border-white/10 bg-[#1B1E28]/70 text-[#D4D7DF] hover:border-white/25"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isWatched ? "Watched" : "Mark Watched"}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 border-t border-white/10 pt-2.5">
          <a
            href={primaryWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E28] px-2.5 py-1.5 text-xs font-medium text-[#F4F1EA] transition hover:border-white/30 hover:bg-[#242836] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <span className="truncate">Watch · {primaryPlatformName}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          <a
            href={movie.imdbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg border border-[#F5C518]/35 bg-[#F5C518]/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#F5C518] transition hover:bg-[#F5C518]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            IMDb
          </a>
        </div>
      </div>
    </article>
  );
}
