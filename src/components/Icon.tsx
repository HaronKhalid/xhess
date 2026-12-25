import type { ReactNode } from 'react';

const P: Record<string, ReactNode> = {
  home: <path d="M4 11.500 12 4.500l8 7V19a1 1 0 0 1-1 1h-4.500v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  play: <><path d="M12 4a3 3 0 0 1 1.800 5.400c.3 3 1.300 5 3.200 7.100H7c1.900-2.100 2.900-4.100 3.200-7.100A3 3 0 0 1 12 4z" /><path d="M6 20h12" /></>,
  analyse: <><circle cx="10.500" cy="10.500" r="6" /><path d="m15 15 5 5M8 12l2-2.500 1.500 1.500L13.500 8.500" /></>,
  puzzle: <path d="M5 8h4a2.300 2.300 0 1 1 4.500 0H18v4.200a2.300 2.300 0 1 1 0 4.300V20H5v-3.800a2.300 2.300 0 1 0 0-4.400z" />,
  library: <path d="M5 5h3.500v14H5zM8.500 5H12v14H8.500zM13.600 6l3.300-.9L20.300 18l-3.300.9z" />,
  insights: <path d="M4 20h16M7 16v-4M12 16V6M17 16v-7" />,
  friend: <><circle cx="8.500" cy="9" r="3" /><path d="M3 19c.4-3.300 2.500-5 5.500-5s5.100 1.700 5.500 5M15 6.300a3 3 0 0 1 0 5.400M17 14.500c2.200.6 3.600 2.100 4 4.500" /></>,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  more: <><circle cx="5.500" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="18.500" cy="12" r="1" /></>,
  flip: <path d="M7 4v14m0 0-3-3m3 3 3-3M17 20V6m0 0-3 3m3-3 3 3" />,
  undo: <path d="M8 5 4 9l4 4M4 9h9a6 6 0 0 1 0 12h-3" />,
  flag: <path d="M6 21V4M6 5c4-2 7 2 12 0v8c-5 2-8-2-12 0" />,
  draw: <path d="M5 9.500h14M5 14.500h14" />,
  first: <path d="M6 5v14M18 6l-7 6 7 6z" />, last: <path d="M18 5v14M6 6l7 6-7 6z" />,
  prev: <path d="m15 5-7 7 7 7" />, next: <path d="m9 5 7 7-7 7" />,
  close: <path d="m6 6 12 12M18 6 6 18" />, check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  copy: <><rect x="8.500" y="8.500" width="11" height="11" rx="2" /><path d="M15.500 8.500v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  import: <path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="m15.500 15.500 4.500 4.500" /></>,
  bulb: <path d="M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.5.400.9 1 .9 1.600h5.200c0-.6.400-1.200.9-1.600A6 6 0 0 0 12 3.500z" />,
  eye: <><path d="M3 12c2.200-4 5.200-6 9-6s6.800 2 9 6c-2.200 4-5.200 6-9 6s-6.800-2-9-6z" /><circle cx="12" cy="12" r="2.500" /></>,
  retry: <path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4.500h-4.500" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.500V12l3 2" /></>,
  engine: <><rect x="6.500" y="6.500" width="11" height="11" rx="2" /><path d="M9.500 3.500v3M14.500 3.500v3M9.500 17.500v3M14.500 17.500v3M3.500 9.500h3M3.500 14.500h3M17.500 9.500h3M17.500 14.500h3" /></>,
  flame: <path d="M12 3.500c.5 3.500 5.500 5 5.500 10a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2.200-4.500.2 1.500.8 2.300 1.800 2.500C10 8.500 10.500 5.500 12 3.500z" />,
  swap: <path d="M4 8h14m0 0-3.500-3.500M18 8l-3.500 3.500M20 16H6m0 0 3.500-3.500M6 16l3.500 3.500" />,
  warn: <path d="M12 4.500 21 19.500H3zM12 10v4.500M12 17v.2" />,
  trophy: <path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.500c0 3 1.200 4.500 3.700 4.800M16 6h3.500c0 3-1.200 4.500-3.700 4.800M12 14v3.500M8.500 20h7" />,
  link: <path d="M10 14a4 4 0 0 0 6 .4l2.500-2.500a4 4 0 0 0-5.700-5.700L11.500 7.500M14 10a4 4 0 0 0-6-.4l-2.500 2.500a4 4 0 0 0 5.700 5.700l1.300-1.300" />,
  learn: <path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13" />,
  bolt: <path d="M13 3.500 5.500 13.500H11l-1 7 7.500-10H12z" />,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r=".6" /></>,
  swords: <path d="M5 4l10.500 10.500M19 4 8.500 14.500M13.500 17l3.500-3.500M7 13.500l3.500 3.500M16.500 15.500 20 19M7.500 15.500 4 19" />,
  coach: <><circle cx="9" cy="8" r="3" /><path d="M3.500 19c.4-3.300 2.500-5 5.500-5s5.100 1.700 5.500 5M14 4.500h6.500v5H17l-2 2v-2h-1" /></>,
  down: <path d="m6 9.500 6 6 6-6" />,
};
export type IconName = keyof typeof P;
export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{P[name]}</svg>;
}
