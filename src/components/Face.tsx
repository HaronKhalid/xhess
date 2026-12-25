import { BOTS } from '../lib/bots';
import type { Color } from '../lib/types';
import { BotFace, PersonFace } from './BotFace';
export function Face({ name, level, color, size = 40 }: { name: string; level?: number; color: Color; size?: number }) {
  return level ? <BotFace bot={BOTS[level - 1]} size={size} /> : <PersonFace initial={name[0]} size={size} tone={name === 'You' ? 'you' : color} />;
}
