import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const NOTICES = '3rd-party-licenses';
/** Publishes the licence files with the site, so they travel with every copy of the app. */
const licences = (): Plugin => ({
  name: 'licences',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'LICENSE.txt', source: readFileSync('LICENSE') });
    for (const f of readdirSync(NOTICES)) this.emitFile({ type: 'asset', fileName: `${NOTICES}/${f}`, source: readFileSync(`${NOTICES}/${f}`) });
  },
});

// Relative base so the build works from any GitHub Pages sub-path.
const recordings = readdirSync('public/voice').filter((f) => /\.(mp3|ogg|m4a)$/.test(f));
export default defineConfig({ base: './', plugins: [react(), licences()], define: { __VOICE_FILES__: JSON.stringify(recordings) } })
