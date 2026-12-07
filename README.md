# CineVani — Hindi & South Indian OTT Movie Finder

**CineVani** (*Cinema in Your Voice*) is a Next.js web application for discovering Hindi original, Hindi-dubbed, and South Indian (Tamil, Telugu, Malayalam, Kannada) movies across Netflix, Amazon Prime Video, and other OTT platforms — with IMDb ratings/links and personal **Want to Watch** / **Already Watched** lists synced via Supabase.

## Features

- **South Indian Cinema Filter:** Filter specifically for Tamil, Telugu, Malayalam, and Kannada movies — defaulting to **Hindi Dubbed Only**, with an optional audio-track selector to browse in Tamil, Telugu, Malayalam, Kannada, English, or any available audio language.
- **Multi-Platform Selection:** **Netflix** and **Amazon Prime Video** are selected by default, with toggleable support for **JioHotstar**, **ZEE5**, **SonyLIV**, **Apple TV**, **Disney+**, **HBO Max**, **Hulu**, and **MUBI**.
- **Region & IMDb Filters:** Sweep across multiple regions (`IN`, `US`, `GB`, `AE`, `CA`, `AU`, `SG`, `DE`) or pick a single country from 70 supported markets, and filter by IMDb rating (`6.0+` default, presets + `0.0–9.5` slider), genres, release year, and sort order.
- **User Accounts & Watchlist:** Sign up / log in with Supabase Auth, save movies to **Want to Watch**, and move them to **Already Watched** with a single click (backed by RLS-protected Postgres).

## Environment Variables

Configure `.env.local` (server-only for `STREAMING_AVAILABILITY_API_KEY`; never commit `.env.local`):

```env
STREAMING_AVAILABILITY_API_KEY=your_api_key_here
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_publishable_or_anon_key
```

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
