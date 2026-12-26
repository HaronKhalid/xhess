import { useEffect, useState } from 'react';
import { Dialog } from './components/Dialog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAnnouncements } from './lib/awards';
import { Welcome } from './components/Welcome';
import { Editor } from './screens/Editor';
import { Explorer } from './screens/Explorer';
import { Licences } from './screens/Licences';
import { Progress } from './screens/Progress';
import { Icon } from './components/Icon';
import { go, useRoute, type Route } from './lib/route';
import { settings, SPEED_MS } from './lib/state';
import { Analysis } from './screens/Analysis';
import { Coaches } from './screens/Coaches';
import { Daily } from './screens/Daily';
import { PlayCoach } from './screens/PlayCoach';
import { Drill } from './screens/Drill';
import { Friend } from './screens/Friend';
import { Home } from './screens/Home';
import { Insights } from './screens/Insights';
import { Leaders } from './screens/Leaders';
import { Endgames, Learn } from './screens/Learn';
import { Lesson } from './screens/Lesson';
import { Library } from './screens/Library';
import { LiveGame } from './screens/LiveGame';
import { PlaySetup } from './screens/PlaySetup';
import { Preferences } from './screens/Preferences';
import { PuzzleHub } from './screens/PuzzleHub';
import { Puzzles } from './screens/Puzzles';
import { Battle, Rush } from './screens/Race';
import { Review } from './screens/Review';

const SCREENS: Record<Route, () => React.ReactNode> = { home: Home, play: PlaySetup, game: LiveGame, daily: Daily, playcoach: PlayCoach, analysis: Analysis, review: Review, puzzles: PuzzleHub, solve: Puzzles, rush: Rush, battle: Battle, leaders: Leaders, learn: Learn, lesson: Lesson, endgames: Endgames, drill: Drill, coaches: Coaches, insights: Insights, library: Library, friend: Friend, preferences: Preferences, editor: Editor, explorer: Explorer, progress: Progress, licences: Licences };
const NAV: { to: Route; name: string; icon: string; also?: Route[] }[] = [
  { to: 'home', name: 'Home', icon: 'home' }, { to: 'play', name: 'Play', icon: 'play', also: ['game', 'playcoach'] }, { to: 'puzzles', name: 'Puzzles', icon: 'puzzle', also: ['solve', 'daily', 'rush', 'battle', 'leaders'] }, { to: 'learn', name: 'Learn', icon: 'learn', also: ['lesson', 'endgames', 'drill', 'coaches'] },
  { to: 'analysis', name: 'Analyse', icon: 'analyse', also: ['editor', 'explorer'] }, { to: 'library', name: 'Library', icon: 'library', also: ['review'] }, { to: 'insights', name: 'Stats', icon: 'insights' }, { to: 'progress', name: 'Progress', icon: 'trophy' }, { to: 'friend', name: 'Friend', icon: 'friend' }, { to: 'preferences', name: 'Settings', icon: 'settings', also: ['licences'] },
];
/** The phone bar holds what you do most; the rest sits behind More. */
const FOOT: Route[] = ['home', 'puzzles', 'learn', 'insights'];
const MORE: Route[] = ['play', 'progress', 'analysis', 'explorer', 'editor', 'library', 'friend', 'coaches', 'leaders', 'preferences'];
const MORE_NAME: Partial<Record<Route, string>> = { play: 'Play bots', analysis: 'Analyse', library: 'My games', friend: 'Friend', coaches: 'Coaches', leaders: 'Leaderboard', preferences: 'Settings', progress: 'Progress', explorer: 'Openings', editor: 'Set up' };
const MORE_ICON: Partial<Record<Route, string>> = { coaches: 'coach', leaders: 'target', explorer: 'learn', editor: 'swap' };
/** The host page may set data-theme on the root; "Match device" follows that first, then the system. */
function deviceTheme() { const t = document.documentElement.dataset.theme; return t === 'light' || t === 'dark' ? t : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'; }

export function App() {
  const route = useRoute(), s = settings.use(), [more, setMore] = useState(false);
  const [fresh, dismiss] = useAnnouncements();
  useEffect(() => {
    const r = document.documentElement, mq = matchMedia('(prefers-color-scheme: light)');
    const f = () => { r.dataset.xhessTheme = s.theme === 'device' ? deviceTheme() : s.theme; };
    f(); r.dataset.board = s.board; r.style.setProperty('--move', SPEED_MS[s.speed] + 'ms');
    if (s.theme !== 'device') return;
    mq.addEventListener('change', f); const mo = new MutationObserver(f); mo.observe(r, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { mq.removeEventListener('change', f); mo.disconnect(); };
  }, [s.theme, s.board, s.speed]);
  useEffect(() => { setMore(false); document.getElementById('main')?.scrollTo?.(0, 0); }, [route]);
  const Screen = SCREENS[route];
  const isOn = (n: (typeof NAV)[number]) => n.to === route || !!n.also?.includes(route);
  const item = (n: (typeof NAV)[number]) => <a key={n.to} href={'#' + n.to} aria-current={isOn(n) ? 'page' : undefined}><Icon name={n.icon} size={24} /><span>{n.name}</span></a>;
  return (
    <div className={`app route-${route}`}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); const m = document.getElementById('main'); if (m) { m.tabIndex = -1; m.focus(); } }}>Skip to the board</a>
      <nav className="side" aria-label="Main"><a className="logo" href="#home" aria-label="Xhess home"><Logo /><span>Xhess</span></a>{NAV.map(item)}</nav>
      <ErrorBoundary key={route}><Screen /></ErrorBoundary>
      {route === 'home' && <Welcome />}
      <div className="toast-zone" role="status">{fresh.length > 0 && <button className="toast" onClick={() => { dismiss(); go('progress'); }}><Icon name="trophy" size={28} /><span><b>{fresh.length === 1 ? fresh[0].name : `${fresh.length} achievements earned`}</b><small>{fresh.length === 1 ? fresh[0].note : 'Tap to see them'}</small></span></button>}</div>
      <nav className="foot" aria-label="Main">{FOOT.map((id) => { const n = NAV.find((x) => x.to === id)!; return item(n); })}<button aria-haspopup="dialog" aria-current={MORE.some((id) => isOn(NAV.find((x) => x.to === id) ?? { to: id, name: '', icon: '' })) ? 'page' : undefined} onClick={() => setMore(true)}><Icon name="more" size={24} /><span>More</span></button></nav>
      <Dialog open={more} onClose={() => setMore(false)} title="More" className="sheet"><ul className="moregrid">{MORE.map((id) => { const n = NAV.find((x) => x.to === id); return <li key={id}><button onClick={() => { setMore(false); go(id); }}><Icon name={MORE_ICON[id] ?? n!.icon} size={30} /><span>{MORE_NAME[id]}</span></button></li>; })}</ul></Dialog>
    </div>
  );
}
/** The mark: a turned-wood X, one broad stroke crossed by one fine stroke, with chisel-cut ends. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="var(--ink)" d="M4 6h17v2.500h-3.300L38.600 39.500H44V42H25.500v-2.500h4L8.800 8.500H4z" />
      <path fill="var(--accent-ink)" d="M29 6h15v2.500h-5.500L27.800 20.800l-1.500-2.200 8.700-10.100H29zM4 42v-2.500h5.600l10.700-12.400 1.500 2.300-8.600 10.100H19V42z" />
    </svg>
  );
}
