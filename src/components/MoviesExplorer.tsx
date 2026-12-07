"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Clapperboard,
  Flame,
  KeyRound,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { FilterSidebar } from "@/components/FilterSidebar";
import { MovieCard } from "@/components/MovieCard";
import { MovieDetailModal } from "@/components/MovieDetailModal";
import {
  CURATED_COUNTRIES,
  DEFAULT_FILTERS,
  DEFAULT_GENRES,
} from "@/lib/constants";
import type {
  MetaApiResponse,
  MovieFilters,
  MovieItem,
  MoviesApiResponse,
  SearchMode,
} from "@/types/movie";

interface FetchErrorState {
  message: string;
  code: string;
  status: number;
}

function buildQueryString(
  filters: MovieFilters,
  cursors?: Record<string, string>,
): string {
  const params = new URLSearchParams();
  params.set("mode", filters.mode);
  params.set("hindiMode", filters.hindiMode);
  params.set("platform", filters.platform);
  params.set("accessType", filters.accessType);
  params.set("regionMode", filters.regionMode);
  params.set("selectedRegions", filters.selectedRegions.join(","));
  params.set("country", filters.country);
  params.set("minRating", String(filters.minRating));
  if (filters.genres.length > 0) {
    params.set("genres", filters.genres.join(","));
  }
  if (filters.yearMin) params.set("yearMin", String(filters.yearMin));
  if (filters.yearMax) params.set("yearMax", String(filters.yearMax));
  if (filters.query.trim()) params.set("query", filters.query.trim());
  params.set("orderBy", filters.orderBy);
  params.set("orderDirection", filters.orderDirection);
  params.set("page", String(filters.page));
  if (cursors && Object.keys(cursors).length > 0) {
    params.set("cursors", JSON.stringify(cursors));
  }
  return params.toString();
}

export function MoviesExplorer() {
  const [filters, setFilters] = useState<MovieFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [movies, setMovies] = useState<MovieItem[]>([]);
  const [meta, setMeta] = useState<MoviesApiResponse["meta"] | null>(null);
  const [catalogMeta, setCatalogMeta] = useState<MetaApiResponse>({
    configured: true,
    keyType: "none",
    countries: CURATED_COUNTRIES,
    genres: DEFAULT_GENRES,
  });
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<FetchErrorState | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<MovieItem | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const runMoviesRequest = useCallback(
    async (
      activeFilters: MovieFilters,
      options?: {
        append?: boolean;
        cursors?: Record<string, string>;
        signal?: AbortSignal;
      },
    ) => {
      const isAppend = Boolean(options?.append);
      const qs = buildQueryString(activeFilters, options?.cursors);

      try {
        const res = await fetch(`/api/movies?${qs}`, {
          cache: "no-store",
          signal: options?.signal,
        });

        const payload = await res.json();
        if (!res.ok) {
          setError({
            message: payload?.error || `Request failed with status ${res.status}`,
            code: payload?.code || "UPSTREAM_ERROR",
            status: res.status,
          });
          if (!isAppend) {
            setMovies([]);
            setMeta(null);
          }
          return;
        }

        const typed = payload as MoviesApiResponse;
        setMeta(typed.meta);
        setError(null);

        if (isAppend) {
          setMovies((prev) => {
            const seen = new Set(prev.map((m) => m.imdbId || m.id));
            const next = [...prev];
            for (const item of typed.movies) {
              const key = item.imdbId || item.id;
              if (!seen.has(key)) {
                seen.add(key);
                next.push(item);
              }
            }
            return next;
          });
        } else {
          setMovies(typed.movies);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setError({
          message:
            err instanceof Error ? err.message : "Network error fetching movies",
          code: "NETWORK_ERROR",
          status: 500,
        });
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  const fetchWithStateReset = useCallback(
    (nextFilters: MovieFilters) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      void runMoviesRequest(nextFilters, { signal: controller.signal });
    },
    [runMoviesRequest],
  );

  // Initial mount fetch only; subsequent filter updates trigger from event handlers
  useEffect(() => {
    const controller = new AbortController();

    async function bootstrap() {
      try {
        const metaRes = await fetch("/api/meta", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (metaRes.ok) {
          const metaData = (await metaRes.json()) as MetaApiResponse;
          setCatalogMeta(metaData);
        }
      } catch {
        // Fallback curated lists remain active
      }

      await runMoviesRequest(DEFAULT_FILTERS, { signal: controller.signal });
    }

    void bootstrap();

    return () => {
      controller.abort();
    };
  }, [runMoviesRequest]);

  const applyFilters = useCallback(
    (updater: MovieFilters | ((prev: MovieFilters) => MovieFilters)) => {
      setFilters((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        fetchWithStateReset(next);
        return next;
      });
    },
    [fetchWithStateReset],
  );

  const handleModeChange = (mode: SearchMode) => {
    applyFilters((prev) => ({ ...prev, mode, page: 1 }));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters((prev) => ({
      ...prev,
      query: searchInput,
      page: 1,
    }));
  };

  const handleRefreshLive = async () => {
    fetchWithStateReset(filters);
    try {
      const res = await fetch("/api/meta", { cache: "no-store" });
      if (res.ok) {
        setCatalogMeta((await res.json()) as MetaApiResponse);
      }
    } catch {
      // Ignore metadata refresh error
    }
  };

  const handleLoadMore = () => {
    if (!meta?.nextCursors) return;
    const nextFilters = { ...filters, page: filters.page + 1 };
    setFilters(nextFilters);
    setLoadingMore(true);
    setError(null);
    void runMoviesRequest(nextFilters, {
      append: true,
      cursors: meta.nextCursors,
    });
  };

  const handleReset = () => {
    setSearchInput("");
    applyFilters(DEFAULT_FILTERS);
  };

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ label: string; onClear?: () => void }> = [];

    if (filters.hindiMode === "all") {
      chips.push({ label: "Hindi Original or Dubbed" });
    } else if (filters.hindiMode === "original") {
      chips.push({
        label: "Hindi Original Only",
        onClear: () =>
          applyFilters((p) => ({ ...p, hindiMode: "all", page: 1 })),
      });
    } else {
      chips.push({
        label: "Hindi Dubbed Only",
        onClear: () =>
          applyFilters((p) => ({ ...p, hindiMode: "all", page: 1 })),
      });
    }

    chips.push({
      label:
        filters.platform === "either"
          ? "Netflix or Prime Video"
          : filters.platform === "both"
            ? "Netflix + Prime Video"
            : filters.platform === "netflix"
              ? "Netflix Only"
              : "Prime Video Only",
      onClear:
        filters.platform !== "either"
          ? () => applyFilters((p) => ({ ...p, platform: "either", page: 1 }))
          : undefined,
    });

    chips.push({
      label:
        filters.regionMode === "any"
          ? `Regions: ${filters.selectedRegions.map((r) => r.toUpperCase()).join(", ")}`
          : `Region: ${filters.country.toUpperCase()}`,
    });

    chips.push({
      label: `Rating ≥ ${filters.minRating.toFixed(1)}`,
      onClear:
        filters.minRating !== 6
          ? () => applyFilters((p) => ({ ...p, minRating: 6, page: 1 }))
          : undefined,
    });

    for (const g of filters.genres) {
      chips.push({
        label: `Genre: ${g}`,
        onClear: () =>
          applyFilters((p) => ({
            ...p,
            genres: p.genres.filter((item) => item !== g),
            page: 1,
          })),
      });
    }

    if (filters.query.trim()) {
      chips.push({
        label: `Search: "${filters.query.trim()}"`,
        onClear: () => {
          setSearchInput("");
          applyFilters((p) => ({ ...p, query: "", page: 1 }));
        },
      });
    }

    return chips;
  }, [applyFilters, filters]);

  const formattedFetchTime = useMemo(() => {
    if (!meta?.fetchedAt) return null;
    try {
      return new Date(meta.fetchedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return meta.fetchedAt;
    }
  }, [meta]);

  return (
    <div className="min-h-screen bg-[#0B0C10] text-[#F4F1EA]">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#13151C]/90">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F5C518]/35 bg-[#F5C518]/15 text-[#F5C518]">
              <Clapperboard className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#F4F1EA] sm:text-xl">
                Hindi OTT Movie Index
              </h1>
              <p className="text-xs text-[#A6ADBB]">
                Live Netflix &amp; Amazon Prime Video catalog · Hindi original &amp; dubbed · IMDb linked
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8E]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  filters.mode === "title"
                    ? "Search movie title & press Enter..."
                    : "Filter by keyword, actor, title..."
                }
                className="w-full rounded-lg border border-white/15 bg-[#0B0C10] py-2 pl-9 pr-3 text-xs text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              />
            </form>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E28] px-3 py-2 text-xs font-medium text-[#F4F1EA] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#F5C518]" />
                Filters
              </button>

              <button
                type="button"
                onClick={() => void handleRefreshLive()}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C518] px-3.5 py-2 text-xs font-bold text-[#0B0C10] transition hover:bg-[#E0B414] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
                <span>Fetch Latest Data</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mode Tabs + Live Sync Telemetry */}
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Browse mode">
            {(
              [
                { id: "discover", label: "Discover Catalog", icon: Sparkles },
                { id: "recent", label: "Just Added (New)", icon: Flame },
                { id: "title", label: "Search by Title", icon: Search },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = filters.mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleModeChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                    active
                      ? "bg-[#1B1E28] text-[#F4F1EA] ring-1 ring-white/20"
                      : "text-[#A6ADBB] hover:bg-white/5 hover:text-[#F4F1EA]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#F5C518]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums text-[#A6ADBB]">
            {formattedFetchTime ? (
              <span>Live fetch: {formattedFetchTime}</span>
            ) : null}
            {meta ? (
              <span>
                {movies.length} shown · {meta.apiRequestsMade} API call
                {meta.apiRequestsMade === 1 ? "" : "s"}
              </span>
            ) : null}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                catalogMeta.configured
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                  : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  catalogMeta.configured ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {catalogMeta.configured
                ? `Connected (${catalogMeta.keyType === "motn" ? "MOTN Direct" : "RapidAPI"})`
                : "API Key Required"}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 sm:px-6">
        <FilterSidebar
          filters={filters}
          genres={catalogMeta.genres}
          countries={catalogMeta.countries}
          onChange={applyFilters}
          onReset={handleReset}
          mobileOpen={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
        />

        <section className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Active Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {activeFilterChips.map((chip) => (
              <span
                key={chip.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#13151C] px-3 py-1 text-xs text-[#D4D7DF]"
              >
                <span>{chip.label}</span>
                {chip.onClear ? (
                  <button
                    type="button"
                    onClick={chip.onClear}
                    className="ml-0.5 text-[#767E8E] hover:text-white"
                    aria-label={`Remove ${chip.label}`}
                  >
                    ×
                  </button>
                ) : null}
              </span>
            ))}
          </div>

          {meta?.note ? (
            <p className="rounded-lg border border-white/10 bg-[#13151C] px-3.5 py-2 text-xs text-[#A6ADBB]">
              {meta.note}
            </p>
          ) : null}

          {/* API Key Setup / Error Banner */}
          {error ? (
            <div className="rounded-xl border border-amber-500/35 bg-[#13151C] p-6">
              <div className="flex items-start gap-3">
                {error.code === "API_KEY_MISSING" ||
                error.code === "API_KEY_INVALID" ? (
                  <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#F5C518]" />
                ) : (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                )}
                <div className="flex flex-1 flex-col gap-3">
                  <div>
                    <h2 className="text-base font-bold text-[#F4F1EA]">
                      {error.code === "API_KEY_MISSING"
                        ? "Connect your Streaming Availability API key"
                        : error.code === "API_KEY_INVALID"
                          ? "Invalid Streaming Availability API key"
                          : "Unable to fetch live movie data"}
                    </h2>
                    <p className="mt-1 text-sm text-[#A6ADBB]">{error.message}</p>
                  </div>

                  {error.code === "API_KEY_MISSING" ||
                  error.code === "API_KEY_INVALID" ? (
                    <div className="rounded-lg border border-white/10 bg-[#0B0C10] p-4 text-xs text-[#D4D7DF]">
                      <ol className="list-decimal space-y-2 pl-4">
                        <li>
                          Get a free API key from{" "}
                          <a
                            href="https://rapidapi.com/movie-of-the-night-movie-of-the-night-default/api/streaming-availability"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#F5C518] underline"
                          >
                            RapidAPI · Streaming Availability
                          </a>{" "}
                          or{" "}
                          <a
                            href="https://www.movieofthenight.com/about/api"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[#F5C518] underline"
                          >
                            Movie of the Night
                          </a>
                          .
                        </li>
                        <li>
                          Open{" "}
                          <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[#F5C518]">
                            /Users/dipomdutta/hindi-ott-movies/.env.local
                          </code>{" "}
                          and set:
                          <pre className="mt-1.5 overflow-x-auto rounded border border-white/10 bg-[#13151C] p-2.5 font-mono text-[11px] text-emerald-300">
                            STREAMING_AVAILABILITY_API_KEY=your_api_key_here
                          </pre>
                        </li>
                        <li>
                          Restart <code className="font-mono">npm run dev</code>{" "}
                          so Next.js loads the new key server-side, then click{" "}
                          <strong>Fetch Latest Data</strong>.
                        </li>
                      </ol>
                    </div>
                  ) : null}

                  <div>
                    <button
                      type="button"
                      onClick={() => void handleRefreshLive()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C518] px-3.5 py-2 text-xs font-bold text-[#0B0C10] hover:bg-[#E0B414]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Retry Live Fetch
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Loading Skeleton */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#13151C]"
                >
                  <div className="aspect-[2/3] w-full animate-pulse bg-[#1B1E28]" />
                  <div className="flex flex-col gap-2.5 p-3.5">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-[#1B1E28]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#1B1E28]" />
                    <div className="h-8 w-full animate-pulse rounded bg-[#1B1E28]" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Empty State */}
          {!loading && !error && movies.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#13151C] px-6 py-14 text-center">
              <Clapperboard className="h-9 w-9 text-[#767E8E]" />
              <div className="max-w-md">
                <h2 className="text-base font-semibold text-[#F4F1EA]">
                  No matching Hindi movies found in this batch
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#A6ADBB]">
                  Try broadening your genres or year range, loading the next page of catalog results, or switching to a specific region like India (IN).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {meta?.hasMore ? (
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="rounded-lg bg-[#F5C518] px-3.5 py-2 text-xs font-bold text-[#0B0C10] hover:bg-[#E0B414]"
                  >
                    Scan Next Page
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-[#F4F1EA] hover:border-white/30"
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : null}

          {/* Movie Grid */}
          {!loading && movies.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {movies.map((movie) => (
                  <MovieCard
                    key={movie.imdbId || movie.id}
                    movie={movie}
                    onSelect={setSelectedMovie}
                  />
                ))}
              </div>

              {meta?.hasMore && meta.nextCursors ? (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={loadingMore}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#13151C] px-5 py-2.5 text-xs font-semibold text-[#F4F1EA] transition hover:border-[#F5C518]/50 hover:text-[#F5C518] disabled:opacity-60"
                  >
                    {loadingMore ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>Fetching next batch...</span>
                      </>
                    ) : (
                      <span>Load More Movies</span>
                    )}
                  </button>
                </div>
              ) : null}
            </>
          ) : null}
        </section>
      </main>

      <MovieDetailModal
        movie={selectedMovie}
        onClose={() => setSelectedMovie(null)}
      />
    </div>
  );
}
