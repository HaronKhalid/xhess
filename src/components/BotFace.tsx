import { ENGINE_ID, type Bot } from '../lib/bots';
import { Avatar } from './Avatar';
import { Icon } from './Icon';

export type Mood = 'calm' | 'think' | 'glad' | 'sad';
/** The first eight have studio portraits of their piece; the rest have drawn faces. */
export function BotFace({ bot, size = 40, mood = 'calm' }: { bot: Bot; size?: number; mood?: Mood }) {
  if (bot.level === ENGINE_ID) return <span className={`bot-face chip ${mood}`} style={{ width: size, height: size }} aria-hidden="true"><Icon name="engine" size={Math.round(size * 0.66)} /></span>;
  if (bot.level <= 8) return <img className={`bot-face ${mood}`} src={`bots/${bot.level}.webp`} width={size} height={size} alt="" draggable={false} />;
  return <Avatar name={bot.name} size={size} className={mood} />;
}
export function PersonFace({ initial, size = 40, tone }: { initial: string; size?: number; tone?: 'you' | 'w' | 'b' }) {
  return <span className={`person-face ${tone ?? 'you'}`} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{initial}</span>;
}
