export type MediaType = 'movie' | 'series';

export type MaturityRating = 'G' | 'PG' | 'PG-13' | 'TV-PG' | 'TV-14' | 'TV-MA' | 'R';

export type Genre =
  | 'Sci-Fi'
  | 'Thriller'
  | 'Drama'
  | 'Crime'
  | 'Documentary'
  | 'Adventure'
  | 'Animation'
  | 'Mystery'
  | 'Comedy'
  | 'History'
  | 'Family'
  | 'Romance';

export type AvatarColor = 'crimson' | 'amber' | 'emerald' | 'cobalt' | 'slate' | 'rose';

export type RatingScore = -1 | 1 | 2;

export type ArtworkMotif =
  | 'horizon'
  | 'eclipse'
  | 'waves'
  | 'grid'
  | 'aperture'
  | 'prism'
  | 'contours'
  | 'compass'
  | 'pillars'
  | 'ripple'
  | 'arc'
  | 'stripes';

export interface MediaTitle {
  id: string;
  title: string;
  type: MediaType;
  year: number;
  rating: MaturityRating;
  duration: string;
  genres: Genre[];
  moods: string[];
  director: string;
  cast: string[];
  synopsis: string;
  tagline: string;
  popularity: number; // 0..100 baseline
  isTrending?: boolean;
  isFeatured?: boolean;
  imageUrl?: string;
  posterTheme: {
    from: string;
    via: string;
    to: string;
    accent: string;
    motif: ArtworkMotif;
  };
  seasons?: number;
  quality: '4K HDR' | 'Dolby Vision' | 'HD';
}

export interface WatchHistoryEntry {
  titleId: string;
  progressPercent: number;
  lastWatchedAt: number; // epoch ms
}

export interface ViewerProfile {
  id: string;
  name: string;
  avatarColor: AvatarColor;
  isKids: boolean;
  preferredGenres: Genre[];
  ratings: Record<string, RatingScore>;
  watchlist: string[];
  history: Record<string, WatchHistoryEntry>;
  createdAt: number;
  updatedAt: number;
}

export interface RecommendationBreakdown {
  genreAffinity: number; // 0..100
  moodMatch: number; // 0..100
  similarViewers: number; // 0..100
  ratingSignal: number; // -40..+40
  baseQuality: number; // 0..100
}

export interface RecommendedTitle {
  item: MediaTitle;
  matchScore: number; // clamped 55..99
  rawScore: number;
  reason: string;
  anchorTitleId?: string;
  breakdown: RecommendationBreakdown;
}

export interface ProfileValidationResult {
  valid: boolean;
  error?: string;
}

export const ALL_GENRES: Genre[] = [
  'Sci-Fi',
  'Thriller',
  'Drama',
  'Crime',
  'Documentary',
  'Adventure',
  'Animation',
  'Mystery',
  'Comedy',
  'History',
  'Family',
  'Romance',
];

export const MATURE_RATINGS: ReadonlySet<MaturityRating> = new Set(['TV-MA', 'R']);

export const PROFILE_NAME_MAX_LENGTH = 24;
export const MAX_PREFERRED_GENRES = 8;

export const AVATAR_COLOR_OPTIONS: {
  id: AvatarColor;
  label: string;
  bgClass: string;
  ringClass: string;
  hex: string;
}[] = [
  { id: 'crimson', label: 'Crimson', bgClass: 'bg-[#E50914]', ringClass: 'ring-[#E50914]/60', hex: '#E50914' },
  { id: 'amber', label: 'Amber', bgClass: 'bg-amber-600', ringClass: 'ring-amber-500/60', hex: '#D97706' },
  { id: 'emerald', label: 'Emerald', bgClass: 'bg-emerald-600', ringClass: 'ring-emerald-500/60', hex: '#059669' },
  { id: 'cobalt', label: 'Cobalt', bgClass: 'bg-blue-600', ringClass: 'ring-blue-500/60', hex: '#2563EB' },
  { id: 'slate', label: 'Slate', bgClass: 'bg-zinc-600', ringClass: 'ring-zinc-400/60', hex: '#52525B' },
  { id: 'rose', label: 'Rose', bgClass: 'bg-rose-600', ringClass: 'ring-rose-500/60', hex: '#E11D48' },
];

export function validateProfileInput(name: string, preferredGenres: Genre[]): ProfileValidationResult {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Profile name is required.' };
  }
  if (trimmed.length > PROFILE_NAME_MAX_LENGTH) {
    return { valid: false, error: `Profile name must be ${PROFILE_NAME_MAX_LENGTH} characters or fewer.` };
  }
  if (preferredGenres.length > MAX_PREFERRED_GENRES) {
    return { valid: false, error: `Select up to ${MAX_PREFERRED_GENRES} preferred genres.` };
  }
  return { valid: true };
}
