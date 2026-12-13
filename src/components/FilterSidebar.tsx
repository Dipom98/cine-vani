"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  AUDIO_LANGUAGE_OPTIONS,
  CURATED_COUNTRIES,
  DEFAULT_FILTERS,
  OTHER_PLATFORMS,
  PRIMARY_PLATFORMS,
  SOUTH_INDIAN_LANGUAGES,
} from "@/lib/constants";
import type {
  AccessTypeFilter,
  CinemaScope,
  ContentTypeFilter,
  HindiLanguageMode,
  MovieFilters,
  PlatformMatchMode,
  SortOption,
  SouthIndianLanguage,
} from "@/types/movie";

interface FilterSidebarProps {
  filters: MovieFilters;
  genres: Array<{ id: string; name: string }>;
  countries: Array<{ code: string; name: string }>;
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

const RATING_PRESETS = [
  { label: "Any", value: 0 },
  { label: "6.0+", value: 6 },
  { label: "7.0+", value: 7 },
  { label: "7.5+", value: 7.5 },
  { label: "8.0+", value: 8 },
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
  const [showOtherPlatforms, setShowOtherPlatforms] = useState(
    filters.platforms.some((p) => p !== "netflix" && p !== "prime"),
  );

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
      return;
    }
    const nextRegions = exists
      ? filters.selectedRegions.filter((r) => r !== code)
      : [...filters.selectedRegions, code].slice(0, 6);
    onChange({ ...filters, selectedRegions: nextRegions, page: 1 });
  };

  const togglePlatform = (platformId: string) => {
    const exists = filters.platforms.includes(platformId);
    if (exists && filters.platforms.length === 1) {
      return; // require at least one streaming platform
    }
    const nextPlatforms = exists
      ? filters.platforms.filter((p) => p !== platformId)
      : [...filters.platforms, platformId];
    onChange({ ...filters, platforms: nextPlatforms, page: 1 });
  };

  const handleCinemaScopeChange = (scope: CinemaScope) => {
    if (scope === "south_indian") {
      onChange({
        ...filters,
        cinemaScope: "south_indian",
        hindiMode: "dubbed", // Hindi Dubbed only by default for South Indian
        audioLanguage: "hin",
        page: 1,
      });
    } else {
      onChange({
        ...filters,
        cinemaScope: "all",
        southIndianLang: "all",
        hindiMode: "all",
        audioLanguage: "hin",
        page: 1,
      });
    }
  };

  const countryList = countries.length > 0 ? countries : CURATED_COUNTRIES;
  const otherSelectedCount = filters.platforms.filter(
    (p) => p !== "netflix" && p !== "prime",
  ).length;

  const content = (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
          <SlidersHorizontal className="h-4 w-4 text-[#F5C518]" />
          <span>Discovery Filters</span>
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

      {/* Content Type: All vs Movies vs Web Series */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-[#A6ADBB]">
          Format (Movies &amp; Web Series)
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { value: "all", label: "All" },
              { value: "movie", label: "Movies" },
              { value: "series", label: "Web Series" },
            ] as Array<{ value: ContentTypeFilter; label: string }>
          ).map((item) => {
            const active = filters.contentType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() =>
                  onChange({ ...filters, contentType: item.value, page: 1 })
                }
                className={`rounded-lg border px-2 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  active
                    ? "border-[#F5C518]/65 bg-[#F5C518]/15 text-[#F4F1EA]"
                    : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:border-white/25 hover:text-[#F4F1EA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Cinema Scope: All vs South Indian Movies Only */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-[#A6ADBB]">
          Cinema Catalog
        </legend>
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { value: "all", label: "All Cinema" },
              { value: "south_indian", label: "South Indian Only" },
            ] as Array<{ value: CinemaScope; label: string }>
          ).map((item) => {
            const active = filters.cinemaScope === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => handleCinemaScopeChange(item.value)}
                className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  active
                    ? "border-[#F5C518]/65 bg-[#F5C518]/15 text-[#F4F1EA]"
                    : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:border-white/25 hover:text-[#F4F1EA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {filters.cinemaScope === "south_indian" ? (
          <div className="mt-1 flex flex-col gap-1.5 rounded-lg border border-white/10 bg-[#0B0C10]/60 p-2.5">
            <span className="text-[11px] font-medium text-[#A6ADBB]">
              South Indian Industry
            </span>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() =>
                  onChange({ ...filters, southIndianLang: "all", page: 1 })
                }
                className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                  filters.southIndianLang === "all"
                    ? "bg-[#F5C518] text-[#0B0C10]"
                    : "bg-[#1B1E28] text-[#A6ADBB] hover:text-white"
                }`}
              >
                All 4
              </button>
              {SOUTH_INDIAN_LANGUAGES.map((lang) => (
                <button
                  key={lang.iso1}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...filters,
                      southIndianLang: lang.iso1 as SouthIndianLanguage,
                      page: 1,
                    })
                  }
                  className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                    filters.southIndianLang === lang.iso1
                      ? "bg-[#F5C518] text-[#0B0C10]"
                      : "bg-[#1B1E28] text-[#A6ADBB] hover:text-white"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </fieldset>

      {/* Audio & Language Filter */}
      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs font-semibold text-[#A6ADBB]">
          Language &amp; Audio Track
        </legend>

        {filters.cinemaScope === "all" ? (
          <div className="grid grid-cols-1 gap-1.5">
            {(
              [
                { value: "all", label: "Hindi Original or Dubbed" },
                { value: "original", label: "Hindi Original Only" },
                { value: "dubbed", label: "Hindi Dubbed Only" },
                { value: "custom", label: "Choose Other Audio Language" },
              ] as Array<{ value: HindiLanguageMode; label: string }>
            ).map((item) => {
              const active = filters.hindiMode === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...filters,
                      hindiMode: item.value,
                      audioLanguage:
                        item.value === "custom"
                          ? filters.audioLanguage || "hin"
                          : "hin",
                      page: 1,
                    })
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
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  hindiMode: "dubbed",
                  audioLanguage: "hin",
                  page: 1,
                })
              }
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                filters.hindiMode !== "custom"
                  ? "border-[#F97316]/60 bg-[#F97316]/15 text-[#F4F1EA]"
                  : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:text-white"
              }`}
            >
              Hindi Dubbed (Default)
            </button>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  hindiMode: "custom",
                  audioLanguage:
                    filters.audioLanguage === "hin"
                      ? "any"
                      : filters.audioLanguage,
                  page: 1,
                })
              }
              className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
                filters.hindiMode === "custom"
                  ? "border-[#F97316]/60 bg-[#F97316]/15 text-[#F4F1EA]"
                  : "border-white/10 bg-[#1B1E28]/60 text-[#A6ADBB] hover:text-white"
              }`}
            >
              Other Language
            </button>
          </div>
        )}

        {filters.hindiMode === "custom" ? (
          <label className="flex flex-col gap-1">
            <span className="text-[11px] text-[#767E8E]">
              Filter streaming audio track
            </span>
            <select
              value={filters.audioLanguage}
              onChange={(e) =>
                onChange({
                  ...filters,
                  audioLanguage: e.target.value,
                  page: 1,
                })
              }
              className="w-full rounded-lg border border-white/15 bg-[#0B0C10] px-2.5 py-2 text-xs text-[#F4F1EA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
            >
              {AUDIO_LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </fieldset>

      {/* Streaming Platforms (Netflix & Prime checked by default + Other Platforms) */}
      <fieldset className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <legend className="text-xs font-semibold text-[#A6ADBB]">
            Streaming Platforms
          </legend>
          {filters.platforms.length > 1 ? (
            <div className="inline-flex rounded-md border border-white/10 bg-[#0B0C10] p-0.5 text-[10px]">
              {(["any", "all"] as PlatformMatchMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onChange({ ...filters, platformMatchMode: mode, page: 1 })
                  }
                  className={`rounded px-1.5 py-0.5 font-medium uppercase transition ${
                    filters.platformMatchMode === mode
                      ? "bg-[#1B1E28] text-[#F4F1EA]"
                      : "text-[#767E8E] hover:text-white"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Primary Platforms */}
        <div className="grid grid-cols-1 gap-1.5">
          {PRIMARY_PLATFORMS.map((p) => {
            const checked = filters.platforms.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePlatform(p.id)}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                  checked
                    ? `${p.bgClass} ${p.textClass}`
                    : "border-white/10 bg-[#1B1E28]/50 text-[#A6ADBB] hover:border-white/25"
                }`}
              >
                <span>{p.name}</span>
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded border ${
                    checked
                      ? "border-current bg-white/15"
                      : "border-white/25 bg-transparent"
                  }`}
                >
                  {checked ? <Check className="h-3 w-3" /> : null}
                </span>
              </button>
            );
          })}
        </div>

        {/* Other Platforms Drawer */}
        <button
          type="button"
          onClick={() => setShowOtherPlatforms((v) => !v)}
          className="flex items-center justify-between rounded-lg border border-white/10 bg-[#0B0C10]/60 px-3 py-1.5 text-[11px] font-medium text-[#A6ADBB] transition hover:border-white/20 hover:text-[#F4F1EA]"
        >
          <span>
            Other Platforms{" "}
            {otherSelectedCount > 0 ? `(${otherSelectedCount} active)` : ""}
          </span>
          {showOtherPlatforms ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showOtherPlatforms ? (
          <div className="grid grid-cols-2 gap-1.5">
            {OTHER_PLATFORMS.map((p) => {
              const checked = filters.platforms.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePlatform(p.id)}
                  className={`flex items-center justify-between rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition ${
                    checked
                      ? `${p.bgClass} ${p.textClass}`
                      : "border-white/10 bg-[#1B1E28]/40 text-[#A6ADBB] hover:border-white/25 hover:text-white"
                  }`}
                >
                  <span className="truncate">{p.name}</span>
                  {checked ? <Check className="h-3 w-3 shrink-0" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </fieldset>

      {/* Availability Type */}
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
              Select multiple streaming markets to sweep in parallel.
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

      {/* IMDb Minimum Rating */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="min-rating-slider"
            className="text-xs font-semibold text-[#A6ADBB]"
          >
            IMDb Minimum Rating
          </label>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#F5C518]">
            {filters.minRating.toFixed(1)} / 10
          </span>
        </div>

        <div className="flex flex-wrap gap-1">
          {RATING_PRESETS.map((preset) => {
            const active = filters.minRating === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() =>
                  onChange({ ...filters, minRating: preset.value, page: 1 })
                }
                className={`rounded-md border px-2 py-1 font-mono text-[11px] font-semibold tabular-nums transition ${
                  active
                    ? "border-[#F5C518]/65 bg-[#F5C518] text-[#0B0C10]"
                    : "border-white/10 bg-[#1B1E28]/50 text-[#A6ADBB] hover:border-white/25 hover:text-white"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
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
          Filters fetch fresh live catalog results from Streaming Availability API.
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
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Movie filters"
        >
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
