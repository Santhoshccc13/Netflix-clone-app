import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { MediaTitle } from '../types/media';
import { TitleArtwork } from './TitleArtwork';

export interface MediaRowItem {
  item: MediaTitle;
  matchScore?: number;
  reason?: string;
  progressPercent?: number;
}

interface MediaRowProps {
  title: string;
  subtitle?: string;
  entries: MediaRowItem[];
  onSelect: (item: MediaTitle) => void;
}

export function MediaRow({ title, subtitle, entries, onSelect }: MediaRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (entries.length === 0) return null;

  const scrollByDirection = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(320, el.clientWidth * 0.78);
    el.scrollBy({ left: distance * direction, behavior: 'smooth' });
  };

  return (
    <section aria-label={title} className="group/row relative py-5 md:py-6">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10">
        <div className="flex items-baseline justify-between gap-4 mb-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-lg md:text-xl font-semibold text-white tracking-tight truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs md:text-sm text-zinc-400 mt-0.5 truncate">{subtitle}</p>
            )}
          </div>

          <div className="hidden md:flex items-center gap-1.5 shrink-0 opacity-70 group-hover/row:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => scrollByDirection(-1)}
              aria-label={`Scroll ${title} left`}
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-zinc-200 inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection(1)}
              aria-label={`Scroll ${title} right`}
              className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-zinc-200 inline-flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="flex gap-3.5 md:gap-4 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1 snap-x snap-mandatory"
        >
          {entries.map(({ item, matchScore, progressPercent }) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              aria-label={`Open details for ${item.title}${typeof matchScore === 'number' ? `, ${matchScore}% match` : ''}`}
              className="group/card flex-none w-[240px] sm:w-[268px] md:w-[288px] text-left snap-start rounded-lg overflow-hidden bg-[#141418] border border-white/[0.06] hover:border-white/25 transition-[transform,border-color] duration-200 ease-out hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              <div className="relative aspect-video w-full overflow-hidden">
                <TitleArtwork
                  item={item}
                  className="w-full h-full"
                  showTypographicTitle={!item.imageUrl}
                />
                {typeof progressPercent === 'number' && progressPercent > 0 && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
                    <div
                      className="h-full bg-[#E50914]"
                      style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="px-3.5 py-3">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display text-sm font-semibold text-zinc-100 truncate">
                    {item.title}
                  </span>
                  {typeof matchScore === 'number' && (
                    <span className="font-mono text-[11px] font-medium text-emerald-400 tabular-nums shrink-0">
                      {matchScore}%
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 truncate tabular-nums">
                  <span>{item.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.genres[0]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.duration}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
