import { useState } from 'react';
import type { ArtworkMotif, MediaTitle } from '../types/media';

interface TitleArtworkProps {
  item: MediaTitle;
  className?: string;
  showTypographicTitle?: boolean;
  priority?: boolean;
}

function MotifSvg({ motif, accent }: { motif: ArtworkMotif; accent: string }) {
  switch (motif) {
    case 'eclipse':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-55" aria-hidden="true">
          <circle cx="235" cy="78" r="56" fill="none" stroke={accent} strokeWidth="1.4" opacity="0.7" />
          <circle cx="235" cy="78" r="44" fill="#07090E" />
          <circle cx="235" cy="78" r="78" fill="none" stroke={accent} strokeWidth="0.6" opacity="0.25" />
          <line x1="0" y1="138" x2="320" y2="138" stroke={accent} strokeWidth="0.6" opacity="0.25" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-45" aria-hidden="true">
          <path d="M-10 110 Q 80 70, 160 110 T 330 110" fill="none" stroke={accent} strokeWidth="1.2" />
          <path d="M-10 130 Q 80 90, 160 130 T 330 130" fill="none" stroke={accent} strokeWidth="0.9" opacity="0.7" />
          <path d="M-10 150 Q 80 110, 160 150 T 330 150" fill="none" stroke={accent} strokeWidth="0.7" opacity="0.45" />
        </svg>
      );
    case 'contours':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-45" aria-hidden="true">
          <path d="M-10 150 L 90 88 L 155 118 L 235 58 L 330 128" fill="none" stroke={accent} strokeWidth="1.1" />
          <path d="M-10 165 L 105 112 L 170 135 L 245 84 L 330 144" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.55" />
          <circle cx="235" cy="58" r="3" fill={accent} />
        </svg>
      );
    case 'pillars':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-35" aria-hidden="true">
          {[42, 86, 130, 174, 218, 262].map((x, i) => (
            <rect
              key={x}
              x={x}
              y={24 + (i % 2) * 22}
              width="22"
              height="156"
              fill="none"
              stroke={accent}
              strokeWidth="0.9"
              opacity={0.35 + (i % 3) * 0.2}
            />
          ))}
        </svg>
      );
    case 'grid':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-35" aria-hidden="true">
          {[40, 80, 120, 160, 200, 240, 280].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="180" stroke={accent} strokeWidth="0.5" opacity="0.4" />
          ))}
          {[36, 72, 108, 144].map((y) => (
            <line key={y} x1="0" y1={y} x2="320" y2={y} stroke={accent} strokeWidth="0.5" opacity="0.4" />
          ))}
          <rect x="160" y="36" width="80" height="72" fill={accent} opacity="0.16" />
        </svg>
      );
    case 'aperture':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-45" aria-hidden="true">
          <circle cx="220" cy="88" r="68" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.35" />
          <circle cx="220" cy="88" r="46" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.6" />
          <circle cx="220" cy="88" r="24" fill="none" stroke={accent} strokeWidth="0.9" opacity="0.85" />
          <line x1="140" y1="88" x2="300" y2="88" stroke={accent} strokeWidth="0.5" opacity="0.35" />
          <line x1="220" y1="10" x2="220" y2="168" stroke={accent} strokeWidth="0.5" opacity="0.35" />
        </svg>
      );
    case 'ripple':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-45" aria-hidden="true">
          {[18, 36, 56, 78, 102].map((r, i) => (
            <circle
              key={r}
              cx="248"
              cy="90"
              r={r}
              fill="none"
              stroke={accent}
              strokeWidth="1"
              opacity={0.75 - i * 0.13}
            />
          ))}
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-40" aria-hidden="true">
          <polygon points="210,24 285,150 135,150" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.7" />
          <polygon points="210,48 265,140 155,140" fill={accent} opacity="0.1" />
        </svg>
      );
    case 'arc':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-45" aria-hidden="true">
          <path d="M -20 170 A 210 150 0 0 1 340 170" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.6" />
          <path d="M 20 170 A 160 112 0 0 1 300 170" fill="none" stroke={accent} strokeWidth="0.8" opacity="0.4" />
          <circle cx="242" cy="64" r="6" fill={accent} opacity="0.8" />
        </svg>
      );
    case 'stripes':
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-35" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line
              key={i}
              x1={150 + i * 32}
              y1="0"
              x2={70 + i * 32}
              y2="180"
              stroke={accent}
              strokeWidth={i === 2 ? '2' : '0.8'}
              opacity={i === 2 ? '0.85' : '0.35'}
            />
          ))}
        </svg>
      );
    case 'horizon':
    default:
      return (
        <svg viewBox="0 0 320 180" className="w-full h-full opacity-45" aria-hidden="true">
          <line x1="0" y1="108" x2="320" y2="108" stroke={accent} strokeWidth="1.1" opacity="0.7" />
          <circle cx="220" cy="108" r="34" fill={accent} opacity="0.14" />
          <line x1="0" y1="124" x2="320" y2="124" stroke={accent} strokeWidth="0.6" opacity="0.35" />
          <line x1="0" y1="142" x2="320" y2="142" stroke={accent} strokeWidth="0.5" opacity="0.2" />
        </svg>
      );
  }
}

export function TitleArtwork({
  item,
  className = '',
  showTypographicTitle = true,
  priority = false,
}: TitleArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(item.imageUrl) && !imgFailed;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-[#141418] ${className}`}>
        <img
          src={item.imageUrl}
          alt={`${item.title} key artwork`}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden select-none ${className}`}
      style={{
        background: `linear-gradient(135deg, ${item.posterTheme.from} 0%, ${item.posterTheme.via} 56%, ${item.posterTheme.to} 100%)`,
      }}
    >
      <div className="absolute inset-0">
        <MotifSvg motif={item.posterTheme.motif} accent={item.posterTheme.accent} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
      {showTypographicTitle && (
        <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col justify-end">
          <span
            className="font-mono text-[10px] font-medium tracking-wider uppercase opacity-85 mb-1 tabular-nums"
            style={{ color: item.posterTheme.accent }}
          >
            {item.genres[0]} · {item.year}
          </span>
          <span className="text-xs font-medium leading-snug text-white/85 line-clamp-2 max-w-[90%]">
            {item.tagline}
          </span>
        </div>
      )}
    </div>
  );
}
