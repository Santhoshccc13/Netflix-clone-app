import { useEffect, useState, type FormEvent } from 'react';
import { Cloud, LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ALL_GENRES,
  AVATAR_COLOR_OPTIONS,
  MAX_PREFERRED_GENRES,
  PROFILE_NAME_MAX_LENGTH,
  validateProfileInput,
  type AvatarColor,
  type Genre,
  type ViewerProfile,
} from '../types/media';
import { ProfileAvatar } from './ProfileAvatar';

interface ProfilesModalProps {
  profiles: ViewerProfile[];
  activeProfileId: string;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  onClose: () => void;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (payload: {
    name: string;
    avatarColor: AvatarColor;
    isKids: boolean;
    preferredGenres: Genre[];
  }) => void;
  onUpdateProfile: (
    profileId: string,
    payload: {
      name: string;
      avatarColor: AvatarColor;
      isKids: boolean;
      preferredGenres: Genre[];
    },
  ) => void;
  onDeleteProfile: (profileId: string) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

type ModalView = 'switch' | 'manage' | 'form';

export function ProfilesModal({
  profiles,
  activeProfileId,
  user,
  authBusy,
  authError,
  onClose,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onDeleteProfile,
  onSignInGoogle,
  onSignOut,
}: ProfilesModalProps) {
  const [view, setView] = useState<ModalView>('switch');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [avatarColor, setAvatarColor] = useState<AvatarColor>('cobalt');
  const [isKids, setIsKids] = useState(false);
  const [preferredGenres, setPreferredGenres] = useState<Genre[]>(['Sci-Fi', 'Drama']);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const openCreateForm = () => {
    setEditingId(null);
    setName('');
    setAvatarColor('cobalt');
    setIsKids(false);
    setPreferredGenres(['Sci-Fi', 'Drama']);
    setFormError(null);
    setView('form');
  };

  const openEditForm = (profile: ViewerProfile) => {
    setEditingId(profile.id);
    setName(profile.name);
    setAvatarColor(profile.avatarColor);
    setIsKids(profile.isKids);
    setPreferredGenres([...profile.preferredGenres]);
    setFormError(null);
    setView('form');
  };

  const toggleGenre = (genre: Genre) => {
    setPreferredGenres((prev) => {
      if (prev.includes(genre)) return prev.filter((g) => g !== genre);
      if (prev.length >= MAX_PREFERRED_GENRES) return prev;
      return [...prev, genre];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateProfileInput(name, preferredGenres);
    if (!validation.valid) {
      setFormError(validation.error ?? 'Invalid profile details.');
      return;
    }
    const payload = {
      name: name.trim(),
      avatarColor,
      isKids,
      preferredGenres,
    };
    if (editingId) {
      onUpdateProfile(editingId, payload);
    } else {
      onCreateProfile(payload);
    }
    setView('switch');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 backdrop-blur-md p-4 sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profiles-modal-heading"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#121216] border border-white/10 rounded-2xl p-6 md:p-8 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close profiles dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-zinc-200 inline-flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {view !== 'form' ? (
          <div>
            <h2
              id="profiles-modal-heading"
              className="font-display text-2xl md:text-3xl font-bold text-white tracking-tight mb-1"
            >
              {view === 'manage' ? 'Manage Profiles' : "Who's watching?"}
            </h2>
            <p className="text-sm text-zinc-400 mb-7">
              Recommendations, ratings, and watchlists adapt to the selected viewer.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 mb-8">
              {profiles.map((profile) => {
                const isActive = profile.id === activeProfileId;
                return (
                  <div key={profile.id} className="flex flex-col items-center text-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (view === 'manage') {
                          openEditForm(profile);
                        } else {
                          onSelectProfile(profile.id);
                          onClose();
                        }
                      }}
                      aria-label={
                        view === 'manage'
                          ? `Edit profile ${profile.name}`
                          : `Switch to ${profile.name}`
                      }
                      className={`relative group rounded-xl p-1 transition-transform duration-150 hover:scale-105 cursor-pointer ${
                        isActive ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121216]' : ''
                      }`}
                    >
                      <ProfileAvatar name={profile.name} color={profile.avatarColor} size="xl" />
                      {view === 'manage' && (
                        <span className="absolute inset-1 rounded-xl bg-black/55 flex items-center justify-center text-white">
                          <Pencil className="w-5 h-5" />
                        </span>
                      )}
                    </button>
                    <div className="min-w-0 w-full">
                      <p className="text-sm font-medium text-zinc-100 truncate">{profile.name}</p>
                      <p className="text-xs text-zinc-500 truncate">
                        {profile.isKids
                          ? 'Kids'
                          : profile.preferredGenres.slice(0, 2).join(' · ') || 'General'}
                      </p>
                    </div>

                    {view === 'manage' && profiles.length > 1 && (
                      confirmDeleteId === profile.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProfile(profile.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-medium text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(profile.id)}
                          aria-label={`Delete profile ${profile.name}`}
                          className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )
                    )}
                  </div>
                );
              })}

              {profiles.length < 6 && (
                <div className="flex flex-col items-center text-center gap-2.5">
                  <div className="p-1">
                    <button
                      type="button"
                      onClick={openCreateForm}
                      aria-label="Add new profile"
                      className="w-20 h-20 rounded-xl border border-dashed border-white/25 hover:border-white/60 hover:bg-white/5 text-zinc-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Plus className="w-7 h-7" />
                    </button>
                  </div>
                  <p className="text-sm text-zinc-400">Add profile</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteId(null);
                  setView((v) => (v === 'manage' ? 'switch' : 'manage'));
                }}
                className="px-4 py-2 rounded-lg border border-white/20 hover:border-white/50 text-sm font-medium text-zinc-100 transition-colors cursor-pointer"
              >
                {view === 'manage' ? 'Done' : 'Manage Profiles'}
              </button>

              <div className="flex items-center gap-3">
                {user ? (
                  <>
                    <span className="text-xs text-zinc-400 truncate max-w-[180px]">
                      Synced as {user.email}
                    </span>
                    <button
                      type="button"
                      onClick={onSignOut}
                      disabled={authBusy}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onSignInGoogle}
                    disabled={authBusy}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Cloud className="w-4 h-4" aria-hidden="true" />
                    <span>{authBusy ? 'Signing in...' : 'Sign in with Google to sync'}</span>
                  </button>
                )}
              </div>
            </div>

            {authError && (
              <p role="alert" className="mt-3 text-xs text-red-400">
                {authError}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div>
              <h2
                id="profiles-modal-heading"
                className="font-display text-2xl font-bold text-white tracking-tight"
              >
                {editingId ? 'Edit Profile' : 'Add Profile'}
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Pick favorite genres to personalize recommendations right away.
              </p>
            </div>

            <div className="flex items-center gap-5">
              <ProfileAvatar name={name || 'V'} color={avatarColor} size="xl" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <label htmlFor="profile-name-input" className="block text-xs font-medium text-zinc-300">
                  Name
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  maxLength={PROFILE_NAME_MAX_LENGTH}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Enter viewer name"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#1A1A21] border border-white/15 focus:border-white/50 focus:outline-none text-sm text-white placeholder:text-zinc-500"
                />
                {formError && (
                  <p role="alert" className="text-xs text-red-400">
                    {formError}
                  </p>
                )}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-zinc-300 mb-2.5">Avatar color</span>
              <div className="flex flex-wrap items-center gap-2.5">
                {AVATAR_COLOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAvatarColor(opt.id)}
                    aria-label={opt.label}
                    aria-pressed={avatarColor === opt.id}
                    className={`w-9 h-9 rounded-lg ${opt.bgClass} transition-transform cursor-pointer ${
                      avatarColor === opt.id
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121216] scale-105'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 py-3 border-y border-white/10">
              <div>
                <label htmlFor="kids-mode-toggle" className="text-sm font-medium text-white">
                  Kids Mode
                </label>
                <p className="text-xs text-zinc-400">
                  Hides TV-MA and R-rated titles from browsing and search.
                </p>
              </div>
              <input
                id="kids-mode-toggle"
                type="checkbox"
                checked={isKids}
                onChange={(e) => setIsKids(e.target.checked)}
                className="w-5 h-5 accent-[#E50914] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2.5">
                <span className="text-xs font-medium text-zinc-300">Preferred genres</span>
                <span className="text-xs text-zinc-500 tabular-nums">
                  {preferredGenres.length}/{MAX_PREFERRED_GENRES}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ALL_GENRES.map((genre) => {
                  const selected = preferredGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => toggleGenre(genre)}
                      aria-pressed={selected}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E50914] border-[#E50914] text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setView('switch')}
                className="px-4 py-2.5 rounded-lg text-sm font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#F4F4F5] text-[#0A0A0C] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Create Profile'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
