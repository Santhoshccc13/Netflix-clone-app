import {
  MATURE_RATINGS,
  type Genre,
  type MediaTitle,
  type MediaType,
  type RecommendationBreakdown,
  type RecommendedTitle,
  type ViewerProfile,
} from '../types/media';

export interface CatalogFilterOptions {
  type?: 'all' | MediaType;
  genre?: 'all' | Genre;
  query?: string;
  isKids?: boolean;
}

export function isTitleAllowedForProfile(title: MediaTitle, isKids: boolean): boolean {
  if (!isKids) return true;
  return !MATURE_RATINGS.has(title.rating);
}

/**
 * Cosine similarity between two profiles' rating vectors over shared rated titles.
 * Returns a value in [-1, 1] (0 when no overlap).
 */
export function computeProfileSimilarity(a: ViewerProfile, b: ViewerProfile): number {
  if (a.id === b.id) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;

  const allKeys = new Set([...Object.keys(a.ratings), ...Object.keys(b.ratings)]);
  for (const key of allKeys) {
    const ra = a.ratings[key] ?? 0;
    const rb = b.ratings[key] ?? 0;
    dot += ra * rb;
    magA += ra * ra;
    magB += rb * rb;
  }

  // Soft genre overlap fallback so brand-new profiles still get collaborative warmth
  if (magA === 0 || magB === 0) {
    const setA = new Set(a.preferredGenres);
    const setB = new Set(b.preferredGenres);
    if (setA.size === 0 || setB.size === 0) return 0;
    let shared = 0;
    for (const g of setA) {
      if (setB.has(g)) shared += 1;
    }
    const union = new Set([...setA, ...setB]).size;
    return union === 0 ? 0 : (shared / union) * 0.45;
  }

  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function buildTasteWeights(profile: ViewerProfile, catalogById: Record<string, MediaTitle>) {
  const genreWeights = new Map<string, number>();
  const moodWeights = new Map<string, number>();
  const directorWeights = new Map<string, number>();

  const bump = (map: Map<string, number>, key: string, delta: number) => {
    map.set(key, (map.get(key) ?? 0) + delta);
  };

  for (const genre of profile.preferredGenres) {
    bump(genreWeights, genre, 1.8);
  }

  for (const [titleId, score] of Object.entries(profile.ratings)) {
    const item = catalogById[titleId];
    if (!item) continue;
    const weight = score === 2 ? 2.4 : score === 1 ? 1.2 : -2.2;
    for (const g of item.genres) bump(genreWeights, g, weight);
    for (const m of item.moods) bump(moodWeights, m, weight * 0.85);
    bump(directorWeights, item.director, weight * 0.9);
  }

  for (const titleId of profile.watchlist) {
    const item = catalogById[titleId];
    if (!item) continue;
    for (const g of item.genres) bump(genreWeights, g, 0.7);
    for (const m of item.moods) bump(moodWeights, m, 0.45);
  }

  for (const entry of Object.values(profile.history)) {
    const item = catalogById[entry.titleId];
    if (!item) continue;
    const progressFactor = Math.min(1, Math.max(0.15, entry.progressPercent / 100));
    for (const g of item.genres) bump(genreWeights, g, 0.55 * progressFactor);
    for (const m of item.moods) bump(moodWeights, m, 0.35 * progressFactor);
  }

  return { genreWeights, moodWeights, directorWeights };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function computeItemSimilarity(a: MediaTitle, b: MediaTitle): number {
  if (a.id === b.id) return 0;
  let sharedGenres = 0;
  for (const g of a.genres) {
    if (b.genres.includes(g)) sharedGenres += 1;
  }
  const genreUnion = new Set([...a.genres, ...b.genres]).size;
  const genreSim = genreUnion > 0 ? sharedGenres / genreUnion : 0;

  let sharedMoods = 0;
  for (const m of a.moods) {
    if (b.moods.includes(m)) sharedMoods += 1;
  }
  const moodUnion = new Set([...a.moods, ...b.moods]).size;
  const moodSim = moodUnion > 0 ? sharedMoods / moodUnion : 0;

  const directorBonus = a.director === b.director ? 0.2 : 0;
  const typeBonus = a.type === b.type ? 0.08 : 0;

  return genreSim * 0.52 + moodSim * 0.3 + directorBonus + typeBonus;
}

export function scoreTitleForProfile(
  item: MediaTitle,
  profile: ViewerProfile,
  allProfiles: ViewerProfile[],
  catalogById: Record<string, MediaTitle>,
): RecommendedTitle {
  const { genreWeights, moodWeights, directorWeights } = buildTasteWeights(profile, catalogById);

  const genreRaw =
    item.genres.reduce((acc, g) => acc + (genreWeights.get(g) ?? 0), 0) /
    Math.max(1, item.genres.length);
  const moodRaw =
    item.moods.reduce((acc, m) => acc + (moodWeights.get(m) ?? 0), 0) /
    Math.max(1, item.moods.length);
  const directorRaw = directorWeights.get(item.director) ?? 0;

  // Collaborative filtering: nearest neighbor profiles who rated this item positively
  let collabWeighted = 0;
  let collabWeightSum = 0;
  let bestNeighbor: { name: string; score: number; sim: number } | null = null;

  for (const other of allProfiles) {
    if (other.id === profile.id) continue;
    const sim = computeProfileSimilarity(profile, other);
    if (sim <= 0.08) continue;
    const otherRating = other.ratings[item.id];
    if (otherRating === undefined) continue;
    collabWeighted += sim * otherRating;
    collabWeightSum += sim;
    if (otherRating >= 1 && (!bestNeighbor || sim * otherRating > bestNeighbor.sim * bestNeighbor.score)) {
      bestNeighbor = { name: other.name, score: otherRating, sim };
    }
  }

  const collabRaw = collabWeightSum > 0 ? collabWeighted / collabWeightSum : 0;

  // Direct profile rating adjustment
  const directRating = profile.ratings[item.id];
  const ratingSignal =
    directRating === 2 ? 32 : directRating === 1 ? 18 : directRating === -1 ? -40 : 0;

  // Watchlist subtle boost
  const watchlistBoost = profile.watchlist.includes(item.id) ? 6 : 0;

  // Find strongest positively rated anchor title for transparent explanation
  let bestAnchor: { title: MediaTitle; sim: number } | null = null;
  for (const [ratedId, score] of Object.entries(profile.ratings)) {
    if (score < 1 || ratedId === item.id) continue;
    const candidate = catalogById[ratedId];
    if (!candidate) continue;
    const sim = computeItemSimilarity(item, candidate);
    if (sim >= 0.28 && (!bestAnchor || sim * score > bestAnchor.sim)) {
      bestAnchor = { title: candidate, sim };
    }
  }

  const genreAffinity = Math.round(clamp(52 + genreRaw * 12.5, 12, 99));
  const moodMatch = Math.round(clamp(50 + moodRaw * 16 + directorRaw * 6, 15, 98));
  const similarViewers = Math.round(clamp(50 + collabRaw * 24, 15, 98));
  const baseQuality = item.popularity;

  // Hybrid weighted score
  const combined =
    genreAffinity * 0.42 +
    moodMatch * 0.22 +
    similarViewers * 0.14 +
    baseQuality * 0.22 +
    ratingSignal * 0.35 +
    watchlistBoost * 0.6;

  const matchScore = Math.round(clamp(combined, 55, 99));

  let reason = `Trending ${item.genres[0]} pick`;
  let anchorTitleId: string | undefined;

  if (directRating === -1) {
    reason = 'Marked not for me';
  } else if (directRating === 2) {
    reason = 'One of your favorites';
  } else if (bestAnchor) {
    const verb = profile.ratings[bestAnchor.title.id] === 2 ? 'loved' : 'liked';
    reason = `Because you ${verb} ${bestAnchor.title.title}`;
    anchorTitleId = bestAnchor.title.id;
  } else if (bestNeighbor && bestNeighbor.sim > 0.2) {
    reason = `Popular with viewers like ${bestNeighbor.name}`;
  } else if (item.genres.some((g) => profile.preferredGenres.includes(g))) {
    const matched = item.genres.filter((g) => profile.preferredGenres.includes(g)).slice(0, 2);
    reason = `Matches your ${matched.join(' & ')} taste`;
  } else if (profile.isKids) {
    reason = `Family pick for ${profile.name}`;
  }

  const breakdown: RecommendationBreakdown = {
    genreAffinity,
    moodMatch,
    similarViewers,
    ratingSignal,
    baseQuality,
  };

  return {
    item,
    matchScore,
    rawScore: combined,
    reason,
    anchorTitleId,
    breakdown,
  };
}

export function getRecommendations(
  catalog: MediaTitle[],
  profile: ViewerProfile,
  allProfiles: ViewerProfile[],
  catalogById: Record<string, MediaTitle>,
  options: { excludeWatched?: boolean; limit?: number } = {},
): RecommendedTitle[] {
  const scored = catalog
    .filter((item) => isTitleAllowedForProfile(item, profile.isKids))
    .filter((item) => {
      if (!options.excludeWatched) return true;
      const entry = profile.history[item.id];
      return !entry || entry.progressPercent < 90;
    })
    .map((item) => scoreTitleForProfile(item, profile, allProfiles, catalogById))
    .sort((a, b) => b.rawScore - a.rawScore);

  return typeof options.limit === 'number' ? scored.slice(0, options.limit) : scored;
}

export function getMoreLikeThis(
  anchor: MediaTitle,
  catalog: MediaTitle[],
  profile: ViewerProfile,
  limit = 6,
): { item: MediaTitle; similarity: number }[] {
  return catalog
    .filter((item) => item.id !== anchor.id && isTitleAllowedForProfile(item, profile.isKids))
    .map((item) => ({ item, similarity: computeItemSimilarity(anchor, item) }))
    .sort((a, b) => b.similarity - a.similarity || b.item.popularity - a.item.popularity)
    .slice(0, limit);
}

export function getBecauseYouWatched(
  catalog: MediaTitle[],
  profile: ViewerProfile,
  catalogById: Record<string, MediaTitle>,
  limit = 8,
): { anchor: MediaTitle; items: MediaTitle[] } | null {
  // Prefer highest rated title, else most recently watched
  const lovedIds = Object.entries(profile.ratings)
    .filter(([, score]) => score >= 1)
    .sort(([, a], [, b]) => b - a)
    .map(([id]) => id);

  const recentIds = Object.values(profile.history)
    .sort((a, b) => b.lastWatchedAt - a.lastWatchedAt)
    .map((h) => h.titleId);

  const anchorId = [...lovedIds, ...recentIds].find((id) => {
    const t = catalogById[id];
    return t && isTitleAllowedForProfile(t, profile.isKids);
  });

  if (!anchorId) return null;
  const anchor = catalogById[anchorId];
  const similar = getMoreLikeThis(anchor, catalog, profile, limit)
    .filter(({ item }) => profile.ratings[item.id] !== -1)
    .map(({ item }) => item);

  if (similar.length === 0) return null;
  return { anchor, items: similar };
}

export function filterAndSearchCatalog(
  catalog: MediaTitle[],
  options: CatalogFilterOptions,
): MediaTitle[] {
  const query = (options.query ?? '').trim().toLowerCase();
  return catalog.filter((item) => {
    if (!isTitleAllowedForProfile(item, Boolean(options.isKids))) return false;
    if (options.type && options.type !== 'all' && item.type !== options.type) return false;
    if (options.genre && options.genre !== 'all' && !item.genres.includes(options.genre)) {
      return false;
    }
    if (!query) return true;
    const haystack = [
      item.title,
      item.synopsis,
      item.director,
      ...item.genres,
      ...item.moods,
      ...item.cast,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });
}
