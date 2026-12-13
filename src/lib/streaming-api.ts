import * as streamingAvailability from "streaming-availability";
import type { Change, Show, StreamingOption } from "streaming-availability";
import {
  ALL_PLATFORMS_MAP,
  CURATED_COUNTRIES,
  DEFAULT_ANY_REGIONS,
  DEFAULT_GENRES,
  SOUTH_INDIAN_LANGUAGES,
} from "@/lib/constants";
import type {
  AccessTypeFilter,
  HindiMatchType,
  MetaApiResponse,
  MovieFilters,
  MovieItem,
  MoviesApiResponse,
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

function getClient(): {
  client: streamingAvailability.Client;
  keyType: "rapidapi" | "motn";
} {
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

function resolveApiShowType(
  contentType: MovieFilters["contentType"],
): streamingAvailability.ShowType | undefined {
  if (contentType === "movie") return streamingAvailability.ShowType.Movie;
  if (contentType === "series") return streamingAvailability.ShowType.Series;
  return undefined;
}

function isHindiCode(code?: string): boolean {
  if (!code) return false;
  const normalized = code.trim().toLowerCase();
  return normalized === "hin" || normalized === "hi";
}

function offerMatchesAudio(offer: StreamingOffer, audioCode: string): boolean {
  const target = audioCode.trim().toLowerCase();
  if (target === "any") return true;
  if (target === "hin" || target === "hi") return offer.hasHindiAudio;
  return offer.audios.some((a) => a.toLowerCase() === target);
}

function buildCatalogs(
  platforms: string[],
  accessType: AccessTypeFilter,
): string[] {
  const selected = platforms.length > 0 ? platforms : ["netflix", "prime"];
  return selected.map((id) => {
    if (accessType === "subscription" && id === "prime") {
      return "prime.subscription";
    }
    return id;
  });
}

function normalizeOffer(
  option: StreamingOption,
  countryCode: string,
  allowedPlatforms: Set<string>,
): StreamingOffer | null {
  const serviceId = option.service?.id?.toLowerCase();
  if (!serviceId || !allowedPlatforms.has(serviceId)) {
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
    serviceName:
      ALL_PLATFORMS_MAP[serviceId]?.name || option.service.name || serviceId,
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
  platforms: string[],
  accessType: AccessTypeFilter,
): StreamingOffer[] {
  const allowed = new Set(
    (platforms.length > 0 ? platforms : ["netflix", "prime"]).map((p) =>
      p.toLowerCase(),
    ),
  );

  const countryOptions =
    show.streamingOptions?.[countryCode.toLowerCase()] ??
    show.streamingOptions?.[countryCode.toUpperCase()] ??
    [];

  const normalized: StreamingOffer[] = [];
  for (const option of countryOptions) {
    const offer = normalizeOffer(option, countryCode, allowed);
    if (!offer) continue;

    if (accessType === "subscription" && offer.type !== "subscription") {
      continue;
    }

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
  if (
    existing === "south_indian_hindi_dub" ||
    incoming === "south_indian_hindi_dub"
  ) {
    return "south_indian_hindi_dub";
  }
  if (existing === "other_language" || incoming === "other_language") {
    return existing === "other_language" ? incoming : existing;
  }
  return "original_and_dubbed";
}

function mergeShowIntoMap(
  movieMap: Map<string, MovieItem>,
  show: Show,
  countryCode: string,
  offers: StreamingOffer[],
  matchType: HindiMatchType,
  options?: { changeTimestamp?: number; originTag?: string },
): void {
  if (offers.length === 0) return;

  const dedupeKey = show.imdbId || show.id;
  const existing = movieMap.get(dedupeKey);
  const regionUpper = countryCode.toUpperCase();

  if (!existing) {
    const platforms = Array.from(new Set(offers.map((o) => o.serviceId)));
    const imdbId = show.imdbId || "";
    const isSeries = show.showType === "series";
    movieMap.set(dedupeKey, {
      id: show.id,
      showType: isSeries ? "series" : "movie",
      imdbId,
      imdbUrl: imdbId
        ? `https://www.imdb.com/title/${imdbId}/`
        : `https://www.imdb.com/find/?q=${encodeURIComponent(show.title)}`,
      tmdbId: show.tmdbId || "",
      title: show.title,
      originalTitle: show.originalTitle || show.title,
      overview: show.overview || "",
      releaseYear: show.releaseYear ?? show.firstAirYear ?? null,
      firstAirYear: show.firstAirYear ?? null,
      lastAirYear: show.lastAirYear ?? null,
      seasonCount: show.seasonCount ?? null,
      episodeCount: show.episodeCount ?? null,
      runtime: show.runtime ?? null,
      ratingOutOf10: Number(((show.rating ?? 0) / 10).toFixed(1)),
      rawRating: show.rating ?? 0,
      genres: (show.genres ?? []).map((g) => ({ id: g.id, name: g.name })),
      directors: show.directors ?? [],
      creators: show.creators ?? [],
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
      originTag: options?.originTag,
      matchedRegions: [regionUpper],
      platforms,
      offers,
      changeTimestamp: options?.changeTimestamp,
    });
    return;
  }

  existing.hindiMatchType = resolveMatchType(existing.hindiMatchType, matchType);
  if (!existing.originTag && options?.originTag) {
    existing.originTag = options.originTag;
  }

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
    options?.changeTimestamp &&
    (!existing.changeTimestamp ||
      options.changeTimestamp > existing.changeTimestamp)
  ) {
    existing.changeTimestamp = options.changeTimestamp;
  }
}

function finalizeMovieList(
  movieMap: Map<string, MovieItem>,
  filters: MovieFilters,
): MovieItem[] {
  const minRawRating = Math.round(filters.minRating * 10);
  const selectedPlatforms =
    filters.platforms.length > 0 ? filters.platforms : ["netflix", "prime"];

  const items = Array.from(movieMap.values()).filter((movie) => {
    if (movie.rawRating < minRawRating) return false;

    if (filters.platformMatchMode === "all" && selectedPlatforms.length > 1) {
      const hasAll = selectedPlatforms.every((p) => movie.platforms.includes(p));
      if (!hasAll) return false;
    }

    if (filters.genres.length > 0) {
      const movieGenreIds = new Set(movie.genres.map((g) => g.id.toLowerCase()));
      const matchesAny = filters.genres.some((g) =>
        movieGenreIds.has(g.toLowerCase()),
      );
      if (!matchesAny) return false;
    }

    if (
      filters.yearMin &&
      movie.releaseYear &&
      movie.releaseYear < filters.yearMin
    ) {
      return false;
    }
    if (
      filters.yearMax &&
      movie.releaseYear &&
      movie.releaseYear > filters.yearMax
    ) {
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
        return (
          a.title.localeCompare(b.title) *
          (filters.orderDirection === "asc" ? 1 : -1)
        );
      default:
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
  return cleaned.length > 0
    ? Array.from(new Set(cleaned)).slice(0, 6)
    : [...DEFAULT_ANY_REGIONS];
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
        "Streaming Availability API rate limit reached (429). Narrow to a single region or single language to reduce request volume.",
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

  const message =
    error instanceof Error ? error.message : "Unknown upstream error";
  throw new StreamingApiError(message, 502, "UPSTREAM_ERROR");
}

async function fetchSouthIndianMovies(
  client: streamingAvailability.Client,
  filters: MovieFilters,
  regions: string[],
  cursors: Record<string, string>,
): Promise<MoviesApiResponse> {
  const catalogs = buildCatalogs(filters.platforms, filters.accessType);
  const ratingMin = Math.max(0, Math.min(100, Math.round(filters.minRating * 10)));
  const movieMap = new Map<string, MovieItem>();
  const nextCursors: Record<string, string> = {};
  let apiRequestsMade = 0;
  let hasMore = false;

  const targetLangs =
    filters.southIndianLang === "all"
      ? SOUTH_INDIAN_LANGUAGES
      : SOUTH_INDIAN_LANGUAGES.filter((l) => l.iso1 === filters.southIndianLang);

  // If user stays in default Hindi Dubbed mode, require Hindi audio track.
  // If user switches audioLanguage to "any" or another language, respect that choice.
  const requiredAudio =
    filters.hindiMode === "custom" ? filters.audioLanguage : "hin";

  const baseParams = {
    catalogs,
    showType: resolveApiShowType(filters.contentType),
    seriesGranularity: "show" as const,
    genres: filters.genres.length > 0 ? filters.genres : undefined,
    genresRelation: filters.genres.length > 1 ? ("or" as const) : undefined,
    yearMin: filters.yearMin,
    yearMax: filters.yearMax,
    ratingMin,
    keyword: filters.query.trim() || undefined,
    orderBy: filters.orderBy,
    orderDirection: filters.orderDirection,
  };

  // Cap regions to 3 when sweeping all 4 South Indian languages simultaneously to conserve quota
  const sweepRegions =
    targetLangs.length > 1 && regions.length > 3
      ? regions.slice(0, 3)
      : regions;

  const tasks = sweepRegions.flatMap((country) =>
    targetLangs.map(async (lang) => {
      const cursorKey = `south:${lang.iso1}:${country}`;
      apiRequestsMade += 1;
      const res = await client.showsApi.searchShowsByFilters({
        ...baseParams,
        country,
        showOriginalLanguage: lang.iso1,
        cursor: cursors[cursorKey],
      });
      return { country, lang, cursorKey, res };
    }),
  );

  const results = await Promise.all(tasks);

  for (const { country, lang, cursorKey, res } of results) {
    if (res.hasMore && res.nextCursor) {
      hasMore = true;
      nextCursors[cursorKey] = res.nextCursor;
    }

    for (const show of res.shows) {
      const offers = extractMatchingOffers(
        show,
        country,
        filters.platforms,
        filters.accessType,
      );

      const audioMatchedOffers =
        requiredAudio === "any"
          ? offers
          : offers.filter((o) => offerMatchesAudio(o, requiredAudio));

      if (audioMatchedOffers.length === 0) continue;

      const matchType: HindiMatchType = isHindiCode(requiredAudio)
        ? "south_indian_hindi_dub"
        : "other_language";

      mergeShowIntoMap(movieMap, show, country, offers, matchType, {
        originTag: lang.label,
      });
    }
  }

  const movies = finalizeMovieList(movieMap, filters);

  return {
    movies,
    meta: {
      fetchedAt: new Date().toISOString(),
      mode: "discover",
      queriedRegions: sweepRegions.map((r) => r.toUpperCase()),
      apiRequestsMade,
      hasMore,
      nextCursors: Object.keys(nextCursors).length > 0 ? nextCursors : undefined,
      note:
        requiredAudio === "hin"
          ? `Showing South Indian cinema (${targetLangs.map((l) => l.label).join(", ")}) filtered strictly to Hindi-dubbed streaming tracks.`
          : `Showing South Indian cinema (${targetLangs.map((l) => l.label).join(", ")}) with audio filter: ${requiredAudio.toUpperCase()}.`,
    },
  };
}

async function fetchDiscoverMovies(
  client: streamingAvailability.Client,
  filters: MovieFilters,
  regions: string[],
  cursors: Record<string, string>,
): Promise<MoviesApiResponse> {
  if (filters.cinemaScope === "south_indian") {
    return fetchSouthIndianMovies(client, filters, regions, cursors);
  }

  const catalogs = buildCatalogs(filters.platforms, filters.accessType);
  const ratingMin = Math.max(0, Math.min(100, Math.round(filters.minRating * 10)));
  const movieMap = new Map<string, MovieItem>();
  const nextCursors: Record<string, string> = {};
  let apiRequestsMade = 0;
  let hasMore = false;

  const baseParams = {
    catalogs,
    showType: resolveApiShowType(filters.contentType),
    seriesGranularity: "show" as const,
    genres: filters.genres.length > 0 ? filters.genres : undefined,
    genresRelation: filters.genres.length > 1 ? ("or" as const) : undefined,
    yearMin: filters.yearMin,
    yearMax: filters.yearMax,
    ratingMin,
    keyword: filters.query.trim() || undefined,
    orderBy: filters.orderBy,
    orderDirection: filters.orderDirection,
  };

  if (filters.hindiMode === "custom") {
    const targetAudio = filters.audioLanguage || "any";
    const results = await Promise.all(
      regions.map(async (country) => {
        const cursorKey = `lang:${targetAudio}:${country}`;
        apiRequestsMade += 1;
        const res = await client.showsApi.searchShowsByFilters({
          ...baseParams,
          country,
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
          filters.platforms,
          filters.accessType,
        );
        const matchingOffers =
          targetAudio === "any"
            ? offers
            : offers.filter((o) => offerMatchesAudio(o, targetAudio));
        if (matchingOffers.length === 0) continue;

        const matchType: HindiMatchType = isHindiCode(targetAudio)
          ? "dubbed"
          : "other_language";
        mergeShowIntoMap(movieMap, show, country, offers, matchType);
      }
    }
  } else if (filters.hindiMode === "original") {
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
          filters.platforms,
          filters.accessType,
        );
        mergeShowIntoMap(movieMap, show, country, offers, "original", {
          originTag: "Hindi",
        });
      }
    }
  } else if (filters.hindiMode === "all") {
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
          filters.platforms,
          filters.accessType,
        );
        if (offers.length > 0) {
          originalKeys.add(show.imdbId || show.id);
        }
        mergeShowIntoMap(movieMap, show, item.country, offers, "original", {
          originTag: "Hindi",
        });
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
          filters.platforms,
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
    // dubbed only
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
              filters.platforms,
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
          ? "Sweeping major streaming markets. Narrow to a single country for deeper pagination and lower API quota usage."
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
  const catalogs = buildCatalogs(filters.platforms, filters.accessType);
  const movieMap = new Map<string, MovieItem>();
  const nextCursors: Record<string, string> = {};
  let apiRequestsMade = 0;
  let hasMore = false;

  const targetAudio =
    filters.hindiMode === "custom" ? filters.audioLanguage : "hin";

  const results = await Promise.all(
    regions.map(async (country) => {
      const cursorKey = `chg:${country}`;
      apiRequestsMade += 1;
      const res = await client.changesApi.getChanges({
        country,
        changeType: streamingAvailability.ChangeType.New,
        itemType: streamingAvailability.ItemType.Show,
        showType: resolveApiShowType(filters.contentType),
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
        filters.platforms,
        filters.accessType,
      );
      const audioMatches =
        targetAudio === "any"
          ? offers.length > 0
          : offers.some((o) => offerMatchesAudio(o, targetAudio));
      if (!audioMatches) continue;

      const change = changeMap.get(show.id);
      const matchType: HindiMatchType = isHindiCode(targetAudio)
        ? filters.hindiMode === "original"
          ? "original"
          : "dubbed"
        : "other_language";

      mergeShowIntoMap(movieMap, show, country, offers, matchType, {
        changeTimestamp: change?.timestamp,
      });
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
      note: "Showing newest catalog additions across your selected platforms and language filter.",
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
        note: "Enter a movie title to search across your selected streaming platforms.",
      },
    };
  }

  const movieMap = new Map<string, MovieItem>();
  let apiRequestsMade = 0;

  const targetAudio =
    filters.hindiMode === "custom" ? filters.audioLanguage : "hin";

  const results = await Promise.all(
    regions.map(async (country) => {
      apiRequestsMade += 1;
      const shows = await client.showsApi.searchShowsByTitle({
        title,
        country,
        showType: resolveApiShowType(filters.contentType),
        seriesGranularity: "show",
      });
      return { country, shows };
    }),
  );

  for (const { country, shows } of results) {
    for (const show of shows) {
      const offers = extractMatchingOffers(
        show,
        country,
        filters.platforms,
        filters.accessType,
      );
      const matchingOffers =
        targetAudio === "any"
          ? offers
          : offers.filter((o) => offerMatchesAudio(o, targetAudio));
      if (matchingOffers.length === 0) continue;

      const matchType: HindiMatchType = isHindiCode(targetAudio)
        ? "original_and_dubbed"
        : "other_language";
      mergeShowIntoMap(movieMap, show, country, offers, matchType);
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
      note: "Title search filters results to your selected streaming platforms, audio language, and minimum IMDb rating.",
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
      .map((c) => ({
        code: c.countryCode.toLowerCase(),
        name: c.name,
      }))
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
