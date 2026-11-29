const PATHS = {
  front: (
    <>
      <rect x="4.5" y="3" width="15" height="18" rx="4" />
      <rect x="7.5" y="9" width="9" height="8" rx="1.5" />
      <path d="M7 6.5h10" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3 3 8l9 5 9-5-9-5Z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  drawer: (
    <>
      <rect x="3" y="4" width="18" height="8" rx="2" />
      <rect x="3" y="12" width="18" height="8" rx="2" />
      <path d="M10 16h4" />
    </>
  ),
  wind: (
    <>
      <path d="M3 8h10a3 3 0 1 0-3-3" />
      <path d="M3 12h15a3 3 0 1 1-3 3" />
      <path d="M3 16h7" />
    </>
  ),
  straps: (
    <>
      <path d="M8 3v8l-3 10" />
      <path d="M16 3v8l3 10" />
      <path d="M8 12h8" />
      <rect x="10.5" y="10.5" width="3" height="3" rx="0.6" />
    </>
  ),
  handle: (
    <>
      <path d="M7.5 12V9a4.5 4.5 0 0 1 9 0v3" />
      <rect x="4" y="12" width="16" height="9" rx="3" />
    </>
  ),
  fold: (
    <>
      <path d="M4 12h16" />
      <path d="M12 3v6m0 0-2.5-2.5M12 9l2.5-2.5" />
      <path d="M12 21v-6m0 0-2.5 2.5M12 15l2.5 2.5" />
    </>
  ),
  pocket: (
    <>
      <rect x="6" y="9" width="12" height="12" rx="2.5" />
      <path d="M9.5 9V4.5h5V9" />
      <path d="M6 13h12" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" />,
  pause: (
    <>
      <path d="M8.5 5v14" />
      <path d="M15.5 5v14" />
    </>
  ),
  reset: (
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4.5h4.5" />
    </>
  ),
  rotate: (
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4v4.5h-4.5" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </>
  ),
  ruler: (
    <>
      <path d="m3.5 16.5 13-13 4 4-13 13-4-4Z" />
      <path d="m7.5 12.5 2 2M10.5 9.5l2 2M13.5 6.5l2 2" />
    </>
  ),
  dots: (
    <>
      <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      <circle cx="12" cy="12" r="7.5" />
    </>
  ),
  box: (
    <>
      <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5v-9Z" />
      <path d="m3 7.5 9 4.5 9-4.5" />
      <path d="M12 12v9" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 20h14" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6 6 18" />,
  chevL: <path d="m14.5 6-6 6 6 6" />,
  chevR: <path d="m9.5 6 6 6-6 6" />,
  shield: (
    <>
      <path d="M12 3l7.5 3v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6L12 3Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  feather: (
    <>
      <path d="M20 4C12 4 6 9 6 17v3" />
      <path d="M6 16c6 0 10-3 11.5-8" />
      <path d="M10 12.5h5" />
    </>
  ),
  base: (
    <>
      <path d="M12 3 3 7.5l9 4.5 9-4.5L12 3Z" />
      <path d="M3 7.5v9L12 21l9-4.5v-9" />
    </>
  ),
  paw: (
    <>
      <ellipse cx="12" cy="16" rx="4.2" ry="3.6" fill="currentColor" stroke="none" />
      <ellipse cx="6" cy="10.5" rx="1.9" ry="2.4" fill="currentColor" stroke="none" />
      <ellipse cx="18" cy="10.5" rx="1.9" ry="2.4" fill="currentColor" stroke="none" />
      <ellipse cx="9.3" cy="6.3" rx="1.9" ry="2.5" fill="currentColor" stroke="none" />
      <ellipse cx="14.7" cy="6.3" rx="1.9" ry="2.5" fill="currentColor" stroke="none" />
    </>
  ),
  hand: (
    <>
      <path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V11" />
      <path d="M11 10.5V4a1.5 1.5 0 0 1 3 0v6.5" />
      <path d="M14 10.5V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L3 15.5a1.6 1.6 0 0 1 2.6-1.8L8 16" />
    </>
  ),
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  )
}
