import { Check, Info, Play, Plus } from 'lucide-react';
import type { RecommendedTitle } from '../types/media';
import { TitleArtwork } from './TitleArtwork';

interface HeroBannerProps {
  recommendation: RecommendedTitle;
  inWatchlist: boolean;
  progressPercent?: number;
  onPlay: () => void;
  onMoreInfo: () => void;
  onToggleWatchlist: () => void;
}

export function HeroBanner({
  recommendation,
  inWatchlist,
  progressPercent,
  onPlay,
  onMoreInfo,
  onToggleWatchlist,
}: HeroBannerProps) {
  const { item, matchScore, reason } = recommendation;
  const hasProgress = typeof progressPercent === 'number' && progressPercent > 2 && progressPercent < 95;

  return (
    <section
      aria-label="Featured recommendation"
      className="relative w-full min-h-[72vh] md:min-h-[82vh] max-h-[820px] flex items-end overflow-hidden bg-[#0A0A0C]"
    >
      {/* Background artwork */}
      <div className="absolute inset-0">
        <TitleArtwork
          item={item}
          className="w-full h-full"
          showTypographicTitle={false}
          priority
        />
        {/* Measured scrims ensuring >= 4.5:1 text contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0A0A0C] via-[#0A0A0C]/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/40 to-[#0A0A0C]/45"
        />
      </div>

      {/* Foreground editorial copy */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 md:px-10 pt-28 pb-12 md:pb-20">
        <div className="max-w-xl">
          <p className="text-xs md:text-sm font-medium text-zinc-200 tracking-wide mb-3">
            {reason}
          </p>

          <h1
            className="font-display font-bold tracking-tight text-white leading-[1.05] mb-4"
            style={{
              fontSize: 'clamp(2.4rem, 5vw, 4.25rem)',
              textWrap: 'balance',
            }}
          >
            {item.title}
          </h1>

          {/* Clean unboxed metadata row (zero pills) */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs md:text-sm text-zinc-200 mb-4 tabular-nums">
            <span className="font-mono font-medium text-emerald-400">{matchScore}% match</span>
            <span aria-hidden="true" className="text-zinc-500">·</span>
            <span>{item.year}</span>
            <span aria-hidden="true" className="text-zinc-500">·</span>
            <span>{item.rating}</span>
            <span aria-hidden="true" className="text-zinc-500">·</span>
            <span>{item.duration}</span>
            <span aria-hidden="true" className="text-zinc-500">·</span>
            <span className="text-zinc-300">{item.quality}</span>
          </div>

          <p className="text-sm md:text-base text-zinc-200/95 leading-relaxed mb-6 md:mb-7 max-w-[54ch] line-clamp-3">
            {item.synopsis}
          </p>

          {/* Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onPlay}
              className="inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-[#F4F4F5] text-[#0A0A0C] text-sm font-semibold hover:bg-white transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{hasProgress ? 'Resume' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={onMoreInfo}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-medium backdrop-blur-sm transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              <Info className="w-4 h-4" aria-hidden="true" />
              <span>More Info</span>
            </button>

            <button
              type="button"
              onClick={onToggleWatchlist}
              aria-pressed={inWatchlist}
              aria-label={inWatchlist ? `Remove ${item.title} from My List` : `Add ${item.title} to My List`}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg bg-transparent border border-white/25 hover:border-white/55 hover:bg-white/10 text-white text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[44px] min-w-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              {inWatchlist ? (
                <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{inWatchlist ? 'In My List' : 'My List'}</span>
            </button>
          </div>

          {hasProgress && (
            <div className="mt-5 max-w-xs">
              <div className="flex items-center justify-between text-xs text-zinc-300 mb-1.5 tabular-nums">
                <span>Continue watching</span>
                <span>{Math.round(progressPercent!)}%</span>
              </div>
              <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E50914] rounded-full"
                  style={{ width: `${Math.min(100, progressPercent!)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
