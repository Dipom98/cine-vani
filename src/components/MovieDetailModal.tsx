"use client";

import { useEffect } from "react";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Star,
  Tv,
  Volume2,
  X,
} from "lucide-react";
import { ALL_PLATFORMS_MAP, LANGUAGE_LABELS } from "@/lib/constants";
import type { MovieItem, StreamingOffer, WatchStatus } from "@/types/movie";

interface MovieDetailModalProps {
  movie: MovieItem | null;
  watchStatus?: WatchStatus;
  onSetWatchStatus: (movie: MovieItem, targetStatus: WatchStatus) => void;
  onClose: () => void;
}

function formatLanguageCode(code: string): string {
  return LANGUAGE_LABELS[code.toLowerCase()] ?? code.toUpperCase();
}

function formatOfferType(offer: StreamingOffer): string {
  if (offer.type === "addon" && offer.addonName) {
    return `Addon (${offer.addonName})`;
  }
  if (offer.priceFormatted) {
    return `${offer.type.toUpperCase()} · ${offer.priceFormatted}`;
  }
  return offer.type.charAt(0).toUpperCase() + offer.type.slice(1);
}

function getButtonColor(serviceId: string): string {
  switch (serviceId) {
    case "netflix":
      return "bg-[#E50914] hover:bg-[#B20710]";
    case "prime":
      return "bg-[#0088BD] hover:bg-[#00719E]";
    case "hotstar":
      return "bg-blue-600 hover:bg-blue-700";
    case "zee5":
      return "bg-purple-600 hover:bg-purple-700";
    case "sonyliv":
      return "bg-orange-600 hover:bg-orange-700";
    default:
      return "bg-[#272B38] hover:bg-[#34394A]";
  }
}

export function MovieDetailModal({
  movie,
  watchStatus,
  onSetWatchStatus,
  onClose,
}: MovieDetailModalProps) {
  useEffect(() => {
    if (!movie) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [movie, onClose]);

  if (!movie) return null;

  const offersByRegion = movie.offers.reduce<Record<string, StreamingOffer[]>>(
    (acc, offer) => {
      if (!acc[offer.countryCode]) acc[offer.countryCode] = [];
      acc[offer.countryCode].push(offer);
      return acc;
    },
    {},
  );

  const isWant = watchStatus === "want_to_watch";
  const isWatched = watchStatus === "watched";
  const isSeries = movie.showType === "series";
  const yearLabel = isSeries
    ? movie.firstAirYear
      ? movie.lastAirYear && movie.lastAirYear !== movie.firstAirYear
        ? `${movie.firstAirYear}–${movie.lastAirYear}`
        : `${movie.firstAirYear}`
      : null
    : movie.releaseYear;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movie-detail-title"
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/15 bg-[#13151C] text-[#F4F1EA]">
        {/* Header / Backdrop */}
        <div className="relative h-48 w-full overflow-hidden border-b border-white/10 bg-[#1B1E28] sm:h-60">
          {movie.backdropUrl || movie.posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={movie.backdropUrl ?? movie.posterUrl ?? ""}
              alt={`${movie.title} backdrop`}
              className="h-full w-full object-cover opacity-50"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-[#13151C] via-[#13151C]/55 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="absolute right-4 top-4 rounded-lg border border-white/20 bg-black/70 p-2 text-[#F4F1EA] transition hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F5C518] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#0B0C10]">
                <Star className="h-3.5 w-3.5 fill-[#0B0C10]" />
                {movie.ratingOutOf10.toFixed(1)} / 10
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/60 px-2 py-0.5 text-xs font-semibold text-[#F4F1EA]">
                {isSeries ? (
                  <>
                    <Tv className="h-3 w-3 text-[#00A8E1]" />
                    <span>Web Series</span>
                  </>
                ) : (
                  <span>Movie</span>
                )}
              </span>
              {yearLabel ? (
                <span className="rounded-md border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-xs tabular-nums text-[#F4F1EA]">
                  {yearLabel}
                </span>
              ) : null}
              {isSeries && movie.seasonCount ? (
                <span className="rounded-md border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-xs tabular-nums text-[#F4F1EA]">
                  {movie.seasonCount} Season{movie.seasonCount > 1 ? "s" : ""}
                  {movie.episodeCount ? ` · ${movie.episodeCount} Episodes` : ""}
                </span>
              ) : movie.runtime ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-xs tabular-nums text-[#F4F1EA]">
                  <Clock className="h-3 w-3" />
                  {movie.runtime} min
                </span>
              ) : null}
              {movie.originTag ? (
                <span className="rounded-md border border-[#F97316]/40 bg-black/60 px-2 py-0.5 text-xs font-medium text-[#FDBA74]">
                  {movie.originTag}
                </span>
              ) : null}
              {movie.imdbId ? (
                <span className="rounded-md border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-xs text-[#A6ADBB]">
                  {movie.imdbId}
                </span>
              ) : null}
            </div>
            <h2
              id="movie-detail-title"
              className="text-xl font-bold tracking-tight text-[#F4F1EA] sm:text-2xl"
            >
              {movie.title}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {movie.genres.map((genre) => (
                <span
                  key={genre.id}
                  className="rounded-md border border-white/10 bg-[#1B1E28] px-2.5 py-1 text-xs font-medium text-[#A6ADBB]"
                >
                  {genre.name}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onSetWatchStatus(movie, "want_to_watch")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  isWant
                    ? "border-[#F5C518]/65 bg-[#F5C518]/15 text-[#F5C518]"
                    : "border-white/15 bg-[#1B1E28] text-[#F4F1EA] hover:border-white/30"
                }`}
              >
                {isWant ? (
                  <BookmarkCheck className="h-3.5 w-3.5" />
                ) : (
                  <Bookmark className="h-3.5 w-3.5" />
                )}
                <span>{isWant ? "In Watchlist" : "Want to Watch"}</span>
              </button>

              <button
                type="button"
                onClick={() => onSetWatchStatus(movie, "watched")}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  isWatched
                    ? "border-emerald-500/65 bg-emerald-500/15 text-emerald-300"
                    : "border-white/15 bg-[#1B1E28] text-[#F4F1EA] hover:border-white/30"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isWatched ? "Already Watched" : "Mark Watched"}</span>
              </button>

              <a
                href={movie.imdbUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C518]/40 bg-[#F5C518]/15 px-3 py-1.5 font-mono text-xs font-semibold text-[#F5C518] transition hover:bg-[#F5C518]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                <span>View on IMDb</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <p className="max-w-prose text-sm leading-relaxed text-[#D4D7DF]">
            {movie.overview || "No synopsis available."}
          </p>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#0B0C10]/60 p-4 sm:grid-cols-2">
            <div>
              <span className="text-xs font-semibold text-[#767E8E]">
                {isSeries ? "Creators" : "Directors"}
              </span>
              <p className="mt-1 text-xs text-[#F4F1EA]">
                {isSeries
                  ? movie.creators && movie.creators.length > 0
                    ? movie.creators.join(", ")
                    : "Not listed"
                  : movie.directors.length > 0
                    ? movie.directors.join(", ")
                    : "Not listed"}
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-[#767E8E]">
                Lead Cast
              </span>
              <p className="mt-1 text-xs text-[#F4F1EA]">
                {movie.cast.length > 0
                  ? movie.cast.slice(0, 6).join(", ")
                  : "Not listed"}
              </p>
            </div>
          </div>

          {/* Streaming Breakdown */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
              <Globe className="h-4 w-4 text-[#00A8E1]" />
              <span>Where to Stream</span>
            </div>

            <div className="flex flex-col gap-3">
              {Object.entries(offersByRegion).map(([region, offers]) => (
                <div
                  key={region}
                  className="rounded-xl border border-white/10 bg-[#1B1E28]/50 p-4"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="font-mono text-xs font-semibold text-[#F4F1EA]">
                      Region: {region}
                    </span>
                    <span className="text-xs text-[#767E8E]">
                      {offers.length} streaming option{offers.length > 1 ? "s" : ""}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {offers.map((offer, idx) => {
                      const platformMeta = ALL_PLATFORMS_MAP[offer.serviceId];
                      return (
                        <div
                          key={`${offer.serviceId}-${offer.type}-${idx}`}
                          className="flex flex-col justify-between gap-3 rounded-lg border border-white/10 bg-[#0B0C10]/70 p-3 sm:flex-row sm:items-center"
                        >
                          <div className="flex flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-xs font-bold ${
                                  platformMeta?.textClass ?? "text-[#F4F1EA]"
                                }`}
                              >
                                {platformMeta?.name ?? offer.serviceName}
                              </span>
                              <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#F4F1EA]">
                                {formatOfferType(offer)}
                              </span>
                              {offer.quality ? (
                                <span className="rounded border border-white/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#A6ADBB]">
                                  {offer.quality}
                                </span>
                              ) : null}
                              {offer.expiresSoon ? (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                                  <AlertTriangle className="h-3 w-3" />
                                  Leaving soon
                                </span>
                              ) : null}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#A6ADBB]">
                              <Volume2 className="h-3.5 w-3.5 text-[#F97316]" />
                              <span>Audio:</span>
                              {offer.audios.length > 0 ? (
                                offer.audios.map((lang) => (
                                  <span
                                    key={lang}
                                    className={`rounded px-1.5 py-0.5 ${
                                      lang === "hin" || lang === "hi"
                                        ? "bg-[#F97316]/20 font-semibold text-[#FDBA74] ring-1 ring-[#F97316]/40"
                                        : "bg-white/5 text-[#A6ADBB]"
                                    }`}
                                  >
                                    {formatLanguageCode(lang)}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[#767E8E]">
                                  Original track
                                </span>
                              )}
                            </div>
                          </div>

                          <a
                            href={offer.videoLink || offer.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${getButtonColor(offer.serviceId)}`}
                          >
                            <span>
                              Open {platformMeta?.name ?? offer.serviceName}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
