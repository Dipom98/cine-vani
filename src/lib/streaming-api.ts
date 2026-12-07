import * as streamingAvailability from "streaming-availability";
import type {
  Change,
  Show,
  StreamingOption,
} from "streaming-availability";
import {
  CURATED_COUNTRIES,
  DEFAULT_ANY_REGIONS,
  DEFAULT_GENRES,
} from "@/lib/constants";
import type {
  AccessTypeFilter,
  HindiMatchType,
  MetaApiResponse,
  MovieFilters,
  MovieItem,
  MoviesApiResponse,
  PlatformFilter,
  StreamingOffer,
} from "@/types/movie";

export class StreamingApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "UPSTREAM_ERROR") {
    super(message);
    this.name = "StreamingApiError";
    this.status = status;
    this.code = code;
  }
}

function getApiKey(): string | null {
  const raw = process.env.STREAMING_AVAILABILITY_API_KEY?.trim();
  return raw && raw.length > 0 ? raw : null;
}

function getClient(): { client: streamingAvailability.Client; keyType: "rapidapi" | "motn" } {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new StreamingApiError(
      "STREAMING_AVAILABILITY_API_KEY is not configured in .env.local.",
      401,
      "API_KEY_MISSING",
    );
  }

  const keyType = apiKey.startsWith("motn-key-") ? "motn" : "rapidapi";
  const noStoreFetch: typeof fetch = (input, init) =>
    fetch(input, { ...init, cache: "no-store" });

  const client = new streamingAvailability.Client(
    new streamingAvailability.Configuration({
      apiKey,
      fetchApi: noStoreFetch,
    }),
  );

  return { client, keyType };
}

function isHindiCode(code?: string): boolean {
  if (!code) return false;
  const normalized = code.trim().toLowerCase();
  return normalized === "hin" || normalized === "hi";
}

function buildCatalogs(
  platform: PlatformFilter,
  accessType: AccessTypeFilter,
): string[] {
  const primeCatalog =
    accessType === "subscription" ? "prime.subscription" : "prime";

  switch (platform) {
    case "netflix":
      return ["netflix"];
    case "prime":
      return [primeCatalog];
    case "both":
    case "either":
    default:
      return ["netflix", primeCatalog];
  }
}

function normalizeOffer(
  option: StreamingOption,
  countryCode: string,
): StreamingOffer | null {
  const serviceId = option.service?.id?.toLowerCase();
  if (serviceId !== "netflix" && serviceId !== "prime") {
    return null;
  }

  const audios = (option.audios ?? [])
    .map((audio) => audio.language?.toLowerCase())
    .filter((lang): lang is string => Boolean(lang));

  const subtitles = (option.subtitles ?? [])
    .map((sub) => sub.locale?.language?.toLowerCase())
    .filter((lang): lang is string => Boolean(lang));

  return {
    countryCode: countryCode.toUpperCase(),
    serviceId,
    serviceName: option.service.name || (serviceId === "netflix" ? "Netflix" : "Prime Video"),
    type: option.type,
    addonName: option.addon?.name,
    link: option.link,
    videoLink: option.videoLink,
    quality: option.quality,
    audios: Array.from(new Set(audios)),
    subtitles: Array.from(new Set(subtitles)),
    hasHindiAudio: audios.some((code) => isHindiCode(code)),
    priceFormatted: option.price?.formatted,
    expiresSoon: Boolean(option.expiresSoon),
    expiresOn: option.expiresOn,
    availableSince: option.availableSince,
  };
}

function extractMatchingOffers(
  show: Show,
  countryCode: string,
  platform: PlatformFilter,
  accessType: AccessTypeFilter,
): StreamingOffer[] {
  const countryOptions =
    show.streamingOptions?.[countryCode.toLowerCase()] ??
    show.streamingOptions?.[countryCode.toUpperCase()] ??
    [];

  const normalized: StreamingOffer[] = [];
  for (const option of countryOptions) {
    const offer = normalizeOffer(option, countryCode);
    if (!offer) continue;

    if (accessType === "subscription" && offer.type !== "subscription") {
      continue;
    }

    if (platform === "netflix" && offer.serviceId !== "netflix") continue;
    if (platform === "prime" && offer.serviceId !== "prime") continue;

    normalized.push(offer);
  }

  return normalized;
}

function resolveMatchType(
  existing: HindiMatchType | undefined,
  incoming: HindiMatchType,
): HindiMatchType {
  if (!existing) return incoming;
  if (existing === incoming) return existing;
  return "original_and_dubbed";
}

function mergeShowIntoMap(
  movieMap: Map<string, MovieItem>,
  show: Show,
  countryCode: string,
  offers: StreamingOffer[],
  matchType: HindiMatchType,
  changeTimestamp?: number,
): void {
  if (offers.length === 0) return;

  const dedupeKey = show.imdbId || show.id;
  const existing = movieMap.get(dedupeKey);
  const regionUpper = countryCode.toUpperCase();

  if (!existing) {
    const platforms = Array.from(new Set(offers.map((o) => o.serviceId)));
    const imdbId = show.imdbId || "";
    movieMap.set(dedupeKey, {
      id: show.id,
      imdbId,
      imdbUrl: imdbId
        ? `https://www.imdb.com/title/${imdbId}/`
        : `https://www.imdb.com/find/?q=${encodeURIComponent(show.title)}`,
      tmdbId: show.tmdbId || "",
      title: show.title,
      originalTitle: show.originalTitle || show.title,
      overview: show.overview || "",
      releaseYear: show.releaseYear ?? null,
      runtime: show.runtime ?? null,
      ratingOutOf10: Number(((show.rating ?? 0) / 10).toFixed(1)),
      rawRating: show.rating ?? 0,
      genres: (show.genres ?? []).map((g) => ({ id: g.id, name: g.name })),
      directors: show.directors ?? [],
      cast: show.cast ?? [],
      posterUrl:
        show.imageSet?.verticalPoster?.w480 ??
        show.imageSet?.verticalPoster?.w360 ??
        show.imageSet?.verticalPoster?.w240 ??
        null,
      backdropUrl:
        show.imageSet?.horizontalBackdrop?.w1080 ??
        show.imageSet?.horizontalPoster?.w720 ??
        null,
      hindiMatchType: matchType,
      matchedRegions: [regionUpper],
      platforms,
      offers,
      changeTimestamp,
    });
    return;
  }

  existing.hindiMatchType = resolveMatchType(existing.hindiMatchType, matchType);

  if (!existing.matchedRegions.includes(regionUpper)) {
    existing.matchedRegions.push(regionUpper);
  }

  for (const offer of offers) {
    const duplicateOffer = existing.offers.some(
      (o) =>
        o.countryCode === offer.countryCode &&
        o.serviceId === offer.serviceId &&
        o.type === offer.type &&
        o.link === offer.link,
    );
    if (!duplicateOffer) {
      existing.offers.push(offer);
    }
    if (!existing.platforms.includes(offer.serviceId)) {
      existing.platforms.push(offer.serviceId);
    }
  }

  if (
    changeTimestamp &&
    (!existing.changeTimestamp || changeTimestamp > existing.changeTimestamp)
  ) {
    existing.changeTimestamp = changeTimestamp;
  }
}

function finalizeMovieList(
  movieMap: Map<string, MovieItem>,
  filters: MovieFilters,
): MovieItem[] {
  const minRawRating = Math.round(filters.minRating * 10);
  const items = Array.from(movieMap.values()).filter((movie) => {
    if (movie.rawRating < minRawRating) return false;

    if (filters.platform === "both") {
      const hasNetflix = movie.platforms.includes("netflix");
      const hasPrime = movie.platforms.includes("prime");
      if (!hasNetflix || !hasPrime) return false;
    }

    if (filters.genres.length > 0) {
      const movieGenreIds = new Set(movie.genres.map((g) => g.id.toLowerCase()));
      const matchesAllOrAny = filters.genres.some((g) =>
        movieGenreIds.has(g.toLowerCase()),
      );
      if (!matchesAllOrAny) return false;
    }

    if (filters.yearMin && movie.releaseYear && movie.releaseYear < filters.yearMin) {
      return false;
    }
    if (filters.yearMax && movie.releaseYear && movie.releaseYear > filters.yearMax) {
      return false;
    }

    if (filters.query.trim() && filters.mode !== "title") {
      const q = filters.query.trim().toLowerCase();
      const hay = `${movie.title} ${movie.originalTitle} ${movie.overview} ${movie.cast.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const dir = filters.orderDirection === "asc" ? 1 : -1;

  items.sort((a, b) => {
    if (filters.mode === "recent") {
      const tsDiff = (a.changeTimestamp ?? 0) - (b.changeTimestamp ?? 0);
      if (tsDiff !== 0) return tsDiff * dir;
    }

    switch (filters.orderBy) {
      case "rating":
        return (a.rawRating - b.rawRating) * dir;
      case "release_date":
        return ((a.releaseYear ?? 0) - (b.releaseYear ?? 0)) * dir;
      case "original_title":
        return a.title.localeCompare(b.title) * (filters.orderDirection === "asc" ? 1 : -1);
      default:
        // Preserve upstream popularity ordering when equal, boost multi-platform/higher rating slightly
        return (a.rawRating - b.rawRating) * dir;
    }
  });

  return items;
}

function resolveTargetRegions(filters: MovieFilters): string[] {
  if (filters.regionMode === "single") {
    return [filters.country.toLowerCase() || "in"];
  }
  const cleaned = filters.selectedRegions
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
  return cleaned.length > 0 ? Array.from(new Set(cleaned)).slice(0, 6) : [...DEFAULT_ANY_REGIONS];
}

function handleUpstreamError(error: unknown): never {
  if (error instanceof StreamingApiError) {
    throw error;
  }

  if (
    error &&
    typeof error === "object" &&
    "response" in error &&
    (error as { response?: Response }).response
  ) {
    const resp = (error as { response: Response }).response;
    if (resp.status === 401 || resp.status === 403) {
      throw new StreamingApiError(
        "Streaming Availability API rejected the key (401/403). Check STREAMING_AVAILABILITY_API_KEY in .env.local.",
        resp.status,
        "API_KEY_INVALID",
      );
    }
    if (resp.status === 429) {
      throw new StreamingApiError(
        "Streaming Availability API rate limit reached (429). Try selecting a single region or wait for your quota refresh.",
        429,
        "RATE_LIMITED",
      );
    }
    throw new StreamingApiError(
      `Streaming Availability API returned HTTP ${resp.status}.`,
      resp.status,
      "UPSTREAM_HTTP_ERROR",
    );
  }

  const message = error instanceof Error ? error.message : "Unknown upstream error";
  throw new StreamingApiError(message, 502, "UPSTREAM_ERROR");
}

async function fetchDiscoverMovies(
  client: streamingAvailability.Client,
  filters: MovieFilters,
  regions: string[],
  cursors: Record<string, string>,
): Promise<MoviesApiResponse> {
  const catalogs = buildCatalogs(filters.platform, filters.accessType);
  const ratingMin = Math.max(0, Math.min(100, Math.round(filters.minRating * 10)));
  const movieMap = new Map<string, MovieItem>();
  const nextCursors: Record<string, string> = {};
  let apiRequestsMade = 0;
  let hasMore = false;

  const baseParams = {
    catalogs,
    showType: streamingAvailability.ShowType.Movie,
    genres: filters.genres.length > 0 ? filters.genres : undefined,
    genresRelation: filters.genres.length > 1 ? ("or" as const) : undefined,
    yearMin: filters.yearMin,
    yearMax: filters.yearMax,
    ratingMin,
    keyword: filters.query.trim() || undefined,
    orderBy: filters.orderBy,
    orderDirection: filters.orderDirection,
  };

  if (filters.hindiMode === "original") {
    const results = await Promise.all(
      regions.map(async (country) => {
        const cursorKey = `orig:${country}`;
        apiRequestsMade += 1;
        const res = await client.showsApi.searchShowsByFilters({
          ...baseParams,
          country,
          showOriginalLanguage: "hi",
          cursor: cursors[cursorKey],
        });
        return { country, cursorKey, res };
      }),
    );

    for (const { country, cursorKey, res } of results) {
      if (res.hasMore && res.nextCursor) {
        hasMore = true;
        nextCursors[cursorKey] = res.nextCursor;
      }
      for (const show of res.shows) {
        const offers = extractMatchingOffers(
          show,
          country,
          filters.platform,
          filters.accessType,
        );
        mergeShowIntoMap(movieMap, show, country, offers, "original");
      }
    }
  } else if (filters.hindiMode === "all") {
    // Run both: Hindi-original query + general catalog scan for Hindi-dubbed audio tracks
    const tasks = regions.flatMap((country) => [
      (async () => {
        const cursorKey = `orig:${country}`;
        apiRequestsMade += 1;
        const res = await client.showsApi.searchShowsByFilters({
          ...baseParams,
          country,
          showOriginalLanguage: "hi",
          cursor: cursors[cursorKey],
        });
        return { kind: "orig" as const, country, cursorKey, res };
      })(),
      (async () => {
        const cursorKey = `dub:${country}`;
        apiRequestsMade += 1;
        const res = await client.showsApi.searchShowsByFilters({
          ...baseParams,
          country,
          cursor: cursors[cursorKey],
        });
        return { kind: "dub" as const, country, cursorKey, res };
      })(),
    ]);

    const results = await Promise.all(tasks);

    const originalKeys = new Set<string>();

    // Process original Hindi first so Hindi originals retain accurate classification
    for (const item of results) {
      if (item.kind !== "orig") continue;
      if (item.res.hasMore && item.res.nextCursor) {
        hasMore = true;
        nextCursors[item.cursorKey] = item.res.nextCursor;
      }
      for (const show of item.res.shows) {
        const offers = extractMatchingOffers(
          show,
          item.country,
          filters.platform,
          filters.accessType,
        );
        if (offers.length > 0) {
          originalKeys.add(show.imdbId || show.id);
        }
        mergeShowIntoMap(movieMap, show, item.country, offers, "original");
      }
    }

    for (const item of results) {
      if (item.kind !== "dub") continue;
      if (item.res.hasMore && item.res.nextCursor) {
        hasMore = true;
        nextCursors[item.cursorKey] = item.res.nextCursor;
      }
      for (const show of item.res.shows) {
        const offers = extractMatchingOffers(
          show,
          item.country,
          filters.platform,
          filters.accessType,
        );
        const hindiOffers = offers.filter((o) => o.hasHindiAudio);
        if (hindiOffers.length === 0) continue;

        const key = show.imdbId || show.id;
        const matchType: HindiMatchType = originalKeys.has(key)
          ? "original"
          : "dubbed";
        mergeShowIntoMap(movieMap, show, item.country, offers, matchType);
      }
    }
  } else {
    // dubbed only: scan up to 2 pages per region (capped to conserve API quota)
    // and exclude Hindi-original titles discovered in the Hindi-original page
    const originalIdSets = new Map<string, Set<string>>();

    await Promise.all(
      regions.map(async (country) => {
        const origIds = new Set<string>();
        apiRequestsMade += 1;
        const origRes = await client.showsApi.searchShowsByFilters({
          ...baseParams,
          country,
          showOriginalLanguage: "hi",
        });
        for (const s of origRes.shows) {
          origIds.add(s.imdbId || s.id);
        }
        originalIdSets.set(country, origIds);

        let currentCursor = cursors[`dub:${country}`];
        const maxScanPages = regions.length === 1 ? 2 : 1;

        for (let pageIdx = 0; pageIdx < maxScanPages; pageIdx += 1) {
          apiRequestsMade += 1;
          const dubRes = await client.showsApi.searchShowsByFilters({
            ...baseParams,
            country,
            cursor: currentCursor,
          });

          for (const show of dubRes.shows) {
            const key = show.imdbId || show.id;
            if (origIds.has(key)) continue;

            const offers = extractMatchingOffers(
              show,
              country,
              filters.platform,
              filters.accessType,
            );
            const hasHindiDub = offers.some((o) => o.hasHindiAudio);
            if (!hasHindiDub) continue;

            mergeShowIntoMap(movieMap, show, country, offers, "dubbed");
          }

          if (dubRes.hasMore && dubRes.nextCursor) {
            currentCursor = dubRes.nextCursor;
            hasMore = true;
            nextCursors[`dub:${country}`] = dubRes.nextCursor;
          } else {
            delete nextCursors[`dub:${country}`];
            break;
          }
        }
      }),
    );
  }

  const movies = finalizeMovieList(movieMap, filters);

  return {
    movies,
    meta: {
      fetchedAt: new Date().toISOString(),
      mode: "discover",
      queriedRegions: regions.map((r) => r.toUpperCase()),
      apiRequestsMade,
      hasMore,
      nextCursors: Object.keys(nextCursors).length > 0 ? nextCursors : undefined,
      note:
        filters.regionMode === "any"
          ? "Sweeping major Hindi streaming markets. Narrow to a single country for deeper pagination and lower API quota usage."
          : undefined,
    },
  };
}

async function fetchRecentMovies(
  client: streamingAvailability.Client,
  filters: MovieFilters,
  regions: string[],
  cursors: Record<string, string>,
): Promise<MoviesApiResponse> {
  const catalogs = buildCatalogs(filters.platform, filters.accessType);
  const movieMap = new Map<string, MovieItem>();
  const nextCursors: Record<string, string> = {};
  let apiRequestsMade = 0;
  let hasMore = false;

  const results = await Promise.all(
    regions.map(async (country) => {
      const cursorKey = `chg:${country}`;
      apiRequestsMade += 1;
      const res = await client.changesApi.getChanges({
        country,
        changeType: streamingAvailability.ChangeType.New,
        itemType: streamingAvailability.ItemType.Show,
        showType: streamingAvailability.ShowType.Movie,
        catalogs,
        orderDirection: "desc",
        cursor: cursors[cursorKey],
      });
      return { country, cursorKey, res };
    }),
  );

  for (const { country, cursorKey, res } of results) {
    if (res.hasMore && res.nextCursor) {
      hasMore = true;
      nextCursors[cursorKey] = res.nextCursor;
    }

    const changeMap = new Map<string, Change>();
    for (const change of res.changes) {
      if (!changeMap.has(change.showId)) {
        changeMap.set(change.showId, change);
      }
    }

    for (const show of Object.values(res.shows ?? {})) {
      const offers = extractMatchingOffers(
        show,
        country,
        filters.platform,
        filters.accessType,
      );
      const hasHindiAudio = offers.some((o) => o.hasHindiAudio);
      if (!hasHindiAudio) continue;

      const change = changeMap.get(show.id);
      const matchType: HindiMatchType =
        filters.hindiMode === "original" ? "original" : "dubbed";
      mergeShowIntoMap(
        movieMap,
        show,
        country,
        offers,
        matchType,
        change?.timestamp,
      );
    }
  }

  const movies = finalizeMovieList(movieMap, filters);

  return {
    movies,
    meta: {
      fetchedAt: new Date().toISOString(),
      mode: "recent",
      queriedRegions: regions.map((r) => r.toUpperCase()),
      apiRequestsMade,
      hasMore,
      nextCursors: Object.keys(nextCursors).length > 0 ? nextCursors : undefined,
      note: "Showing newest Netflix & Prime Video catalog additions with verified Hindi audio tracks.",
    },
  };
}

async function fetchTitleSearchMovies(
  client: streamingAvailability.Client,
  filters: MovieFilters,
  regions: string[],
): Promise<MoviesApiResponse> {
  const title = filters.query.trim();
  if (!title) {
    return {
      movies: [],
      meta: {
        fetchedAt: new Date().toISOString(),
        mode: "title",
        queriedRegions: regions.map((r) => r.toUpperCase()),
        apiRequestsMade: 0,
        hasMore: false,
        note: "Enter a movie title to search across Netflix & Amazon Prime Video.",
      },
    };
  }

  const movieMap = new Map<string, MovieItem>();
  let apiRequestsMade = 0;

  const results = await Promise.all(
    regions.map(async (country) => {
      apiRequestsMade += 1;
      const shows = await client.showsApi.searchShowsByTitle({
        title,
        country,
        showType: streamingAvailability.ShowType.Movie,
      });
      return { country, shows };
    }),
  );

  for (const { country, shows } of results) {
    for (const show of shows) {
      const offers = extractMatchingOffers(
        show,
        country,
        filters.platform,
        filters.accessType,
      );
      const hindiOffers = offers.filter((o) => o.hasHindiAudio);
      if (hindiOffers.length === 0) continue;

      mergeShowIntoMap(movieMap, show, country, offers, "original_and_dubbed");
    }
  }

  const movies = finalizeMovieList(movieMap, filters);

  return {
    movies,
    meta: {
      fetchedAt: new Date().toISOString(),
      mode: "title",
      queriedRegions: regions.map((r) => r.toUpperCase()),
      apiRequestsMade,
      hasMore: false,
      note: "Title search filters results to Netflix / Prime Video availability with Hindi audio and your minimum rating.",
    },
  };
}

export async function fetchMoviesFromApi(
  filters: MovieFilters,
  cursors: Record<string, string> = {},
): Promise<MoviesApiResponse> {
  try {
    const { client } = getClient();
    const regions = resolveTargetRegions(filters);

    if (filters.mode === "title") {
      return await fetchTitleSearchMovies(client, filters, regions);
    }

    if (filters.mode === "recent") {
      return await fetchRecentMovies(client, filters, regions, cursors);
    }

    return await fetchDiscoverMovies(client, filters, regions, cursors);
  } catch (error) {
    handleUpstreamError(error);
  }
}

export async function fetchMetadata(): Promise<MetaApiResponse> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      configured: false,
      keyType: "none",
      countries: CURATED_COUNTRIES,
      genres: DEFAULT_GENRES,
    };
  }

  try {
    const { client, keyType } = getClient();
    const [countriesMap, genresList] = await Promise.all([
      client.countriesApi.getCountries(),
      client.genresApi.getGenres(),
    ]);

    const countries = Object.values(countriesMap)
      .map((c) => {
        const serviceIds = new Set(c.services.map((s) => s.id.toLowerCase()));
        return {
          code: c.countryCode.toLowerCase(),
          name: c.name,
          supportsNetflix: serviceIds.has("netflix"),
          supportsPrime: serviceIds.has("prime"),
        };
      })
      .filter((c) => c.supportsNetflix || c.supportsPrime)
      .sort((a, b) => a.name.localeCompare(b.name));

    const genres = genresList
      .map((g) => ({ id: g.id, name: g.name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      configured: true,
      keyType,
      countries: countries.length > 0 ? countries : CURATED_COUNTRIES,
      genres: genres.length > 0 ? genres : DEFAULT_GENRES,
    };
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Failed to fetch API metadata";
    return {
      configured: true,
      keyType: apiKey.startsWith("motn-key-") ? "motn" : "rapidapi",
      countries: CURATED_COUNTRIES,
      genres: DEFAULT_GENRES,
      error: msg,
    };
  }
}
