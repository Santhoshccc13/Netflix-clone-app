import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, CATALOG_BY_ID, INITIAL_PROFILES } from '../data/catalog';
import {
  computeProfileSimilarity,
  filterAndSearchCatalog,
  getBecauseYouWatched,
  getMoreLikeThis,
  getRecommendations,
  isTitleAllowedForProfile,
  scoreTitleForProfile,
} from './recommender';
import { validateProfileInput, type ViewerProfile } from '../types/media';

test('Kids mode strictly excludes TV-MA and R titles', () => {
  const kidsProfile = INITIAL_PROFILES.find((p) => p.isKids)!;
  const recs = getRecommendations(CATALOG, kidsProfile, INITIAL_PROFILES, CATALOG_BY_ID);
  assert.ok(recs.length > 0);
  for (const r of recs) {
    assert.notEqual(r.item.rating, 'TV-MA');
    assert.notEqual(r.item.rating, 'R');
    assert.equal(isTitleAllowedForProfile(r.item, true), true);
  }
});

test('Recommendations differ meaningfully across viewer taste profiles', () => {
  const maya = INITIAL_PROFILES.find((p) => p.id === 'profile-maya')!;
  const sam = INITIAL_PROFILES.find((p) => p.id === 'profile-sam')!;
  const mayaTop = getRecommendations(CATALOG, maya, INITIAL_PROFILES, CATALOG_BY_ID, { limit: 3 });
  const samTop = getRecommendations(CATALOG, sam, INITIAL_PROFILES, CATALOG_BY_ID, { limit: 3 });

  assert.notEqual(mayaTop[0].item.id, samTop[0].item.id);
  assert.ok(mayaTop[0].matchScore >= 55 && mayaTop[0].matchScore <= 99);
  assert.ok(samTop[0].item.genres.some((g) => ['Animation', 'Family', 'Adventure'].includes(g)));
});

test('Disliking a title drops its match score compared to loving it', () => {
  const baseProfile: ViewerProfile = {
    id: 'test-user',
    name: 'Test',
    avatarColor: 'cobalt',
    isKids: false,
    preferredGenres: ['Sci-Fi', 'Thriller'],
    ratings: {},
    watchlist: [],
    history: {},
    createdAt: 1,
    updatedAt: 1,
  };
  const target = CATALOG_BY_ID['signal-zero'];
  const disliked = { ...baseProfile, ratings: { 'signal-zero': -1 as const } };
  const loved = { ...baseProfile, ratings: { 'signal-zero': 2 as const } };

  const dislikedScore = scoreTitleForProfile(target, disliked, [disliked], CATALOG_BY_ID);
  const lovedScore = scoreTitleForProfile(target, loved, [loved], CATALOG_BY_ID);

  assert.ok(lovedScore.rawScore > dislikedScore.rawScore);
  assert.equal(dislikedScore.reason, 'Marked not for me');
  assert.equal(lovedScore.reason, 'One of your favorites');
});

test('Collaborative similarity favors profiles with overlapping ratings', () => {
  const target: ViewerProfile = {
    id: 'p1',
    name: 'A',
    avatarColor: 'slate',
    isKids: false,
    preferredGenres: [],
    ratings: { 'solaris-drift': 2, 'neon-monsoon': 2 },
    watchlist: [],
    history: {},
    createdAt: 1,
    updatedAt: 1,
  };
  const twin: ViewerProfile = {
    ...target,
    id: 'p2',
    name: 'B',
    ratings: { 'solaris-drift': 2, 'neon-monsoon': 1 },
  };
  const opposite: ViewerProfile = {
    ...target,
    id: 'p3',
    name: 'C',
    ratings: { 'solaris-drift': -1, 'neon-monsoon': -1 },
  };

  assert.ok(computeProfileSimilarity(target, twin) > 0.9);
  assert.ok(computeProfileSimilarity(target, opposite) < -0.9);
});

test('More Like This returns related titles excluding the anchor', () => {
  const maya = INITIAL_PROFILES[0];
  const anchor = CATALOG_BY_ID['solaris-drift'];
  const similar = getMoreLikeThis(anchor, CATALOG, maya, 5);
  assert.equal(similar.length, 5);
  assert.ok(similar.every((s) => s.item.id !== anchor.id));
  assert.ok(similar[0].item.genres.some((g) => anchor.genres.includes(g)));
});

test('Because You Watched returns a valid anchor and matching list', () => {
  const maya = INITIAL_PROFILES[0];
  const result = getBecauseYouWatched(CATALOG, maya, CATALOG_BY_ID, 6);
  assert.ok(result !== null);
  assert.ok(result.items.length > 0);
  assert.ok(result.items.every((item) => item.id !== result.anchor.id));
});

test('Search and genre filtering work together accurately', () => {
  const byQuery = filterAndSearchCatalog(CATALOG, { query: 'glaciologists' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 'alpine-echo');

  const kidsDocs = filterAndSearchCatalog(CATALOG, { genre: 'Documentary', isKids: true });
  assert.ok(kidsDocs.length > 0);
  assert.ok(kidsDocs.every((item) => item.genres.includes('Documentary') && item.rating !== 'TV-MA'));
});

test('Profile validation rejects empty or overly long names', () => {
  assert.equal(validateProfileInput('   ', ['Drama']).valid, false);
  assert.equal(validateProfileInput('A'.repeat(30), ['Drama']).valid, false);
  assert.equal(validateProfileInput('Elena', ['Drama', 'Sci-Fi']).valid, true);
});
