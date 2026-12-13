"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Clapperboard,
  Flame,
  KeyRound,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
import { CineVaniLogo } from "@/components/CineVaniLogo";
import { FilterSidebar } from "@/components/FilterSidebar";
import { MovieCard } from "@/components/MovieCard";
import { MovieDetailModal } from "@/components/MovieDetailModal";
import {
  ALL_PLATFORMS_MAP,
  CURATED_COUNTRIES,
  DEFAULT_FILTERS,
  DEFAULT_GENRES,
  SOUTH_INDIAN_LANGUAGES,
} from "@/lib/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  MetaApiResponse,
  MovieFilters,
  MovieItem,
  MoviesApiResponse,
  SearchMode,
  UserMovieRecord,
  WatchStatus,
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
  params.set("contentType", filters.contentType);
  params.set("cinemaScope", filters.cinemaScope);
  params.set("southIndianLang", filters.southIndianLang);
  params.set("hindiMode", filters.hindiMode);
  params.set("audioLanguage", filters.audioLanguage);
  params.set("platforms", filters.platforms.join(","));
  params.set("platformMatchMode", filters.platformMatchMode);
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
  const [activeTab, setActiveTab] = useState<SearchMode>("discover");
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

  // Supabase Auth + Watchlist state
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [userMovies, setUserMovies] = useState<UserMovieRecord[]>([]);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [watchlistError, setWatchlistError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "signup">("login");
  const [authPrompt, setAuthPrompt] = useState<string | null>(null);
  const pendingActionRef = useRef<{
    movie: MovieItem;
    status: WatchStatus;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const loadUserMovies = useCallback(async (userId: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data, error: dbErr } = await supabase
      .from("cinevani_user_movies")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });

    if (dbErr) {
      setWatchlistError(dbErr.message);
      return;
    }
    setUserMovies((data as UserMovieRecord[]) ?? []);
    setWatchlistError(null);
  }, []);

  const persistWatchStatus = useCallback(
    async (
      activeUser: SupabaseUser,
      movie: MovieItem,
      targetStatus: WatchStatus,
    ) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;

      const movieKey = movie.imdbId || movie.id;
      setSavingKey(movieKey);
      setWatchlistError(null);

      try {
        const existing = userMovies.find((item) => item.movie_key === movieKey);

        if (existing && existing.status === targetStatus) {
          // Clicking the active status again removes it
          const { error: delErr } = await supabase
            .from("cinevani_user_movies")
            .delete()
            .eq("user_id", activeUser.id)
            .eq("movie_key", movieKey);
          if (delErr) {
            setWatchlistError(delErr.message);
            return;
          }
          setUserMovies((prev) =>
            prev.filter((item) => item.movie_key !== movieKey),
          );
          return;
        }

        const { data, error: upsertErr } = await supabase
          .from("cinevani_user_movies")
          .upsert(
            {
              user_id: activeUser.id,
              movie_key: movieKey,
              imdb_id: movie.imdbId || null,
              title: movie.title,
              poster_url: movie.posterUrl,
              release_year: movie.releaseYear,
              rating: movie.ratingOutOf10,
              status: targetStatus,
              movie_data: movie,
            },
            { onConflict: "user_id,movie_key" },
          )
          .select()
          .single();

        if (upsertErr) {
          setWatchlistError(upsertErr.message);
          return;
        }

        if (data) {
          const saved = data as UserMovieRecord;
          setUserMovies((prev) => [
            saved,
            ...prev.filter((item) => item.movie_key !== movieKey),
          ]);
        }
      } finally {
        setSavingKey(null);
      }
    },
    [userMovies],
  );

  const handleSetWatchStatus = useCallback(
    (movie: MovieItem, targetStatus: WatchStatus) => {
      if (!user) {
        pendingActionRef.current = { movie, status: targetStatus };
        setAuthModalMode("login");
        setAuthPrompt(
          targetStatus === "want_to_watch"
            ? `Sign in or create a free CineVani account to add "${movie.title}" to your Want to Watch list.`
            : `Sign in or create a free CineVani account to mark "${movie.title}" as Already Watched.`,
        );
        setAuthModalOpen(true);
        return;
      }

      void persistWatchStatus(user, movie, targetStatus);
    },
    [persistWatchStatus, user],
  );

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
            message:
              payload?.error || `Request failed with status ${res.status}`,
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

    const supabase = getSupabaseBrowserClient();
    let subscription: { unsubscribe: () => void } | null = null;

    if (supabase) {
      void supabase.auth.getUser().then(({ data }) => {
        setUser(data.user ?? null);
        if (data.user) {
          void loadUserMovies(data.user.id);
        }
      });

      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        if (nextUser) {
          void loadUserMovies(nextUser.id);
        } else {
          setUserMovies([]);
        }
      });
      subscription = data.subscription;
    }

    return () => {
      controller.abort();
      subscription?.unsubscribe();
    };
  }, [loadUserMovies, runMoviesRequest]);

  const applyFilters = useCallback(
    (updater: MovieFilters | ((prev: MovieFilters) => MovieFilters)) => {
      setFilters((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (activeTab === "watchlist" || activeTab === "watched") {
          setActiveTab(next.mode);
        }
        fetchWithStateReset(next);
        return next;
      });
    },
    [activeTab, fetchWithStateReset],
  );

  const handleTabChange = (tab: SearchMode) => {
    setActiveTab(tab);
    if (tab === "discover" || tab === "recent" || tab === "title") {
      setFilters((prev) => {
        const next = { ...prev, mode: tab, page: 1 };
        fetchWithStateReset(next);
        return next;
      });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === "watchlist" || activeTab === "watched") {
      setFilters((prev) => ({ ...prev, query: searchInput }));
      return;
    }
    applyFilters((prev) => ({
      ...prev,
      query: searchInput,
      page: 1,
    }));
  };

  const handleRefreshLive = async () => {
    if (activeTab === "watchlist" || activeTab === "watched") {
      if (user) await loadUserMovies(user.id);
      return;
    }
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
    setActiveTab("discover");
    applyFilters(DEFAULT_FILTERS);
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setUserMovies([]);
  };

  const handleAuthSuccess = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    const authedUser = data.user ?? null;
    setUser(authedUser);
    if (authedUser) {
      await loadUserMovies(authedUser.id);
      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending) {
        await persistWatchStatus(authedUser, pending.movie, pending.status);
      }
    }
  };

  const watchStatusMap = useMemo(() => {
    const map = new Map<string, WatchStatus>();
    for (const item of userMovies) {
      map.set(item.movie_key, item.status);
    }
    return map;
  }, [userMovies]);

  const wantToWatchMovies = useMemo(
    () =>
      userMovies
        .filter((r) => r.status === "want_to_watch")
        .map((r) => r.movie_data),
    [userMovies],
  );

  const watchedMovies = useMemo(
    () =>
      userMovies
        .filter((r) => r.status === "watched")
        .map((r) => r.movie_data),
    [userMovies],
  );

  const isLibraryTab = activeTab === "watchlist" || activeTab === "watched";

  const displayedMovies = useMemo(() => {
    if (!isLibraryTab) return movies;
    const base =
      activeTab === "watchlist" ? wantToWatchMovies : watchedMovies;
    if (!searchInput.trim()) return base;
    const q = searchInput.trim().toLowerCase();
    return base.filter((m) =>
      `${m.title} ${m.originalTitle} ${m.overview}`.toLowerCase().includes(q),
    );
  }, [activeTab, isLibraryTab, movies, searchInput, wantToWatchMovies, watchedMovies]);

  const activeFilterChips = useMemo(() => {
    const chips: Array<{ label: string; onClear?: () => void }> = [];

    chips.push({
      label:
        filters.contentType === "all"
          ? "Movies & Web Series"
          : filters.contentType === "movie"
            ? "Movies Only"
            : "Web Series Only",
      onClear:
        filters.contentType !== "all"
          ? () => applyFilters((p) => ({ ...p, contentType: "all", page: 1 }))
          : undefined,
    });

    if (filters.cinemaScope === "south_indian") {
      const langLabel =
        filters.southIndianLang === "all"
          ? "South Indian (Tamil/Telugu/Malayalam/Kannada)"
          : `${SOUTH_INDIAN_LANGUAGES.find((l) => l.iso1 === filters.southIndianLang)?.label ?? filters.southIndianLang} Cinema`;
      chips.push({
        label: langLabel,
        onClear: () =>
          applyFilters((p) => ({
            ...p,
            cinemaScope: "all",
            southIndianLang: "all",
            hindiMode: "all",
            page: 1,
          })),
      });
    }

    if (filters.hindiMode === "custom") {
      chips.push({
        label: `Audio: ${filters.audioLanguage.toUpperCase()}`,
        onClear: () =>
          applyFilters((p) => ({
            ...p,
            hindiMode: p.cinemaScope === "south_indian" ? "dubbed" : "all",
            audioLanguage: "hin",
            page: 1,
          })),
      });
    } else if (filters.hindiMode === "original") {
      chips.push({
        label: "Hindi Original Only",
        onClear: () =>
          applyFilters((p) => ({ ...p, hindiMode: "all", page: 1 })),
      });
    } else if (filters.hindiMode === "dubbed") {
      chips.push({
        label: "Hindi Dubbed Only",
        onClear:
          filters.cinemaScope === "all"
            ? () => applyFilters((p) => ({ ...p, hindiMode: "all", page: 1 }))
            : undefined,
      });
    } else {
      chips.push({ label: "Hindi Original or Dubbed" });
    }

    const platformNames = filters.platforms
      .map((id) => ALL_PLATFORMS_MAP[id]?.name || id)
      .join(filters.platformMatchMode === "all" ? " + " : " / ");
    chips.push({ label: `Platforms: ${platformNames}` });

    chips.push({
      label:
        filters.regionMode === "any"
          ? `Regions: ${filters.selectedRegions.map((r) => r.toUpperCase()).join(", ")}`
          : `Region: ${filters.country.toUpperCase()}`,
    });

    chips.push({
      label: `IMDb ≥ ${filters.minRating.toFixed(1)}`,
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

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "Account";

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0C10] text-[#F4F1EA]">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#13151C]/95">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <CineVaniLogo />

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <form
              onSubmit={handleSearchSubmit}
              className="relative flex-1 sm:w-64"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8E]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  activeTab === "title"
                    ? "Search movie title & press Enter..."
                    : isLibraryTab
                      ? "Filter saved movies..."
                      : "Filter by keyword, actor, title..."
                }
                className="w-full rounded-lg border border-white/15 bg-[#0B0C10] py-2 pl-9 pr-3 text-xs text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              />
            </form>

            <div className="flex flex-wrap items-center gap-2">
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
                disabled={loading && !isLibraryTab}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C518] px-3.5 py-2 text-xs font-bold text-[#0B0C10] transition hover:bg-[#E0B414] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading && !isLibraryTab ? "animate-spin" : ""}`}
                />
                <span>Fetch Latest</span>
              </button>

              {user ? (
                <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#1B1E28] px-2.5 py-1.5 text-xs">
                  <span className="max-w-[120px] truncate font-medium text-[#F4F1EA]">
                    {displayName}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    title="Sign Out"
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[#A6ADBB] transition hover:bg-white/10 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMode("login");
                      setAuthPrompt(null);
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1B1E28] px-3 py-2 text-xs font-medium text-[#F4F1EA] transition hover:border-white/30"
                  >
                    <LogIn className="h-3.5 w-3.5 text-[#F5C518]" />
                    <span>Log In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMode("signup");
                      setAuthPrompt(null);
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C518]/40 bg-[#F5C518]/10 px-3 py-2 text-xs font-semibold text-[#F5C518] transition hover:bg-[#F5C518]/20"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Sign Up</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs + Live Sync Telemetry */}
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5 sm:px-6">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Browse mode"
          >
            {(
              [
                { id: "discover", label: "Discover Catalog", icon: Sparkles },
                { id: "recent", label: "Just Added (New)", icon: Flame },
                { id: "title", label: "Search by Title", icon: Search },
                {
                  id: "watchlist",
                  label: "Want to Watch",
                  icon: Bookmark,
                  count: wantToWatchMovies.length,
                },
                {
                  id: "watched",
                  label: "Already Watched",
                  icon: CheckCircle2,
                  count: watchedMovies.length,
                },
              ] as Array<{
                id: SearchMode;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
                count?: number;
              }>
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTabChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                    active
                      ? "bg-[#1B1E28] text-[#F4F1EA] ring-1 ring-white/20"
                      : "text-[#A6ADBB] hover:bg-white/5 hover:text-[#F4F1EA]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#F5C518]" />
                  <span>{tab.label}</span>
                  {typeof tab.count === "number" ? (
                    <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#F4F1EA]">
                      {tab.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums text-[#A6ADBB]">
            {formattedFetchTime && !isLibraryTab ? (
              <span>Live fetch: {formattedFetchTime}</span>
            ) : null}
            {meta && !isLibraryTab ? (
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
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 sm:px-6">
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
          {watchlistError ? (
            <div className="flex items-center justify-between rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              <span>Watchlist sync error: {watchlistError}</span>
              <button
                type="button"
                onClick={() => setWatchlistError(null)}
                className="font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          ) : null}

          {isLibraryTab ? (
            !user ? (
              <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-white/10 bg-[#13151C] px-6 py-16 text-center">
                <Bookmark className="h-10 w-10 text-[#F5C518]" />
                <div className="max-w-md">
                  <h2 className="text-base font-bold text-[#F4F1EA]">
                    {activeTab === "watchlist"
                      ? "Sign in to view your Want to Watch queue"
                      : "Sign in to view your Already Watched history"}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A6ADBB]">
                    Create a free CineVani account to save movies you want to watch, mark them watched when finished, and access your list from any browser.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMode("login");
                      setAuthPrompt(null);
                      setAuthModalOpen(true);
                    }}
                    className="rounded-lg bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0B0C10] hover:bg-[#E0B414]"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthModalMode("signup");
                      setAuthPrompt(null);
                      setAuthModalOpen(true);
                    }}
                    className="rounded-lg border border-white/15 px-4 py-2 text-xs font-semibold text-[#F4F1EA] hover:border-white/30"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            ) : displayedMovies.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#13151C] px-6 py-16 text-center">
                {activeTab === "watchlist" ? (
                  <Bookmark className="h-9 w-9 text-[#767E8E]" />
                ) : (
                  <CheckCircle2 className="h-9 w-9 text-[#767E8E]" />
                )}
                <div className="max-w-md">
                  <h2 className="text-base font-semibold text-[#F4F1EA]">
                    {activeTab === "watchlist"
                      ? "Your Want to Watch list is empty"
                      : "No Already Watched movies yet"}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#A6ADBB]">
                    {activeTab === "watchlist"
                      ? "Click Watchlist on any movie card in Discover to bookmark titles for later."
                      : "Click Mark Watched on any movie card or inside your watchlist to move it here."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleTabChange("discover")}
                  className="rounded-lg bg-[#F5C518] px-4 py-2 text-xs font-bold text-[#0B0C10] hover:bg-[#E0B414]"
                >
                  Browse Movies
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {displayedMovies.map((movie) => {
                  const key = movie.imdbId || movie.id;
                  return (
                    <MovieCard
                      key={key}
                      movie={movie}
                      watchStatus={watchStatusMap.get(key)}
                      savingStatus={savingKey === key}
                      onSelect={setSelectedMovie}
                      onSetWatchStatus={handleSetWatchStatus}
                    />
                  );
                })}
              </div>
            )
          ) : (
            <>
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
                        <p className="mt-1 text-sm text-[#A6ADBB]">
                          {error.message}
                        </p>
                      </div>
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
                      No matching movies or web series found in this batch
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#A6ADBB]">
                      Try broadening your genres, lowering the IMDb minimum rating, scanning the next page, or switching to a specific region like India (IN).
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
                    {movies.map((movie) => {
                      const key = movie.imdbId || movie.id;
                      return (
                        <MovieCard
                          key={key}
                          movie={movie}
                          watchStatus={watchStatusMap.get(key)}
                          savingStatus={savingKey === key}
                          onSelect={setSelectedMovie}
                          onSetWatchStatus={handleSetWatchStatus}
                        />
                      );
                    })}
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
                          <span>Load More Titles</span>
                        )}
                      </button>
                    </div>
                  ) : null}
                </>
              ) : null}
            </>
          )}
        </section>
      </main>

      {/* Branded Footer */}
      <footer className="border-t border-white/10 bg-[#13151C]/70 py-5">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-3 px-4 text-xs text-[#767E8E] sm:flex-row sm:items-center sm:px-6">
          <CineVaniLogo size="sm" showTagline={false} />
          <p>
            CineVani · Live OTT catalog powered by Streaming Availability API with IMDb links and Supabase Watchlist sync.
          </p>
        </div>
      </footer>

      <MovieDetailModal
        movie={selectedMovie}
        watchStatus={
          selectedMovie
            ? watchStatusMap.get(selectedMovie.imdbId || selectedMovie.id)
            : undefined
        }
        onSetWatchStatus={handleSetWatchStatus}
        onClose={() => setSelectedMovie(null)}
      />

      <AuthModal
        key={`${authModalMode}-${String(authModalOpen)}`}
        open={authModalOpen}
        initialMode={authModalMode}
        promptMessage={authPrompt}
        onClose={() => {
          pendingActionRef.current = null;
          setAuthModalOpen(false);
        }}
        onSuccess={() => void handleAuthSuccess()}
      />
    </div>
  );
}
