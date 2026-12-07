import type { MovieFilters } from "@/types/movie";

export const DEFAULT_ANY_REGIONS = ["in", "us", "gb", "ae"] as const;

export const CURATED_COUNTRIES: Array<{
  code: string;
  name: string;
  supportsNetflix: boolean;
  supportsPrime: boolean;
}> = [
  { code: "in", name: "India", supportsNetflix: true, supportsPrime: true },
  { code: "us", name: "United States", supportsNetflix: true, supportsPrime: true },
  { code: "gb", name: "United Kingdom", supportsNetflix: true, supportsPrime: true },
  { code: "ae", name: "United Arab Emirates", supportsNetflix: true, supportsPrime: true },
  { code: "ca", name: "Canada", supportsNetflix: true, supportsPrime: true },
  { code: "au", name: "Australia", supportsNetflix: true, supportsPrime: true },
  { code: "sg", name: "Singapore", supportsNetflix: true, supportsPrime: true },
  { code: "de", name: "Germany", supportsNetflix: true, supportsPrime: true },
  { code: "fr", name: "France", supportsNetflix: true, supportsPrime: true },
  { code: "jp", name: "Japan", supportsNetflix: true, supportsPrime: true },
  { code: "nl", name: "Netherlands", supportsNetflix: true, supportsPrime: true },
  { code: "se", name: "Sweden", supportsNetflix: true, supportsPrime: true },
  { code: "br", name: "Brazil", supportsNetflix: true, supportsPrime: true },
  { code: "mx", name: "Mexico", supportsNetflix: true, supportsPrime: true },
];

export const DEFAULT_GENRES: Array<{ id: string; name: string }> = [
  { id: "action", name: "Action" },
  { id: "adventure", name: "Adventure" },
  { id: "animation", name: "Animation" },
  { id: "comedy", name: "Comedy" },
  { id: "crime", name: "Crime" },
  { id: "documentary", name: "Documentary" },
  { id: "drama", name: "Drama" },
  { id: "family", name: "Family" },
  { id: "fantasy", name: "Fantasy" },
  { id: "history", name: "History" },
  { id: "horror", name: "Horror" },
  { id: "music", name: "Music" },
  { id: "mystery", name: "Mystery" },
  { id: "romance", name: "Romance" },
  { id: "scifi", name: "Sci-Fi" },
  { id: "thriller", name: "Thriller" },
  { id: "war", name: "War" },
];

export const DEFAULT_FILTERS: MovieFilters = {
  mode: "discover",
  hindiMode: "all",
  platform: "either",
  accessType: "all",
  regionMode: "any",
  selectedRegions: [...DEFAULT_ANY_REGIONS],
  country: "in",
  minRating: 6,
  genres: [],
  yearMin: undefined,
  yearMax: undefined,
  query: "",
  orderBy: "popularity_1year",
  orderDirection: "desc",
  page: 1,
};

export const LANGUAGE_LABELS: Record<string, string> = {
  hin: "Hindi",
  hi: "Hindi",
  eng: "English",
  en: "English",
  tam: "Tamil",
  tel: "Telugu",
  mal: "Malayalam",
  kan: "Kannada",
  ben: "Bengali",
  mar: "Marathi",
  pan: "Punjabi",
  kor: "Korean",
  jpn: "Japanese",
  spa: "Spanish",
  fre: "French",
  fra: "French",
  ger: "German",
  deu: "German",
  ara: "Arabic",
};
