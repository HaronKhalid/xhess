// Lists every sentence that can be recorded, with the file name each recording must have.
// Usage: node tools/voicelines.mjs   ->  voice-lines.csv
// Save the recordings (mp3, ogg or m4a) into public/voice under those names; the next build uses them.
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { fixedLines, lineId } = await server.ssrLoadModule('/src/lib/speech.ts');
const rows = fixedLines().map((t) => `${lineId(t)}.mp3,"${t.replace(/"/g, '""')}"`);
fs.writeFileSync('voice-lines.csv', '\uFEFFfile,text\n' + rows.join('\n') + '\n');
console.log(`${rows.length} lines written to voice-lines.csv`);
await server.close();
