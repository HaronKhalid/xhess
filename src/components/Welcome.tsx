import { useEffect, useState } from 'react';
import { Dialog } from './Dialog';
import { cleanName, NAME_MAX, profile } from '../lib/profile';
import { WELCOME } from '../lib/speech';
import { settings } from '../lib/state';
import { speak } from '../lib/voice';

/** Asks a newcomer's name once, then greets them by it on later visits. */
export function Welcome() {
  const { welcomed, name } = profile.use(), [typed, setTyped] = useState(name);
  useEffect(() => {
    if (!profile.get().welcomed) return;
    // Browsers only allow sound after a tap, so the greeting waits for the first one.
    const greet = () => {
      const who = cleanName(profile.get().name);
      try { if (!who || sessionStorage.getItem('xhess.greeted')) return; sessionStorage.setItem('xhess.greeted', '1'); } catch { return; }
      speak([`Welcome back, ${who}.`]);
    };
    addEventListener('click', greet, { once: true });
    return () => removeEventListener('click', greet);
  }, []);
  const start = (voice: boolean) => {
    const who = cleanName(typed);
    settings.set({ voice }); profile.set({ name: who, welcomed: true });
    try { sessionStorage.setItem('xhess.greeted', '1'); } catch { /* storage is blocked */ }
    speak([WELCOME, who ? `Nice to meet you, ${who}. Let’s play.` : 'Let’s play.']);
  };
  return (
    <Dialog open={!welcomed} onClose={() => start(false)} title="Welcome to Xhess">
      <p>Free chess to play, learn and enjoy, from Haroon.</p>
      <form className="welcome" onSubmit={(e) => { e.preventDefault(); start(true); }}>
        <label className="field" htmlFor="welcome-name"><span>What should I call you?</span><input id="welcome-name" autoFocus value={typed} maxLength={NAME_MAX} autoComplete="nickname" placeholder="Your name" onChange={(e) => setTyped(e.target.value)} /></label>
        <button className="btn primary big" type="submit">Start with voice</button>
        <button className="btn" type="button" onClick={() => start(false)}>Start quietly</button>
      </form>
    </Dialog>
  );
}
