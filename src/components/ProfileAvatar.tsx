import { AVATAR_COLOR_OPTIONS, type AvatarColor } from '../types/media';

interface ProfileAvatarProps {
  name: string;
  color: AvatarColor;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  sm: 'w-7 h-7 text-xs rounded-md',
  md: 'w-9 h-9 text-sm rounded-md',
  lg: 'w-14 h-14 text-xl rounded-lg',
  xl: 'w-20 h-20 text-3xl rounded-xl',
};

export function ProfileAvatar({ name, color, size = 'md', className = '' }: ProfileAvatarProps) {
  const palette = AVATAR_COLOR_OPTIONS.find((opt) => opt.id === color) ?? AVATAR_COLOR_OPTIONS[0];
  const initial = (name.trim().charAt(0) || 'V').toUpperCase();

  return (
    <div
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} ${palette.bgClass} ${className} relative inline-flex items-center justify-center font-display font-semibold text-white shrink-0 select-none overflow-hidden shadow-inner`}
    >
      <div className="absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/20" />
      <span className="relative z-10">{initial}</span>
    </div>
  );
}
