import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Search as SearchIcon, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroBanner } from './components/HeroBanner';
import { MediaRow, type MediaRowItem } from './components/MediaRow';
import { Navbar, type NavSection } from './components/Navbar';
import { PlayerModal } from './components/PlayerModal';
import { ProfilesModal } from './components/ProfilesModal';
import { TitleArtwork } from './components/TitleArtwork';
import { TitleDetailModal } from './components/TitleDetailModal';
import { CATALOG, CATALOG_BY_ID, INITIAL_PROFILES } from './data/catalog';
import { auth, logOut, signInWithGoogle } from './lib/firebase';
import {
  filterAndSearchCatalog,
  getBecauseYouWatched,
  getMoreLikeThis,
  getRecommendations,
  isTitleAllowedForProfile,
  scoreTitleForProfile,
} from './lib/recommender';
import {
  createProfileInCloud,
  deleteProfileInCloud,
  ensureUserAccountDoc,
  fetchUserProfilesFromCloud,
  loadLocalActiveProfileId,
  loadLocalProfiles,
  saveHistoryInCloud,
  saveLocalActiveProfileId,
  saveLocalProfiles,
  setRatingInCloud,
  toggleWatchlistInCloud,
  updateProfileInCloud,
} from './lib/store';
import {
  ALL_GENRES,
  type AvatarColor,
  type Genre,
  type MediaTitle,
  type MediaType,
  type RatingScore,
  type ViewerProfile,
} from './types/media';

function slugId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function ReelvaultApp() {
  const [profiles, setProfiles] = useState<ViewerProfile[]>(() => loadLocalProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    const saved = loadLocalActiveProfileId();
    const initialList = loadLocalProfiles();
    return initialList.some((p) => p.id === saved) ? saved : initialList[0].id;
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudBannerError, setCloudBannerError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [genreFilter, setGenreFilter] = useState<'all' | Genre>('all');
  const [searchTypeFilter, setSearchTypeFilter] = useState<'all' | MediaType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedTitle, setSelectedTitle] = useState<MediaTitle | null>(null);
  const [playingTitle, setPlayingTitle] = useState<MediaTitle | null>(null);
  const [profilesOpen, setProfilesOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('profiles') === '1';
  });

  // Sync guest/local profiles whenever they change while signed out
  useEffect(() => {
    if (!user) {
      saveLocalProfiles(profiles);
    }
  }, [profiles, user]);

  useEffect(() => {
    saveLocalActiveProfileId(activeProfileId);
  }, [activeProfileId]);

  // Listen to Firebase Auth state and hydrate cloud profiles when signed in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setProfiles(loadLocalProfiles());
        return;
      }

      try {
        setCloudBannerError(null);
        await ensureUserAccountDoc(nextUser);
        const cloudProfiles = await fetchUserProfilesFromCloud(nextUser);
        if (cloudProfiles.length > 0) {
          setProfiles(cloudProfiles);
          setActiveProfileId((prev) =>
            cloudProfiles.some((p) => p.id === prev) ? prev : cloudProfiles[0].id,
          );
        }
      } catch (error) {
        console.error('Could not sync cloud profiles:', error);
        setCloudBannerError('Cloud sync unavailable right now. Showing your local profiles.');
      }
    });
    return unsubscribe;
  }, []);

  const activeProfile = useMemo<ViewerProfile>(() => {
    return profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? INITIAL_PROFILES[0];
  }, [profiles, activeProfileId]);

  // Full ranked recommendations for the active profile
  const allRecommendations = useMemo(
    () => getRecommendations(CATALOG, activeProfile, profiles, CATALOG_BY_ID),
    [activeProfile, profiles],
  );

  const recById = useMemo(
    () => Object.fromEntries(allRecommendations.map((r) => [r.item.id, r])),
    [allRecommendations],
  );

  // Choose highest-scoring artwork-backed title for a crisp widescreen hero
  const heroRec = useMemo(() => {
    const withImage = allRecommendations.filter(
      (r) => Boolean(r.item.imageUrl) && activeProfile.ratings[r.item.id] !== -1,
    );
    return withImage[0] ?? allRecommendations[0];
  }, [allRecommendations, activeProfile.ratings]);

  const continueWatchingEntries = useMemo<MediaRowItem[]>(() => {
    return Object.values(activeProfile.history)
      .filter((entry) => entry.progressPercent > 0 && entry.progressPercent < 98)
      .sort((a, b) => b.lastWatchedAt - a.lastWatchedAt)
      .map((entry): MediaRowItem | null => {
        const item = CATALOG_BY_ID[entry.titleId];
        if (!item || !isTitleAllowedForProfile(item, activeProfile.isKids)) return null;
        return {
          item,
          matchScore: recById[item.id]?.matchScore,
          progressPercent: entry.progressPercent,
        };
      })
      .filter((entry): entry is MediaRowItem => entry !== null);
  }, [activeProfile, recById]);

  const topPicksEntries = useMemo<MediaRowItem[]>(() => {
    return allRecommendations
      .filter((r) => activeProfile.ratings[r.item.id] !== -1)
      .slice(0, 10)
      .map((r) => ({
        item: r.item,
        matchScore: r.matchScore,
        reason: r.reason,
        progressPercent: activeProfile.history[r.item.id]?.progressPercent,
      }));
  }, [allRecommendations, activeProfile]);

  const becauseYouWatched = useMemo(
    () => getBecauseYouWatched(CATALOG, activeProfile, CATALOG_BY_ID, 8),
    [activeProfile],
  );

  const trendingEntries = useMemo<MediaRowItem[]>(() => {
    return CATALOG.filter(
      (item) => item.isTrending && isTitleAllowedForProfile(item, activeProfile.isKids),
    )
      .sort((a, b) => b.popularity - a.popularity)
      .map((item) => ({
        item,
        matchScore: recById[item.id]?.matchScore,
        progressPercent: activeProfile.history[item.id]?.progressPercent,
      }));
  }, [activeProfile, recById]);

  const primaryGenre = activeProfile.preferredGenres[0] ?? (activeProfile.isKids ? 'Family' : 'Drama');
  const primaryGenreEntries = useMemo<MediaRowItem[]>(() => {
    return filterAndSearchCatalog(CATALOG, {
      genre: primaryGenre,
      isKids: activeProfile.isKids,
    }).map((item) => ({
      item,
      matchScore: recById[item.id]?.matchScore,
      progressPercent: activeProfile.history[item.id]?.progressPercent,
    }));
  }, [primaryGenre, activeProfile, recById]);

  const secondaryGenre: Genre = activeProfile.isKids ? 'Animation' : 'Documentary';
  const secondaryGenreEntries = useMemo<MediaRowItem[]>(() => {
    if (secondaryGenre === primaryGenre) {
      return filterAndSearchCatalog(CATALOG, {
        genre: activeProfile.isKids ? 'Adventure' : 'History',
        isKids: activeProfile.isKids,
      }).map((item) => ({
        item,
        matchScore: recById[item.id]?.matchScore,
        progressPercent: activeProfile.history[item.id]?.progressPercent,
      }));
    }
    return filterAndSearchCatalog(CATALOG, {
      genre: secondaryGenre,
      isKids: activeProfile.isKids,
    }).map((item) => ({
      item,
      matchScore: recById[item.id]?.matchScore,
      progressPercent: activeProfile.history[item.id]?.progressPercent,
    }));
  }, [secondaryGenre, primaryGenre, activeProfile, recById]);

  const availableGenres = useMemo<Genre[]>(() => {
    return ALL_GENRES.filter((genre) =>
      CATALOG.some((t) => t.genres.includes(genre) && isTitleAllowedForProfile(t, activeProfile.isKids)),
    );
  }, [activeProfile.isKids]);

  const gridItems = useMemo(() => {
    if (activeSection === 'mylist') {
      return activeProfile.watchlist
        .map((id) => CATALOG_BY_ID[id])
        .filter((item): item is MediaTitle => Boolean(item && isTitleAllowedForProfile(item, activeProfile.isKids)))
        .map((item) => recById[item.id] ?? scoreTitleForProfile(item, activeProfile, profiles, CATALOG_BY_ID));
    }

    const typeFilter: 'all' | MediaType =
      activeSection === 'series'
        ? 'series'
        : activeSection === 'movies'
          ? 'movie'
          : searchTypeFilter;

    const filtered = filterAndSearchCatalog(CATALOG, {
      type: typeFilter,
      genre: genreFilter,
      query: activeSection === 'search' ? searchQuery : '',
      isKids: activeProfile.isKids,
    });

    return filtered
      .map((item) => recById[item.id] ?? scoreTitleForProfile(item, activeProfile, profiles, CATALOG_BY_ID))
      .sort((a, b) => b.rawScore - a.rawScore);
  }, [activeSection, activeProfile, genreFilter, searchTypeFilter, searchQuery, recById, profiles]);

  const handleNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    setGenreFilter('all');
    if (section !== 'search') setSearchTypeFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const updateActiveProfile = useCallback(
    (updater: (profile: ViewerProfile) => ViewerProfile) => {
      setProfiles((prev) =>
        prev.map((p) => (p.id === activeProfile.id ? { ...updater(p), updatedAt: Date.now() } : p)),
      );
    },
    [activeProfile.id],
  );

  const handleToggleWatchlist = useCallback(
    (titleId: string) => {
      const exists = activeProfile.watchlist.includes(titleId);
      const nextAdded = !exists;
      updateActiveProfile((p) => ({
        ...p,
        watchlist: nextAdded
          ? [titleId, ...p.watchlist.filter((id) => id !== titleId)]
          : p.watchlist.filter((id) => id !== titleId),
      }));

      if (user) {
        void toggleWatchlistInCloud(user.uid, activeProfile.id, titleId, nextAdded).catch((err) => {
          console.error(err);
          setCloudBannerError('Could not save watchlist change to cloud.');
        });
      }
    },
    [activeProfile.id, activeProfile.watchlist, updateActiveProfile, user],
  );

  const handleRateTitle = useCallback(
    (titleId: string, score: RatingScore | null) => {
      updateActiveProfile((p) => {
        const nextRatings = { ...p.ratings };
        if (score === null) {
          delete nextRatings[titleId];
        } else {
          nextRatings[titleId] = score;
        }
        return { ...p, ratings: nextRatings };
      });

      if (user) {
        void setRatingInCloud(user.uid, activeProfile.id, titleId, score).catch((err) => {
          console.error(err);
          setCloudBannerError('Could not save rating to cloud.');
        });
      }
    },
    [activeProfile.id, updateActiveProfile, user],
  );

  const handleClosePlayer = useCallback(
    (finalProgressPercent: number) => {
      if (playingTitle) {
        const clamped = Math.max(1, Math.min(100, Math.round(finalProgressPercent)));
        updateActiveProfile((p) => ({
          ...p,
          history: {
            ...p.history,
            [playingTitle.id]: {
              titleId: playingTitle.id,
              progressPercent: clamped,
              lastWatchedAt: Date.now(),
            },
          },
        }));

        if (user) {
          void saveHistoryInCloud(user.uid, activeProfile.id, playingTitle.id, clamped).catch(
            (err) => {
              console.error(err);
              setCloudBannerError('Could not save playback progress to cloud.');
            },
          );
        }
      }
      setPlayingTitle(null);
    },
    [activeProfile.id, playingTitle, updateActiveProfile, user],
  );

  const handleCreateProfile = useCallback(
    (payload: { name: string; avatarColor: AvatarColor; isKids: boolean; preferredGenres: Genre[] }) => {
      const now = Date.now();
      const newProfile: ViewerProfile = {
        id: slugId('profile'),
        name: payload.name,
        avatarColor: payload.avatarColor,
        isKids: payload.isKids,
        preferredGenres: payload.preferredGenres,
        ratings: {},
        watchlist: [],
        history: {},
        createdAt: now,
        updatedAt: now,
      };
      setProfiles((prev) => [...prev, newProfile]);
      setActiveProfileId(newProfile.id);
      setActiveSection('home');

      if (user) {
        void createProfileInCloud(user.uid, newProfile).catch((err) => {
          console.error(err);
          setCloudBannerError('Could not create profile in cloud.');
        });
      }
    },
    [user],
  );

  const handleUpdateProfile = useCallback(
    (
      profileId: string,
      payload: { name: string; avatarColor: AvatarColor; isKids: boolean; preferredGenres: Genre[] },
    ) => {
      setProfiles((prev) =>
        prev.map((p) => (p.id === profileId ? { ...p, ...payload, updatedAt: Date.now() } : p)),
      );
      if (user) {
        void updateProfileInCloud(user.uid, profileId, payload).catch((err) => {
          console.error(err);
          setCloudBannerError('Could not update profile in cloud.');
        });
      }
    },
    [user],
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      setProfiles((prev) => {
        if (prev.length <= 1) return prev;
        const remaining = prev.filter((p) => p.id !== profileId);
        if (activeProfileId === profileId) {
          setActiveProfileId(remaining[0].id);
        }
        return remaining;
      });
      if (user) {
        void deleteProfileInCloud(user.uid, profileId).catch((err) => {
          console.error(err);
          setCloudBannerError('Could not delete profile from cloud.');
        });
      }
    },
    [activeProfileId, user],
  );

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled or failed.';
      setAuthError(msg.includes('popup-closed') ? 'Sign-in window was closed.' : 'Unable to sign in right now.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await logOut();
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const selectedRecommendation = useMemo(() => {
    if (!selectedTitle) return null;
    return (
      recById[selectedTitle.id] ??
      scoreTitleForProfile(selectedTitle, activeProfile, profiles, CATALOG_BY_ID)
    );
  }, [selectedTitle, recById, activeProfile, profiles]);

  const similarItems = useMemo(() => {
    if (!selectedTitle) return [];
    return getMoreLikeThis(selectedTitle, CATALOG, activeProfile, 6);
  }, [selectedTitle, activeProfile]);

  const secondaryRowTitle =
    secondaryGenre === primaryGenre
      ? activeProfile.isKids
        ? 'Adventure Awaits'
        : 'History & Archives'
      : secondaryGenre === 'Animation'
        ? 'Animated Favorites'
        : 'Documentaries & Discovery';

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F4F4F5] flex flex-col">
      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        activeProfile={activeProfile}
        onOpenProfiles={() => setProfilesOpen(true)}
      />

      {cloudBannerError && (
        <div
          role="alert"
          className="fixed top-[68px] md:top-16 inset-x-0 z-30 bg-[#2B1214] border-b border-red-500/30 px-5 py-2.5 text-xs text-red-200 flex items-center justify-between gap-4"
        >
          <span>{cloudBannerError}</span>
          <button
            type="button"
            onClick={() => setCloudBannerError(null)}
            aria-label="Dismiss notice"
            className="text-red-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'home' && heroRec ? (
          <>
            <HeroBanner
              recommendation={heroRec}
              inWatchlist={activeProfile.watchlist.includes(heroRec.item.id)}
              progressPercent={activeProfile.history[heroRec.item.id]?.progressPercent}
              onPlay={() => setPlayingTitle(heroRec.item)}
              onMoreInfo={() => setSelectedTitle(heroRec.item)}
              onToggleWatchlist={() => handleToggleWatchlist(heroRec.item.id)}
            />

            <div className="-mt-6 md:-mt-10 relative z-10 pb-12 space-y-1">
              {continueWatchingEntries.length > 0 && (
                <MediaRow
                  title={`Continue Watching for ${activeProfile.name}`}
                  entries={continueWatchingEntries}
                  onSelect={setSelectedTitle}
                />
              )}

              <MediaRow
                title={`Top Picks for ${activeProfile.name}`}
                subtitle={
                  activeProfile.isKids
                    ? 'Family-safe titles ranked for your profile'
                    : 'Ranked live from your ratings, genres, and similar viewers'
                }
                entries={topPicksEntries}
                onSelect={setSelectedTitle}
              />

              {becauseYouWatched && (
                <MediaRow
                  title={`Because You ${
                    activeProfile.ratings[becauseYouWatched.anchor.id] === 2
                      ? 'Loved'
                      : activeProfile.ratings[becauseYouWatched.anchor.id] === 1
                        ? 'Liked'
                        : 'Watched'
                  } ${becauseYouWatched.anchor.title}`}
                  entries={becauseYouWatched.items.map((item) => ({
                    item,
                    matchScore: recById[item.id]?.matchScore,
                    progressPercent: activeProfile.history[item.id]?.progressPercent,
                  }))}
                  onSelect={setSelectedTitle}
                />
              )}

              <MediaRow
                title="Trending Now"
                entries={trendingEntries}
                onSelect={setSelectedTitle}
              />

              <MediaRow
                title={primaryGenre}
                subtitle={`Selected from ${activeProfile.name}'s favorite genres`}
                entries={primaryGenreEntries}
                onSelect={setSelectedTitle}
              />

              <MediaRow
                title={secondaryRowTitle}
                entries={secondaryGenreEntries}
                onSelect={setSelectedTitle}
              />
            </div>
          </>
        ) : (
          <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-28 md:pt-28 pb-16">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h1 className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight">
                  {activeSection === 'series'
                    ? 'Series'
                    : activeSection === 'movies'
                      ? 'Movies'
                      : activeSection === 'mylist'
                        ? `My List`
                        : 'Search Catalog'}
                </h1>
                <p className="text-sm text-zinc-400 mt-1 tabular-nums">
                  {activeSection === 'mylist'
                    ? `${gridItems.length} saved title${gridItems.length === 1 ? '' : 's'} for ${activeProfile.name}`
                    : `${gridItems.length} title${gridItems.length === 1 ? '' : 's'} ranked for ${activeProfile.name}${activeProfile.isKids ? ' (Kids Mode)' : ''}`}
                </p>
              </div>

              {activeSection === 'search' && (
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:w-80">
                    <label htmlFor="catalog-search-input" className="sr-only">
                      Search by title, genre, director, cast, or mood
                    </label>
                    <SearchIcon
                      aria-hidden="true"
                      className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    />
                    <input
                      id="catalog-search-input"
                      type="search"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Title, director, cast, or mood..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#141418] border border-white/15 focus:border-white/45 focus:outline-none text-sm text-white placeholder:text-zinc-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {activeSection !== 'mylist' && (
              <div className="flex flex-wrap items-center gap-2 mb-8">
                {activeSection === 'search' && (
                  <div
                    role="group"
                    aria-label="Filter by format"
                    className="inline-flex items-center p-1 bg-[#141418] border border-white/10 rounded-lg mr-2"
                  >
                    {(['all', 'series', 'movie'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSearchTypeFilter(t)}
                        aria-pressed={searchTypeFilter === t}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          searchTypeFilter === t
                            ? 'bg-white text-[#0A0A0C]'
                            : 'text-zinc-300 hover:text-white'
                        }`}
                      >
                        {t === 'all' ? 'All' : t === 'series' ? 'Series' : 'Movies'}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setGenreFilter('all')}
                  aria-pressed={genreFilter === 'all'}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                    genreFilter === 'all'
                      ? 'bg-[#E50914] border-[#E50914] text-white'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  All Genres
                </button>
                {availableGenres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setGenreFilter(genre)}
                    aria-pressed={genreFilter === genre}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      genreFilter === genre
                        ? 'bg-[#E50914] border-[#E50914] text-white'
                        : 'bg-white/5 border-white/10 text-zinc-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            )}

            {gridItems.length === 0 ? (
              <div className="bg-[#141418] border border-white/10 rounded-2xl p-12 text-center max-w-lg mx-auto mt-10">
                <h2 className="font-display text-xl font-semibold text-white mb-2">
                  {activeSection === 'mylist' ? 'Your list is empty' : 'No matching titles'}
                </h2>
                <p className="text-sm text-zinc-400 mb-6">
                  {activeSection === 'mylist'
                    ? 'Save movies or series from any detail view to keep them ready here.'
                    : 'Try adjusting your search keywords or selecting a different genre.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (activeSection === 'mylist') {
                      handleNavigate('home');
                    } else {
                      setSearchQuery('');
                      setGenreFilter('all');
                      setSearchTypeFilter('all');
                    }
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#F4F4F5] text-[#0A0A0C] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
                >
                  {activeSection === 'mylist' ? 'Browse recommendations' : 'Reset filters'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {gridItems.map((rec) => {
                  const progress = activeProfile.history[rec.item.id]?.progressPercent;
                  return (
                    <button
                      key={rec.item.id}
                      type="button"
                      onClick={() => setSelectedTitle(rec.item)}
                      className="text-left rounded-lg overflow-hidden bg-[#141418] border border-white/[0.06] hover:border-white/25 transition-[transform,border-color] duration-200 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
                    >
                      <div className="relative aspect-video w-full overflow-hidden">
                        <TitleArtwork
                          item={rec.item}
                          className="w-full h-full"
                          showTypographicTitle={!rec.item.imageUrl}
                        />
                        {typeof progress === 'number' && progress > 0 && (
                          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                            <div
                              className="h-full bg-[#E50914]"
                              style={{ width: `${Math.min(100, Math.max(2, progress))}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <div className="p-3.5">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-display text-sm font-semibold text-white truncate">
                            {rec.item.title}
                          </span>
                          <span className="font-mono text-[11px] font-medium text-emerald-400 tabular-nums shrink-0">
                            {rec.matchScore}%
                          </span>
                        </div>
                        <div className="text-xs text-zinc-400 truncate mb-1 tabular-nums">
                          {rec.item.year} · {rec.item.rating} · {rec.item.genres[0]} · {rec.item.duration}
                        </div>
                        <p className="text-xs text-zinc-500 truncate">{rec.reason}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-white/[0.08] mt-8">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-zinc-300">Reelvault</span>
            <span aria-hidden="true">·</span>
            <span>Personalized streaming catalog</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setProfilesOpen(true)}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Manage Profiles
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('mylist')}
              className="hover:text-zinc-200 transition-colors cursor-pointer"
            >
              My List
            </button>
            <span>{authReady && user ? 'Cloud sync enabled' : 'Local preview mode'}</span>
          </div>
        </div>
      </footer>

      {selectedRecommendation && (
        <TitleDetailModal
          recommendation={selectedRecommendation}
          userRating={activeProfile.ratings[selectedRecommendation.item.id]}
          inWatchlist={activeProfile.watchlist.includes(selectedRecommendation.item.id)}
          progressPercent={activeProfile.history[selectedRecommendation.item.id]?.progressPercent}
          similarItems={similarItems}
          onClose={() => setSelectedTitle(null)}
          onPlay={(item) => {
            setSelectedTitle(null);
            setPlayingTitle(item);
          }}
          onToggleWatchlist={handleToggleWatchlist}
          onRate={handleRateTitle}
          onSelectSimilar={(sim) => setSelectedTitle(sim)}
        />
      )}

      {playingTitle && (
        <PlayerModal
          item={playingTitle}
          initialProgressPercent={activeProfile.history[playingTitle.id]?.progressPercent ?? 0}
          onClose={handleClosePlayer}
        />
      )}

      {profilesOpen && (
        <ProfilesModal
          profiles={profiles}
          activeProfileId={activeProfile.id}
          user={user}
          authBusy={authBusy}
          authError={authError}
          onClose={() => setProfilesOpen(false)}
          onSelectProfile={(id) => {
            setActiveProfileId(id);
            setGenreFilter('all');
          }}
          onCreateProfile={handleCreateProfile}
          onUpdateProfile={handleUpdateProfile}
          onDeleteProfile={handleDeleteProfile}
          onSignInGoogle={handleSignInGoogle}
          onSignOut={handleSignOut}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ReelvaultApp />
    </ErrorBoundary>
  );
}
