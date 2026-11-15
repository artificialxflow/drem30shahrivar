type Props = {
  name?: string | null;
  size?: 'sm' | 'md';
  className?: string;
};

export function ProfileAvatar({ name, size = 'md', className = '' }: Props) {
  const label = (name || '؟').trim().charAt(0) || '؟';
  const dim = size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-slate-200 text-slate-700 font-bold border-2 border-white shadow-sm ${dim} ${className}`}
      aria-hidden
    >
      {label}
    </span>
  );
}