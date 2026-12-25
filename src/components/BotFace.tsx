import type { Bot } from '../lib/bots';

export type Mood = 'calm' | 'think' | 'glad' | 'sad';
/** A studio portrait of the piece each opponent plays under. */
export function BotFace({ bot, size = 40, mood = 'calm' }: { bot: Bot; size?: number; mood?: Mood }) {
  return <img className={`bot-face ${mood}`} src={`bots/${bot.level}.webp`} width={size} height={size} alt="" draggable={false} />;
}
export function PersonFace({ initial, size = 40, tone }: { initial: string; size?: number; tone?: 'you' | 'w' | 'b' }) {
  return <span className={`person-face ${tone ?? 'you'}`} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{initial}</span>;
}
