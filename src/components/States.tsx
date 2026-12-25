import type { ReactNode } from 'react';
import { Icon } from './Icon';
export function Loading({ text }: { text: string }) {
  return <div className="loading" role="status"><span className="squares4" aria-hidden="true"><i /><i /><i /><i /></span>{text}</div>;
}
export function LoadError({ text, retry }: { text: string; retry: () => void }) {
  return <div className="blank" role="alert"><Icon name="warn" size={44} /><h2>Something didn’t load</h2><p>{text}</p><button className="btn primary" onClick={retry}><Icon name="retry" />Try again</button></div>;
}
export function Empty({ icon, title, text, children }: { icon: string; title: string; text: string; children?: ReactNode }) {
  return <div className="blank"><Icon name={icon} size={44} /><h2>{title}</h2><p>{text}</p>{children}</div>;
}
