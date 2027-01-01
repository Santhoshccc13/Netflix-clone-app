import { useEffect } from 'react';
import { Check, Heart, Play, Plus, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import type { MediaTitle, RatingScore, RecommendedTitle } from '../types/media';
import { TitleArtwork } from './TitleArtwork';

interface TitleDetailModalProps {
  recommendation: RecommendedTitle;
  userRating?: RatingScore;
  inWatchlist: boolean;
  progressPercent?: number;
  similarItems: { item: MediaTitle; similarity: number }[];
  onClose: () => void;
  onPlay: (item: MediaTitle) => void;
  onToggleWatchlist: (titleId: string) => void;
  onRate: (titleId: string, score: RatingScore | null) => void;
  onSelectSimilar: (item: MediaTitle) => void;
}

export function TitleDetailModal({
  recommendation,
  userRating,
  inWatchlist,
  progressPercent,
  similarItems,
  onClose,
  onPlay,
  onToggleWatchlist,
  onRate,
  onSelectSimilar,
}: TitleDetailModalProps) {
  const { item, matchScore, reason, breakdown } = recommendation;
  const hasProgress = typeof progressPercent === 'number' && progressPercent > 2 && progressPercent < 95;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const handleRatingClick = (score: RatingScore) => {
    onRate(item.id, userRating === score ? null : score);
  };

  const breakdownRows = [
    { label: 'Genre affinity', value: breakdown.genreAffinity },
    { label: 'Mood & direction', value: breakdown.moodMatch },
    { label: 'Similar viewers', value: breakdown.similarViewers },
    { label: 'Overall acclaim', value: breakdown.baseQuality },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 backdrop-blur-sm p-0 sm:p-6 md:p-10"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="title-detail-heading"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-[#121216] sm:rounded-2xl overflow-hidden border border-white/10 shadow-2xl my-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close title details"
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Widescreen header */}
        <div className="relative aspect-[16/9] sm:max-h-[380px] w-full bg-[#0A0A0C]">
          <TitleArtwork
            item={item}
            className="w-full h-full"
            showTypographicTitle={!item.imageUrl}
            priority
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#121216] via-[#121216]/35 to-transparent"
          />

          <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
            <p className="text-xs font-medium text-zinc-200 mb-1.5">{reason}</p>
            <h2
              id="title-detail-heading"
              className="font-display text-3xl md:text-4xl font-bold text-white tracking-tight mb-4"
            >
              {item.title}
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onPlay(item)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F4F4F5] text-[#0A0A0C] text-sm font-semibold hover:bg-white transition-colors min-h-[40px] cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>{hasProgress ? 'Resume' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(item.id)}
                aria-pressed={inWatchlist}
                aria-label={inWatchlist ? 'Remove from My List' : 'Add to My List'}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors min-h-[40px] cursor-pointer"
              >
                {inWatchlist ? (
                  <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Plus className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{inWatchlist ? 'In My List' : 'My List'}</span>
              </button>

              <div className="flex items-center gap-1 ml-0 sm:ml-2">
                <button
                  type="button"
                  onClick={() => handleRatingClick(-1)}
                  aria-pressed={userRating === -1}
                  aria-label="Not for me"
                  title="Not for me"
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center border transition-colors cursor-pointer ${
                    userRating === -1
                      ? 'bg-[#E50914]/20 border-[#E50914] text-[#F87171]'
                      : 'bg-white/5 border-white/15 text-zinc-200 hover:border-white/40'
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRatingClick(1)}
                  aria-pressed={userRating === 1}
                  aria-label="Like this title"
                  title="Like"
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center border transition-colors cursor-pointer ${
                    userRating === 1
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/5 border-white/15 text-zinc-200 hover:border-white/40'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRatingClick(2)}
                  aria-pressed={userRating === 2}
                  aria-label="Love this title"
                  title="Love it"
                  className={`w-10 h-10 rounded-full inline-flex items-center justify-center border transition-colors cursor-pointer ${
                    userRating === 2
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-white/5 border-white/15 text-zinc-200 hover:border-white/40'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${userRating === 2 ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 md:p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-300 tabular-nums">
                <span className="font-mono font-medium text-emerald-400">{matchScore}% match</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span>{item.year}</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span>{item.rating}</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span>{item.duration}</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span>{item.quality}</span>
              </div>

              <p className="text-base text-zinc-100 leading-relaxed">{item.synopsis}</p>
              <p className="text-sm italic text-zinc-400">“{item.tagline}”</p>

              {hasProgress && (
                <div className="pt-1 max-w-sm">
                  <div className="flex items-center justify-between text-xs text-zinc-400 mb-1.5 tabular-nums">
                    <span>Watched</span>
                    <span>{Math.round(progressPercent!)}%</span>
                  </div>
                  <div className="h-1 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E50914]"
                      style={{ width: `${Math.min(100, progressPercent!)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 text-sm border-t md:border-t-0 md:border-l border-white/10 pt-5 md:pt-0 md:pl-6">
              <div>
                <span className="text-zinc-500">Director: </span>
                <span className="text-zinc-200">{item.director}</span>
              </div>
              <div>
                <span className="text-zinc-500">Cast: </span>
                <span className="text-zinc-200">{item.cast.join(', ')}</span>
              </div>
              <div>
                <span className="text-zinc-500">Genres: </span>
                <span className="text-zinc-200">{item.genres.join(' · ')}</span>
              </div>
              <div>
                <span className="text-zinc-500">Mood: </span>
                <span className="text-zinc-200">{item.moods.join(' · ')}</span>
              </div>
            </div>
          </div>

          {/* Transparent Recommendation Breakdown */}
          <div className="border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <h3 className="font-display text-base font-semibold text-white">
                Why this matches your profile
              </h3>
              <span className="text-xs text-zinc-400 tabular-nums">
                Ratings update your rankings immediately
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {breakdownRows.map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">{row.label}</span>
                    <span className="font-mono text-zinc-200 tabular-nums">{row.value}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E50914] rounded-full transition-[width] duration-300"
                      style={{ width: `${row.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* More Like This */}
          {similarItems.length > 0 && (
            <div className="border-t border-white/10 pt-6">
              <h3 className="font-display text-base font-semibold text-white mb-4">More Like This</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {similarItems.map(({ item: sim }) => (
                  <button
                    key={sim.id}
                    type="button"
                    onClick={() => onSelectSimilar(sim)}
                    className="text-left rounded-lg overflow-hidden bg-[#19191F] border border-white/[0.06] hover:border-white/25 transition-colors cursor-pointer"
                  >
                    <div className="aspect-video w-full overflow-hidden">
                      <TitleArtwork
                        item={sim}
                        className="w-full h-full"
                        showTypographicTitle={!sim.imageUrl}
                      />
                    </div>
                    <div className="p-3">
                      <div className="font-display text-sm font-semibold text-zinc-100 truncate mb-0.5">
                        {sim.title}
                      </div>
                      <div className="text-xs text-zinc-400 truncate tabular-nums">
                        {sim.year} · {sim.genres[0]} · {sim.duration}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
