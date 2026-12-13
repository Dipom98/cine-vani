import type { MovieFilters } from "@/types/movie";

export const DEFAULT_ANY_REGIONS = ["in", "us", "gb", "ae"] as const;

export const PRIMARY_PLATFORMS = [
  { id: "netflix", name: "Netflix", accent: "#E50914", textClass: "text-[#F87171]", bgClass: "border-[#E50914]/35 bg-[#E50914]/12" },
  { id: "prime", name: "Amazon Prime Video", shortName: "Prime Video", accent: "#00A8E1", textClass: "text-[#38BDF8]", bgClass: "border-[#00A8E1]/35 bg-[#00A8E1]/12" },
] as const;

export const OTHER_PLATFORMS = [
  { id: "hotstar", name: "JioHotstar", accent: "#1D4ED8", textClass: "text-blue-300", bgClass: "border-blue-500/35 bg-blue-500/12" },
  { id: "zee5", name: "ZEE5", accent: "#9333EA", textClass: "text-purple-300", bgClass: "border-purple-500/35 bg-purple-500/12" },
  { id: "sonyliv", name: "SonyLIV", accent: "#EA580C", textClass: "text-orange-300", bgClass: "border-orange-500/35 bg-orange-500/12" },
  { id: "apple", name: "Apple TV", accent: "#9CA3AF", textClass: "text-zinc-200", bgClass: "border-zinc-400/35 bg-zinc-400/10" },
  { id: "disney", name: "Disney+", accent: "#0284C7", textClass: "text-sky-300", bgClass: "border-sky-500/35 bg-sky-500/12" },
  { id: "hbo", name: "HBO Max", accent: "#4F46E5", textClass: "text-indigo-300", bgClass: "border-indigo-500/35 bg-indigo-500/12" },
  { id: "hulu", name: "Hulu", accent: "#10B981", textClass: "text-emerald-300", bgClass: "border-emerald-500/35 bg-emerald-500/12" },
  { id: "mubi", name: "MUBI", accent: "#64748B", textClass: "text-slate-300", bgClass: "border-slate-400/35 bg-slate-400/12" },
] as const;

export const ALL_PLATFORMS_MAP: Record<
  string,
  { name: string; textClass: string; bgClass: string }
> = {
  netflix: {
    name: "Netflix",
    textClass: "text-[#F87171]",
    bgClass: "border-[#E50914]/35 bg-[#E50914]/12",
  },
  prime: {
    name: "Prime Video",
    textClass: "text-[#38BDF8]",
    bgClass: "border-[#00A8E1]/35 bg-[#00A8E1]/12",
  },
  hotstar: {
    name: "JioHotstar",
    textClass: "text-blue-300",
    bgClass: "border-blue-500/35 bg-blue-500/12",
  },
  zee5: {
    name: "ZEE5",
    textClass: "text-purple-300",
    bgClass: "border-purple-500/35 bg-purple-500/12",
  },
  sonyliv: {
    name: "SonyLIV",
    textClass: "text-orange-300",
    bgClass: "border-orange-500/35 bg-orange-500/12",
  },
  apple: {
    name: "Apple TV",
    textClass: "text-zinc-200",
    bgClass: "border-zinc-400/35 bg-zinc-400/10",
  },
  disney: {
    name: "Disney+",
    textClass: "text-sky-300",
    bgClass: "border-sky-500/35 bg-sky-500/12",
  },
  hbo: {
    name: "HBO Max",
    textClass: "text-indigo-300",
    bgClass: "border-indigo-500/35 bg-indigo-500/12",
  },
  hulu: {
    name: "Hulu",
    textClass: "text-emerald-300",
    bgClass: "border-emerald-500/35 bg-emerald-500/12",
  },
  mubi: {
    name: "MUBI",
    textClass: "text-slate-300",
    bgClass: "border-slate-400/35 bg-slate-400/12",
  },
};

export const SOUTH_INDIAN_LANGUAGES: Array<{
  iso1: "ta" | "te" | "ml" | "kn";
  iso2: string;
  label: string;
}> = [
  { iso1: "ta", iso2: "tam", label: "Tamil" },
  { iso1: "te", iso2: "tel", label: "Telugu" },
  { iso1: "ml", iso2: "mal", label: "Malayalam" },
  { iso1: "kn", iso2: "kan", label: "Kannada" },
];

export const AUDIO_LANGUAGE_OPTIONS: Array<{ code: string; label: string }> = [
  { code: "hin", label: "Hindi Audio / Dubbed (Default)" },
  { code: "any", label: "Any Audio Language" },
  { code: "eng", label: "English" },
  { code: "tam", label: "Tamil" },
  { code: "tel", label: "Telugu" },
  { code: "mal", label: "Malayalam" },
  { code: "kan", label: "Kannada" },
  { code: "ben", label: "Bengali" },
  { code: "mar", label: "Marathi" },
  { code: "pan", label: "Punjabi" },
  { code: "kor", label: "Korean" },
  { code: "jpn", label: "Japanese" },
  { code: "spa", label: "Spanish" },
  { code: "fre", label: "French" },
];

export const CURATED_COUNTRIES: Array<{ code: string; name: string }> = [
  { code: "in", name: "India" },
  { code: "us", name: "United States" },
  { code: "gb", name: "United Kingdom" },
  { code: "ae", name: "United Arab Emirates" },
  { code: "ca", name: "Canada" },
  { code: "au", name: "Australia" },
  { code: "sg", name: "Singapore" },
  { code: "de", name: "Germany" },
  { code: "fr", name: "France" },
  { code: "jp", name: "Japan" },
  { code: "nl", name: "Netherlands" },
  { code: "se", name: "Sweden" },
  { code: "br", name: "Brazil" },
  { code: "mx", name: "Mexico" },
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
  contentType: "all",
  cinemaScope: "all",
  southIndianLang: "all",
  hindiMode: "all",
  audioLanguage: "hin",
  platforms: ["netflix", "prime"],
  platformMatchMode: "any",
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
  ta: "Tamil",
  tel: "Telugu",
  te: "Telugu",
  mal: "Malayalam",
  ml: "Malayalam",
  kan: "Kannada",
  kn: "Kannada",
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
