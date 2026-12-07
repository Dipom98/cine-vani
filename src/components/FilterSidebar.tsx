"use client";

import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { CURATED_COUNTRIES, DEFAULT_FILTERS } from "@/lib/constants";
import type {
  AccessTypeFilter,
  HindiLanguageMode,
  MovieFilters,
  PlatformFilter,
  SortOption,
} from "@/types/movie";

interface FilterSidebarProps {
  filters: MovieFilters;
  genres: Array<{ id: string; name: string }>;
  countries: Array<{
    code: string;
    name: string;
    supportsNetflix: boolean;
    supportsPrime: boolean;
  }>;
  onChange: (next: MovieFilters) => void;
  onReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const REGION_PRESETS = [
  { code: "in", label: "IN · India" },
  { code: "us", label: "US · USA" },
  { code: "gb", label: "GB · UK" },
  { code: "ae", label: "AE · UAE" },
  { code: "ca", label: "CA · Canada" },
  { code: "au", label: "AU · Australia" },
  { code: "sg", label: "SG · Singapore" },
  { code: "de", label: "DE · Germany" },
];

export function FilterSidebar({
  filters,
  genres,
  countries,
  onChange,
  onReset,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const toggleGenre = (genreId: string) => {
    const exists = filters.genres.includes(genreId);
    const nextGenres = exists
      ? filters.genres.filter((g) => g !== genreId)
      : [...filters.genres, genreId];
    onChange({ ...filters, genres: nextGenres, page: 1 });
  };

  const toggleRegionPreset = (code: string) => {
    const exists = filters.selectedRegions.includes(code);
    if (exists && filters.selectedRegions.length === 1) {
      return; // keep at least 1 active region in multi-region mode
    }
    const nextRegions = exists
      ? filters.selectedRegions.filter((r) => r !== code)
      : [...filters.selectedRegions, code].slice(0, 6);
    onChange({ ...filters, selectedRegions: nextRegions, page: 1 });
  };

  const countryList = countries.length > 0 ? countries : CURATED_COUNTRIES;

  const content = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
          <SlidersHorizontal className="h-4 w-4 text-[#F5C518]" />
          <span>Filters</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1 text-xs font-medium text-[#A6ADBB] transition hover:border-white/25 hover:text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close filters"
            className="rounded-md p-1 text-[#A6ADBB] hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hindi Language Mode */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-[#A6ADBB]">
          Hindi Language
        </legend>
        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              { value: "all", label: "Hindi Original or Dubbed" },
              { value: "original", label: "Hindi Original Only" },
              { value: "dubbed", label: "Hindi Dubbed Only" },
            ] as Array<{ value: HindiLanguageMode; label: string }>
          ).map((item) => {
            const active = filters.hindiMode === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, hindiMode: item.value, page: 1 })
                }
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  active
                    ? "border-[#F97316]/60 bg-[#F97316]/15 text-[#F4F1EA]"
                    : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:border-white/20 hover:text-[#F4F1EA]"
                }`}
              >
                <span>{item.label}</span>
                {active ? (
                  <span className="h-2 w-2 rounded-full bg-[#F97316]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Streaming Platform */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-[#A6ADBB]">
          Streaming Platform
        </legend>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { value: "either", label: "Netflix or Prime" },
              { value: "netflix", label: "Netflix Only" },
              { value: "prime", label: "Prime Only" },
              { value: "both", label: "On Both" },
            ] as Array<{ value: PlatformFilter; label: string }>
          ).map((item) => {
            const active = filters.platform === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, platform: item.value, page: 1 })
                }
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  active
                    ? "border-[#F5C518]/60 bg-[#F5C518]/15 text-[#F4F1EA]"
                    : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:border-white/20 hover:text-[#F4F1EA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Access Type */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-[#A6ADBB]">
          Availability Type
        </legend>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { value: "all", label: "Sub / Rent / Buy" },
              { value: "subscription", label: "Subscription Only" },
            ] as Array<{ value: AccessTypeFilter; label: string }>
          ).map((item) => {
            const active = filters.accessType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, accessType: item.value, page: 1 })
                }
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  active
                    ? "border-white/40 bg-white/10 text-[#F4F1EA]"
                    : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:border-white/20 hover:text-[#F4F1EA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Region Selection */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#A6ADBB]">Region</span>
          <div className="inline-flex rounded-md border border-white/10 bg-[#0B0C10] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() =>
                onChange({ ...filters, regionMode: "any", page: 1 })
              }
              className={`rounded px-2 py-0.5 font-medium transition ${
                filters.regionMode === "any"
                  ? "bg-[#1B1E28] text-[#F4F1EA]"
                  : "text-[#767E8E] hover:text-[#F4F1EA]"
              }`}
            >
              Any Region
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({ ...filters, regionMode: "single", page: 1 })
              }
              className={`rounded px-2 py-0.5 font-medium transition ${
                filters.regionMode === "single"
                  ? "bg-[#1B1E28] text-[#F4F1EA]"
                  : "text-[#767E8E] hover:text-[#F4F1EA]"
              }`}
            >
              Single Country
            </button>
          </div>
        </div>

        {filters.regionMode === "any" ? (
          <div className="flex flex-col gap-2">
            <p className="text-[11px] leading-relaxed text-[#767E8E]">
              Sweeps up to 6 selected streaming markets in parallel and merges availability.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REGION_PRESETS.map((preset) => {
                const active = filters.selectedRegions.includes(preset.code);
                return (
                  <button
                    key={preset.code}
                    type="button"
                    onClick={() => toggleRegionPreset(preset.code)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                      active
                        ? "border-[#00A8E1]/60 bg-[#00A8E1]/15 text-[#F4F1EA]"
                        : "border-white/10 bg-[#1B1E28]/50 text-[#A6ADBB] hover:border-white/25"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="sr-only">Country</span>
            <select
              value={filters.country}
              onChange={(e) =>
                onChange({ ...filters, country: e.target.value, page: 1 })
              }
              className="w-full rounded-lg border border-white/15 bg-[#0B0C10] px-3 py-2 text-xs text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
            >
              {countryList.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code.toUpperCase()})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Minimum Rating */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="min-rating-slider"
            className="text-xs font-semibold text-[#A6ADBB]"
          >
            Minimum Rating
          </label>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#F5C518]">
            {filters.minRating.toFixed(1)} / 10
          </span>
        </div>
        <input
          id="min-rating-slider"
          type="range"
          min={0}
          max={9.5}
          step={0.5}
          value={filters.minRating}
          onChange={(e) =>
            onChange({
              ...filters,
              minRating: Number(e.target.value),
              page: 1,
            })
          }
          className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#272B38] accent-[#F5C518]"
        />
        <div className="flex justify-between font-mono text-[10px] tabular-nums text-[#767E8E]">
          <span>0.0</span>
          <span>6.0 (Default)</span>
          <span>9.5</span>
        </div>
      </div>

      {/* Release Year Range */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-[#A6ADBB]">
          Release Year
        </span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={1920}
            max={2030}
            placeholder="From (e.g. 2010)"
            value={filters.yearMin ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                yearMin: e.target.value ? Number(e.target.value) : undefined,
                page: 1,
              })
            }
            className="w-full rounded-lg border border-white/15 bg-[#0B0C10] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          />
          <input
            type="number"
            min={1920}
            max={2030}
            placeholder="To (e.g. 2026)"
            value={filters.yearMax ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                yearMax: e.target.value ? Number(e.target.value) : undefined,
                page: 1,
              })
            }
            className="w-full rounded-lg border border-white/15 bg-[#0B0C10] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          />
        </div>
      </div>

      {/* Sort Order */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="sort-order-select"
          className="text-xs font-semibold text-[#A6ADBB]"
        >
          Sort Results
        </label>
        <div className="flex gap-2">
          <select
            id="sort-order-select"
            value={filters.orderBy}
            onChange={(e) =>
              onChange({
                ...filters,
                orderBy: e.target.value as SortOption,
                page: 1,
              })
            }
            className="w-full rounded-lg border border-white/15 bg-[#0B0C10] px-2.5 py-1.5 text-xs text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <option value="popularity_1year">Trending (1 Year)</option>
            <option value="popularity_alltime">Most Popular (All-Time)</option>
            <option value="rating">Highest Rated</option>
            <option value="release_date">Release Year</option>
            <option value="original_title">Title</option>
          </select>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                orderDirection:
                  filters.orderDirection === "desc" ? "asc" : "desc",
                page: 1,
              })
            }
            title="Toggle sort direction"
            className="shrink-0 rounded-lg border border-white/15 bg-[#0B0C10] px-2.5 py-1.5 font-mono text-xs font-medium text-[#F4F1EA] hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            {filters.orderDirection === "desc" ? "DESC" : "ASC"}
          </button>
        </div>
      </div>

      {/* Genres */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#A6ADBB]">Genres</span>
          {filters.genres.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange({ ...filters, genres: [], page: 1 })}
              className="text-[11px] text-[#F5C518] hover:underline"
            >
              Clear ({filters.genres.length})
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {genres.map((genre) => {
            const active = filters.genres.includes(genre.id);
            return (
              <button
                key={genre.id}
                type="button"
                onClick={() => toggleGenre(genre.id)}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  active
                    ? "border-[#F5C518]/60 bg-[#F5C518]/15 text-[#F4F1EA]"
                    : "border-white/10 bg-[#1B1E28]/50 text-[#A6ADBB] hover:border-white/25 hover:text-[#F4F1EA]"
                }`}
              >
                {genre.name}
              </button>
            );
          })}
        </div>
      </div>

      {JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS) ? (
        <p className="text-[11px] text-[#767E8E]">
          Filters trigger live fresh fetches directly from Streaming Availability API.
        </p>
      ) : null}
    </div>
  );

  return (
    <>
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto rounded-xl border border-white/10 bg-[#13151C] p-4">
          {content}
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Movie filters">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full w-80 max-w-[85vw] overflow-y-auto border-r border-white/15 bg-[#13151C] p-4">
            {content}
          </div>
        </div>
      ) : null}
    </>
  );
}
