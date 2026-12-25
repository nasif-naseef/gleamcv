// The editor's icons: 24 grid, 1.9 stroke, round caps. Drawn here so nothing is fetched.
const PATHS = {
  check: <path d="M5 12.5 10 17.5 19 7.5" />,
  save: <path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14" />,
  letter: <path d="M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6" />,
  next: <path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5" />,
  down: <path d="m7 10 5 5 5-5" />,
  up: <path d="m7 14 5-5 5 5" />,
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  x: <path d="m7 7 10 10M17 7 7 17" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" />
    </>
  ),
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.5 11v5M13.5 11v5" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.6" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  back: <path d="M9 7 4.5 11.5 9 16M5 11.5h8.5a4.5 4.5 0 0 1 0 9H11" />,
  menu: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  spark: <path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.4l-1.9-5.6L4.5 10.9 10.1 9 12 3.5ZM18.5 16.5l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6.6-1.7Z" />,
  file: (
    <>
      <path d="M7 3.5h6.5L18 8v12.5H7V3.5Z" />
      <path d="M13.5 3.5V8H18" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  // A clock turning back: the history of changes (the save status opens Your changes).
  history: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.8" />
      <path d="M4.5 4.8v4h4M12 8v4.3l3 1.7" />
    </>
  ),
  look: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17" fill="currentColor" stroke="none" />
    </>
  ),
};

export function Icon({ name, size = 20, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {PATHS[name]}
    </svg>
  );
}
