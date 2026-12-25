import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import type { GameNode, GameTree, Label } from '../lib/types';
import { LabelBadge } from './LabelBadge';

interface Props { tree: GameTree; current: string; onSelect: (id: string) => void; labels?: Record<string, Label>; result?: string; empty?: ReactNode }

/** Main line in two columns, with side variations indented underneath. */
export function MoveList({ tree, current, onSelect, labels = {}, result, empty }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = box.current;
    if (!b) return;
    const show = () => {
      const c = b.querySelector<HTMLElement>('[aria-current]');
      // On phones the whole panel scrolls instead of the list.
      const view = getComputedStyle(b).overflowY === 'visible' ? b.closest<HTMLElement>('[role=tabpanel], .puzzle-panel') : b;
      if (!view) return;
      if (!c) { if (view === b) b.scrollTop = 0; return; }
      const r = c.getBoundingClientRect(), q = view.getBoundingClientRect();
      if (r.top < q.top + 8) view.scrollTop += r.top - q.top - 40;
      else if (r.bottom > q.bottom - 8) view.scrollTop += r.bottom - q.bottom + 40;
    };
    show();
    // The list shrinks when something above it, such as the opening name, arrives late.
    const ro = new ResizeObserver(show); ro.observe(b);
    return () => ro.disconnect();
  }, [current, tree]);

  const btn = (n: GameNode) => (
    <button key={n.id} className="mv" aria-current={n.id === current || undefined} onClick={() => onSelect(n.id)}>
      <span>{n.san}</span>{labels[n.id] && <LabelBadge label={labels[n.id]} size={18} />}
    </button>
  );
  const inline = (id: string, first: boolean): ReactNode => {
    const n = tree.nodes[id];
    const [main, ...alts] = n.children;
    return (
      <Fragment key={id}>
        {(n.ply % 2 === 1 || first) && <span className="no">{Math.ceil(n.ply / 2)}{n.ply % 2 ? '.' : '…'}</span>}{btn(n)}
        {alts.map((a) => <span key={a} className="sub">({inline(a, true)})</span>)}
        {main && inline(main, alts.length > 0)}
      </Fragment>
    );
  };

  const rows: ReactNode[] = [];
  let id: string | undefined = tree.nodes[tree.root].children[0], alts = tree.nodes[tree.root].children.slice(1);
  let row: { no: number; w?: ReactNode; b?: ReactNode } | null = null;
  const flush = () => { if (row) rows.push(<div className="row" key={'r' + rows.length}><span className="no">{row.no}</span>{row.w ?? <span className="mv gap">…</span>}{row.b ?? <span />}</div>); row = null; };
  while (id) {
    const n: GameNode = tree.nodes[id];
    if (n.ply % 2 === 1) { flush(); row = { no: Math.ceil(n.ply / 2), w: btn(n) }; }
    else row = { no: Math.ceil(n.ply / 2), w: (row as { w?: ReactNode } | null)?.w, b: btn(n) };
    if (n.ply % 2 === 0) flush();
    if (alts.length) { flush(); rows.push(<div className="vars" key={'v' + n.id}>{alts.map((a) => <div key={a}>{inline(a, true)}</div>)}</div>); }
    if (n.comment) { flush(); rows.push(<p className="remark" key={'c' + n.id}>{n.comment}</p>); }
    alts = n.children.slice(1);
    id = n.children[0];
  }
  flush();
  return (
    <div className="movelist" ref={box} role="group" aria-label="Moves">
      {rows.length ? rows : <div className="empty-note">{empty ?? 'No moves yet.'}</div>}
      {result && result !== '*' && <div className="result">{result.replace('1/2-1/2', '½–½').replace('-', '–')}</div>}
    </div>
  );
}
