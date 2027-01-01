# Reelvault

A streaming web application with multi-user profiles, watchlists, ratings, playback progress tracking, and a live hybrid recommendation engine.

## Features

- **User Profiles & Kids Mode** — Switch between viewer profiles via **Who's watching?**, create/edit/delete profiles with custom avatar colors and preferred genres, and toggle Kids Mode to filter out `TV-MA` and `R` titles across browsing and search.
- **Hybrid Recommendation Engine** (`src/lib/recommender.ts`) — Scores and ranks the 24-title catalog live per profile by combining:
  - Content-based affinity across genres, moods, and directors
  - Explicit rating signals (`Not for me`, `Like`, `Love`), watchlist items, and watch progress
  - Collaborative nearest-neighbor similarity across viewer profiles
  - Transparent match percentages and human-readable reasons (with a factor breakdown inside each title modal)
- **Catalog Browse, Search & My List** — Dedicated `Home`, `Series`, `Movies`, `My List`, and `Search` views with genre filtering, format filtering, and horizontal shelves (`Continue Watching`, `Top Picks`, `Because You Loved...`, `Trending Now`, and profile-aligned genre rows).
- **Title Details & Preview Player** — Full detail dialog with rating controls, match breakdown bars, and item-to-item **More Like This** recommendations, paired with an interactive preview player featuring play/pause, seeking, captions, mute toggle, and persistent watch progress.
- **Local Preview & Optional Cloud Sync** — Works immediately with starter demo profiles stored in `localStorage`, and supports optional Google Sign-In via Firebase Authentication to sync accounts, profiles, ratings, watchlists, and history to Cloud Firestore.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`
- **Typography:** Outfit, Plus Jakarta Sans, JetBrains Mono
- **Persistence & Auth:** Firebase Authentication (Google Sign-In) & Cloud Firestore (`firebase-blueprint.json`, `firestore.rules`)
- **Testing:** Node built-in test runner (`node:test`) via `tsx`

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Configure environment variables based on `.env.example` (do not commit secrets). Firebase client configuration lives in `firebase-applet-config.json`.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Build for production:

   ```bash
   npm run build
   ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server on port 3000 |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npx --yes tsx --test src/lib/recommender.test.ts` | Run unit tests for the recommendation engine and profile validation |

## Project Structure

```text
├── firebase-blueprint.json      # Firestore data model blueprint
├── firestore.rules              # Per-user Firestore security rules
├── index.html                   # App entry HTML and font imports
├── src/
│   ├── App.tsx                  # Main app shell, navigation, and profile state
│   ├── index.css                # Tailwind v4 theme and global styles
│   ├── components/
│   │   ├── ErrorBoundary.tsx
│   │   ├── HeroBanner.tsx
│   │   ├── MediaRow.tsx
│   │   ├── Navbar.tsx
│   │   ├── PlayerModal.tsx
│   │   ├── ProfileAvatar.tsx
│   │   ├── ProfilesModal.tsx
│   │   ├── TitleArtwork.tsx
│   │   └── TitleDetailModal.tsx
│   ├── data/
│   │   └── catalog.ts           # 24 curated titles and initial demo profiles
│   ├── lib/
│   │   ├── firebase.ts          # Firebase app, Auth, Firestore, error helpers
│   │   ├── recommender.ts       # Pure hybrid recommendation & search engine
│   │   ├── recommender.test.ts  # Unit tests for recommendation and validation logic
│   │   └── store.ts             # Firestore & localStorage persistence layer
│   └── types/
│       └── media.ts             # Shared TypeScript interfaces and constants
└── vite.config.ts
```

## Security Notes

- `firestore.rules` restricts accounts, profiles, ratings, watchlists, and watch history strictly to the verified signed-in owner (`request.auth.uid`), with field-type validation, size bounds, immutable identifiers, and `request.time` timestamp checks.
- Review and harden `firestore.rules` for your specific deployment requirements before sharing broadly.
