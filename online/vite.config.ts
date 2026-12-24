import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// `npm run preview` sends the same security headers as the live site
const headers = Object.fromEntries(
  readFileSync('public/_headers', 'utf8')
    .split('\n/assets')[0]
    .split('\n')
    .slice(1)
    .filter(l => l.includes(':'))
    .map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]),
);

// relative paths, so the offline app can serve the same build from anywhere
export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0 }, preview: { headers } });
