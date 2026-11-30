import { useId } from 'react';

export function LogoMark({ size = 32 }: { size?: number }) {
  // Unique per instance: a shared id breaks when the first copy sits in a hidden sidebar.
  const gid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9B7BFF" /><stop offset="1" stopColor="#4F35B5" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gid})`} />
      <ellipse cx="16" cy="16" rx="10.5" ry="6" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" transform="rotate(-28 16 16)" />
      <circle cx="16" cy="16" r="4" fill="#fff" />
      <circle cx="24.6" cy="11.4" r="2" fill="#fff" />
    </svg>
  );
}
