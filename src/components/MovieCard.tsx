"use client";

import { Clock, ExternalLink, Film, Star } from "lucide-react";
import type { MovieItem } from "@/types/movie";

interface MovieCardProps {
  movie: MovieItem;
  onSelect: (movie: MovieItem) => void;
}

function formatHindiBadge(matchType: MovieItem["hindiMatchType"]): string {
  switch (matchType) {
    case "original":
      return "Hindi Original";
    case "dubbed":
      return "Hindi Dubbed";
    default:
      return "Hindi Audio";
  }
}

export function MovieCard({ movie, onSelect }: MovieCardProps) {
  const netflixOffers = movie.offers.filter((o) => o.serviceId === "netflix");
  const primeOffers = movie.offers.filter((o) => o.serviceId === "prime");

  const netflixRegions = Array.from(
    new Set(netflixOffers.map((o) => o.countryCode)),
  );
  const primeRegions = Array.from(
    new Set(primeOffers.map((o) => o.countryCode)),
  );

  const primaryWatchUrl =
    netflixOffers[0]?.link ?? primeOffers[0]?.link ?? movie.imdbUrl;
  const primaryWatchLabel =
    netflixOffers.length > 0 ? "Watch on Netflix" : "Watch on Prime";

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
            {formatHindiBadge(movie.hindiMatchType)}
          </span>
        </div>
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
            <span>{movie.releaseYear ?? "—"}</span>
            {movie.runtime ? (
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
          {netflixOffers.length > 0 ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#E50914]/30 bg-[#E50914]/10 px-2.5 py-1 text-[11px]">
              <span className="font-semibold text-[#F87171]">Netflix</span>
              <span className="truncate font-mono text-[10px] text-[#F4F1EA]/90">
                {netflixRegions.join(", ")}
              </span>
            </div>
          ) : null}

          {primeOffers.length > 0 ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#00A8E1]/30 bg-[#00A8E1]/10 px-2.5 py-1 text-[11px]">
              <span className="font-semibold text-[#38BDF8]">Prime Video</span>
              <span className="truncate font-mono text-[10px] text-[#F4F1EA]/90">
                {primeRegions.join(", ")}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 border-t border-white/10 pt-2.5">
          <a
            href={primaryWatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E28] px-2.5 py-1.5 text-xs font-medium text-[#F4F1EA] transition hover:border-white/30 hover:bg-[#242836] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <span>{primaryWatchLabel}</span>
            <ExternalLink className="h-3 w-3" />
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
