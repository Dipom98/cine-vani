# Hindi OTT Movie Index

A standalone Next.js web application for discovering movies available in **Hindi** (original Hindi or Hindi-dubbed audio) on **Netflix** and **Amazon Prime Video**, with live data fetched via the **Streaming Availability API** and direct **IMDb** links and ratings.

## Features

- **Hindi Original & Hindi Dubbed Filtering:** Switch between *Hindi Original or Dubbed*, *Hindi Original Only*, and *Hindi Dubbed Only* (verified against streaming audio track locales).
- **Platform Filtering:** Filter by *Netflix or Prime Video*, *Netflix Only*, *Prime Video Only*, or *On Both*, plus *Subscription Only* vs *Sub / Rent / Buy*.
- **Any Region or Single Country:** Sweep multiple major streaming markets (`IN`, `US`, `GB`, `AE`, `CA`, `AU`, `SG`, `DE`) and merge availability per movie, or lock to a single country.
- **Minimum Rating 6.0 Default:** Adjustable from `0.0` to `9.5`, plus Genre tags, Release Year range, Sort Order, Keyword search, Title Search, and *Just Added (New)* OTT updates.
- **Always Live Fetches:** Requests bypass Next.js response caching (`cache: "no-store"`) and expose a **Fetch Latest Data** refresh action with request telemetry.

## Setup

1. Get a free API key from [RapidAPI Streaming Availability](https://rapidapi.com/movie-of-the-night-movie-of-the-night-default/api/streaming-availability) or [Movie of the Night](https://www.movieofthenight.com/about/api).
2. Add your key to `.env.local` (server-only, gitignored):

```env
STREAMING_AVAILABILITY_API_KEY=your_api_key_here
```

3. Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
