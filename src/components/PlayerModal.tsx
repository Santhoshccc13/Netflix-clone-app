import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Captions, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import type { MediaTitle } from '../types/media';
import { TitleArtwork } from './TitleArtwork';

interface PlayerModalProps {
  item: MediaTitle;
  initialProgressPercent: number;
  onClose: (finalProgressPercent: number) => void;
}

const TOTAL_PREVIEW_SECONDS = 120;

function formatClock(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PlayerModal({ item, initialProgressPercent, onClose }: PlayerModalProps) {
  const startSeconds = Math.min(
    TOTAL_PREVIEW_SECONDS - 1,
    Math.max(0, Math.round((initialProgressPercent / 100) * TOTAL_PREVIEW_SECONDS)),
  );
  const [currentTime, setCurrentTime] = useState(startSeconds);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const latestTimeRef = useRef(currentTime);

  latestTimeRef.current = currentTime;

  const captionLines = useMemo(
    () => [
      `${item.tagline}`,
      `Directed by ${item.director} · ${item.year}`,
      item.synopsis.split('. ')[0] + '.',
      'Audio preview simulation — playback position saves to your profile.',
    ],
    [item],
  );

  const activeCaption = captionLines[Math.floor((currentTime / 14) % captionLines.length)];

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose((latestTimeRef.current / TOTAL_PREVIEW_SECONDS) * 100);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        setCurrentTime((t) => Math.min(TOTAL_PREVIEW_SECONDS, t + 10));
      } else if (e.key === 'ArrowLeft') {
        setCurrentTime((t) => Math.max(0, t - 10));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev >= TOTAL_PREVIEW_SECONDS) {
          setIsPlaying(false);
          return TOTAL_PREVIEW_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const progressPercent = (currentTime / TOTAL_PREVIEW_SECONDS) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${item.title}`}
      className="fixed inset-0 z-50 bg-black flex flex-col justify-between overflow-hidden"
    >
      {/* Ambient cinematic visual frame */}
      <div className="absolute inset-0 overflow-hidden">
        <div
          className={`w-full h-full transition-transform duration-[2400ms] ease-out ${
            isPlaying ? 'scale-105' : 'scale-100'
          }`}
        >
          <TitleArtwork
            item={item}
            className="w-full h-full opacity-85"
            showTypographicTitle={!item.imageUrl}
            priority
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/70"
        />
      </div>

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-5 md:px-10 py-5">
        <button
          type="button"
          onClick={() => onClose(progressPercent)}
          className="inline-flex items-center gap-2 text-sm font-medium text-white hover:text-zinc-200 transition-colors min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Back to browse</span>
        </button>

        <div className="text-right min-w-0">
          <p className="font-display text-sm md:text-base font-semibold text-white truncate">
            {item.title}
          </p>
          <p className="text-xs text-zinc-300 tabular-nums">
            Preview · {item.rating} · {item.quality}
          </p>
        </div>
      </div>

      {/* Subtitles overlay */}
      <div className="relative z-10 px-6 flex flex-col items-center justify-end flex-1 pb-8 pointer-events-none">
        {showCaptions && (
          <p className="max-w-2xl text-center text-sm md:text-lg font-medium text-white bg-black/60 backdrop-blur-sm px-4 py-2 rounded-md">
            {activeCaption}
          </p>
        )}
      </div>

      {/* Transport controls */}
      <div className="relative z-10 px-5 md:px-10 pb-8 space-y-4">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-zinc-300 tabular-nums w-10">
            {formatClock(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={TOTAL_PREVIEW_SECONDS}
            value={currentTime}
            aria-label="Seek playback position"
            onChange={(e) => setCurrentTime(Number(e.target.value))}
            className="flex-1 accent-[#E50914] h-1.5 bg-white/25 rounded-full cursor-pointer"
          />
          <span className="font-mono text-xs text-zinc-300 tabular-nums w-10 text-right">
            {formatClock(TOTAL_PREVIEW_SECONDS)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-11 h-11 rounded-full bg-white text-[#0A0A0C] hover:bg-zinc-200 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => setCurrentTime((t) => Math.max(0, t - 10))}
              aria-label="Rewind 10 seconds"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentTime((t) => Math.min(TOTAL_PREVIEW_SECONDS, t + 10))}
              aria-label="Forward 10 seconds"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              aria-pressed={isMuted}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCaptions((c) => !c)}
            aria-label="Toggle captions"
            aria-pressed={showCaptions}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showCaptions ? 'bg-white/20 text-white' : 'bg-white/5 text-zinc-400 hover:text-white'
            }`}
          >
            <Captions className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Captions</span>
          </button>
        </div>
      </div>
    </div>
  );
}
