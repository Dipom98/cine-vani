export type SearchMode = "discover" | "recent" | "title" | "watchlist" | "watched";

export type ContentTypeFilter = "all" | "movie" | "series";

export type CinemaScope = "all" | "south_indian";

export type SouthIndianLanguage = "all" | "ta" | "te" | "ml" | "kn";

export type HindiLanguageMode = "all" | "original" | "dubbed" | "custom";

export type PlatformMatchMode = "any" | "all";

export type AccessTypeFilter = "all" | "subscription";

export type SortOption =
  | "popularity_1year"
  | "popularity_alltime"
  | "rating"
  | "release_date"
  | "original_title";

export type SortDirection = "desc" | "asc";

export interface MovieFilters {
  mode: "discover" | "recent" | "title";
  contentType: ContentTypeFilter;
  cinemaScope: CinemaScope;
  southIndianLang: SouthIndianLanguage;
  hindiMode: HindiLanguageMode;
  audioLanguage: string; // "hin" default, "any", or ISO 639-2 code e.g. "tam", "tel", "mal", "kan", "eng"
  platforms: string[]; // defaults to ["netflix", "prime"]
  platformMatchMode: PlatformMatchMode;
  accessType: AccessTypeFilter;
  regionMode: "any" | "single";
  selectedRegions: string[];
  country: string;
  minRating: number; // 0 to 10 (IMDb / aggregate scale)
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
  serviceId: string;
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

export type HindiMatchType =
  | "original"
  | "dubbed"
  | "original_and_dubbed"
  | "south_indian_hindi_dub"
  | "other_language";

export interface MovieItem {
  id: string;
  showType?: "movie" | "series";
  firstAirYear?: number | null;
  lastAirYear?: number | null;
  seasonCount?: number | null;
  episodeCount?: number | null;
  creators?: string[];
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
  originTag?: string; // e.g. "Tamil", "Telugu", "Malayalam", "Kannada", "Hindi"
  matchedRegions: string[];
  platforms: string[];
  offers: StreamingOffer[];
  changeTimestamp?: number;
}

export interface MoviesApiResponse {
  movies: MovieItem[];
  meta: {
    fetchedAt: string;
    mode: "discover" | "recent" | "title";
    queriedRegions: string[];
    apiRequestsMade: number;
    hasMore: boolean;
    nextCursors?: Record<string, string>;
    note?: string;
  };
}

export interface MetaApiResponse {
  configured: boolean;
  keyType: "rapidapi" | "motn" | "none";
  countries: Array<{ code: string; name: string }>;
  genres: Array<{ id: string; name: string }>;
  error?: string;
}

export type WatchStatus = "want_to_watch" | "watched";

export interface UserMovieRecord {
  id: string;
  user_id: string;
  movie_key: string;
  imdb_id: string | null;
  title: string;
  poster_url: string | null;
  release_year: number | null;
  rating: number | null;
  status: WatchStatus;
  movie_data: MovieItem;
  created_at: string;
  updated_at: string;
}
