import { connection, type NextRequest, NextResponse } from "next/server";
import { DEFAULT_FILTERS } from "@/lib/constants";
import { fetchMoviesFromApi, StreamingApiError } from "@/lib/streaming-api";
import type {
  AccessTypeFilter,
  CinemaScope,
  ContentTypeFilter,
  HindiLanguageMode,
  MovieFilters,
  PlatformMatchMode,
  SortDirection,
  SortOption,
  SouthIndianLanguage,
} from "@/types/movie";

const VALID_MODES = new Set<MovieFilters["mode"]>(["discover", "recent", "title"]);
const VALID_CONTENT_TYPES = new Set<ContentTypeFilter>(["all", "movie", "series"]);
const VALID_SCOPES = new Set<CinemaScope>(["all", "south_indian"]);
const VALID_SOUTH_LANGS = new Set<SouthIndianLanguage>([
  "all",
  "ta",
  "te",
  "ml",
  "kn",
]);
const VALID_HINDI_MODES = new Set<HindiLanguageMode>([
  "all",
  "original",
  "dubbed",
  "custom",
]);
const VALID_PLATFORM_MATCH = new Set<PlatformMatchMode>(["any", "all"]);
const VALID_ACCESS = new Set<AccessTypeFilter>(["all", "subscription"]);
const VALID_SORT = new Set<SortOption>([
  "popularity_1year",
  "popularity_alltime",
  "rating",
  "release_date",
  "original_title",
]);
const VALID_DIRS = new Set<SortDirection>(["asc", "desc"]);

function parseNumberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseFilters(searchParams: URLSearchParams): {
  filters: MovieFilters;
  cursors: Record<string, string>;
} {
  const modeParam = searchParams.get("mode") as MovieFilters["mode"] | null;
  const contentTypeParam = searchParams.get("contentType") as ContentTypeFilter | null;
  const scopeParam = searchParams.get("cinemaScope") as CinemaScope | null;
  const southLangParam = searchParams.get(
    "southIndianLang",
  ) as SouthIndianLanguage | null;
  const hindiParam = searchParams.get("hindiMode") as HindiLanguageMode | null;
  const platformMatchParam = searchParams.get(
    "platformMatchMode",
  ) as PlatformMatchMode | null;
  const accessParam = searchParams.get("accessType") as AccessTypeFilter | null;
  const regionModeParam = searchParams.get("regionMode");
  const orderByParam = searchParams.get("orderBy") as SortOption | null;
  const orderDirParam = searchParams.get("orderDirection") as SortDirection | null;

  const platforms = (searchParams.get("platforms") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const selectedRegions = (searchParams.get("selectedRegions") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const genres = (searchParams.get("genres") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const minRatingRaw = parseNumberParam(searchParams.get("minRating"));
  const minRating =
    minRatingRaw !== undefined
      ? Math.max(0, Math.min(10, minRatingRaw))
      : DEFAULT_FILTERS.minRating;

  const yearMin = parseNumberParam(searchParams.get("yearMin"));
  const yearMax = parseNumberParam(searchParams.get("yearMax"));

  let cursors: Record<string, string> = {};
  const cursorsRaw = searchParams.get("cursors");
  if (cursorsRaw) {
    try {
      const parsed = JSON.parse(cursorsRaw);
      if (parsed && typeof parsed === "object") {
        cursors = Object.fromEntries(
          Object.entries(parsed).filter(
            (entry): entry is [string, string] =>
              typeof entry[0] === "string" && typeof entry[1] === "string",
          ),
        );
      }
    } catch {
      cursors = {};
    }
  }

  const filters: MovieFilters = {
    mode:
      modeParam && VALID_MODES.has(modeParam) ? modeParam : DEFAULT_FILTERS.mode,
    contentType:
      contentTypeParam && VALID_CONTENT_TYPES.has(contentTypeParam)
        ? contentTypeParam
        : DEFAULT_FILTERS.contentType,
    cinemaScope:
      scopeParam && VALID_SCOPES.has(scopeParam)
        ? scopeParam
        : DEFAULT_FILTERS.cinemaScope,
    southIndianLang:
      southLangParam && VALID_SOUTH_LANGS.has(southLangParam)
        ? southLangParam
        : DEFAULT_FILTERS.southIndianLang,
    hindiMode:
      hindiParam && VALID_HINDI_MODES.has(hindiParam)
        ? hindiParam
        : DEFAULT_FILTERS.hindiMode,
    audioLanguage: (
      searchParams.get("audioLanguage") || DEFAULT_FILTERS.audioLanguage
    ).toLowerCase(),
    platforms:
      platforms.length > 0 ? platforms : [...DEFAULT_FILTERS.platforms],
    platformMatchMode:
      platformMatchParam && VALID_PLATFORM_MATCH.has(platformMatchParam)
        ? platformMatchParam
        : DEFAULT_FILTERS.platformMatchMode,
    accessType:
      accessParam && VALID_ACCESS.has(accessParam)
        ? accessParam
        : DEFAULT_FILTERS.accessType,
    regionMode: regionModeParam === "single" ? "single" : "any",
    selectedRegions:
      selectedRegions.length > 0
        ? selectedRegions
        : [...DEFAULT_FILTERS.selectedRegions],
    country: (searchParams.get("country") || DEFAULT_FILTERS.country).toLowerCase(),
    minRating,
    genres,
    yearMin,
    yearMax,
    query: searchParams.get("query") ?? "",
    orderBy:
      orderByParam && VALID_SORT.has(orderByParam)
        ? orderByParam
        : DEFAULT_FILTERS.orderBy,
    orderDirection:
      orderDirParam && VALID_DIRS.has(orderDirParam)
        ? orderDirParam
        : DEFAULT_FILTERS.orderDirection,
    page: Math.max(1, parseNumberParam(searchParams.get("page")) ?? 1),
  };

  return { filters, cursors };
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    const { filters, cursors } = parseFilters(request.nextUrl.searchParams);
    const data = await fetchMoviesFromApi(filters, cursors);

    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    if (error instanceof StreamingApiError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
        },
        {
          status: error.status,
          headers: { "Cache-Control": "no-store, max-age=0" },
        },
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to fetch movies";
    return NextResponse.json(
      { error: message, code: "INTERNAL_ERROR" },
      {
        status: 500,
        headers: { "Cache-Control": "no-store, max-age=0" },
      },
    );
  }
}
