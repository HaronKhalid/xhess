import { Component, type ReactNode } from 'react';
import { Icon } from './Icon';

/** A screen that crashes shows a way out instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  /** Drops the unfinished game and the analysis board, the two things a screen resumes from. Finished games stay. */
  reset = () => { try { ['xhess.live', 'xhess.analysis', 'xhess.review', 'xhess.editor', 'xhess.explorer'].forEach((k) => localStorage.removeItem(k)); } catch { /* storage is blocked */ } location.hash = 'home'; location.reload(); };
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="page center" id="main"><div className="blank" role="alert"><Icon name="warn" size={44} /><h1>This screen stopped working</h1><p>Your finished games are safe. Reload first. If it happens again, clear the board you had open.</p>
        <div className="row-acts"><button className="btn primary" onClick={() => location.reload()}><Icon name="retry" />Reload</button><button className="btn" onClick={this.reset}>Clear the open board</button></div></div></main>
    );
  }
}
