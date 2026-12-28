import { botById } from '../lib/bots';
import type { Color } from '../lib/types';
import { BotFace, PersonFace } from './BotFace';
export function Face({ name, label, level, color, size = 40 }: { name: string; label?: string; level?: number; color: Color; size?: number }) {
  return level ? <BotFace bot={botById(level)} size={size} /> : <PersonFace initial={(label ?? name)[0]} size={size} tone={name === 'You' ? 'you' : color} />;
}
