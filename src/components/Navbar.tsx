import { useEffect, useState } from 'react';
import type { ViewerProfile } from '../types/media';
import { ProfileAvatar } from './ProfileAvatar';

export type NavSection = 'home' | 'series' | 'movies' | 'mylist' | 'search';

interface NavbarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  activeProfile: ViewerProfile;
  onOpenProfiles: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'series', label: 'Series' },
  { id: 'movies', label: 'Movies' },
  { id: 'mylist', label: 'My List' },
  { id: 'search', label: 'Search' },
];

export function Navbar({ activeSection, onNavigate, activeProfile, onOpenProfiles }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 ${
        scrolled
          ? 'bg-[#0A0A0C]/95 backdrop-blur-md border-b border-white/10'
          : 'bg-gradient-to-b from-[#0A0A0C]/95 via-[#0A0A0C]/70 to-transparent'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-display text-xl md:text-2xl font-bold tracking-tight text-[#E50914] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white cursor-pointer"
        >
          Reelvault
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white cursor-pointer ${
                  active ? 'text-white' : 'text-zinc-300 hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-1 h-[2px] bg-[#E50914] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single active profile switcher action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenProfiles}
            aria-label={`Switch profile (active: ${activeProfile.name})`}
            className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white/10 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
          >
            <ProfileAvatar name={activeProfile.name} color={activeProfile.avatarColor} size="sm" />
            <span className="hidden sm:inline text-sm font-medium text-zinc-100 max-w-[110px] truncate">
              {activeProfile.name}
            </span>
          </button>
        </div>
      </div>

      {/* Compact mobile nav strip (keeps total sticky height <= 15% of 844px) */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-5 px-5 pb-2.5 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`text-[13px] font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors ${
                active ? 'text-white border-[#E50914]' : 'text-zinc-300 border-transparent'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
