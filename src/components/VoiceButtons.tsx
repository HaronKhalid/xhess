import { Icon } from './Icon';
import { settings } from '../lib/state';
import { speak, stopVoice, type Tone } from '../lib/voice';

/** Hear it again, or turn the voice off and on. */
export function VoiceButtons({ lines, tone }: { lines: string[]; tone?: Tone }) {
  const { voice } = settings.use();
  return (
    <span className="voicebtns">
      {voice && <button type="button" aria-label="Hear it again" onClick={() => speak(lines, tone)}><Icon name="retry" size={18} /></button>}
      <button type="button" aria-label="Voice" aria-pressed={voice} onClick={() => { stopVoice(); settings.set({ voice: !voice }); }}><Icon name={voice ? 'speaker' : 'mute'} size={18} /></button>
    </span>
  );
}
