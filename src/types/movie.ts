export type SearchMode = "discover" | "recent" | "title";

export type HindiLanguageMode = "all" | "original" | "dubbed";

export type PlatformFilter = "either" | "netflix" | "prime" | "both";

export type AccessTypeFilter = "all" | "subscription";

export type SortOption =
  | "popularity_1year"
  | "popularity_alltime"
  | "rating"
  | "release_date"
  | "original_title";

export type SortDirection = "desc" | "asc";

export interface MovieFilters {
  mode: SearchMode;
  hindiMode: HindiLanguageMode;
  platform: PlatformFilter;
  accessType: AccessTypeFilter;
  regionMode: "any" | "single";
  selectedRegions: string[]; // used when regionMode === "any"
  country: string; // used when regionMode === "single"
  minRating: number; // 0 to 10 (converted to 0-100 for Streaming Availability API)
  genres: string[];
  yearMin?: number;
  yearMax?: number;
  query: string;
  orderBy: SortOption;
  orderDirection: SortDirection;
  page: number;
}

export interface StreamingOffer {
  countryCode: string;
  serviceId: "netflix" | "prime";
  serviceName: string;
  type: string; // subscription | rent | buy | addon | free
  addonName?: string;
  link: string;
  videoLink?: string;
  quality?: string;
  audios: string[]; // ISO 639-2 language codes e.g. "hin", "eng"
  subtitles: string[];
  hasHindiAudio: boolean;
  priceFormatted?: string;
  expiresSoon: boolean;
  expiresOn?: number;
  availableSince?: number;
}

export type HindiMatchType = "original" | "dubbed" | "original_and_dubbed";

export interface MovieItem {
  id: string;
  imdbId: string;
  imdbUrl: string;
  tmdbId: string;
  title: string;
  originalTitle: string;
  overview: string;
  releaseYear: number | null;
  runtime: number | null;
  ratingOutOf10: number; // 0.0 - 10.0
  rawRating: number; // 0 - 100
  genres: Array<{ id: string; name: string }>;
  directors: string[];
  cast: string[];
  posterUrl: string | null;
  backdropUrl: string | null;
  hindiMatchType: HindiMatchType;
  matchedRegions: string[];
  platforms: Array<"netflix" | "prime">;
  offers: StreamingOffer[];
  changeTimestamp?: number;
}

export interface MoviesApiResponse {
  movies: MovieItem[];
  meta: {
    fetchedAt: string;
    mode: SearchMode;
    queriedRegions: string[];
    apiRequestsMade: number;
    hasMore: boolean;
    nextCursors?: Record<string, string>;
    totalBeforePagination?: number;
    note?: string;
  };
}

export interface MetaApiResponse {
  configured: boolean;
  keyType: "rapidapi" | "motn" | "none";
  countries: Array<{ code: string; name: string; supportsNetflix: boolean; supportsPrime: boolean }>;
  genres: Array<{ id: string; name: string }>;
  error?: string;
}
