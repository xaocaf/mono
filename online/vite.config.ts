import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

// `npm run preview` sends the same security headers as the live site
const headers = Object.fromEntries(
  readFileSync('public/_headers', 'utf8')
    .split('\n/assets')[0]
    .split('\n')
    .slice(1)
    .filter(l => l.includes(':'))
    .map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]),
);

// the desktop window has no tab icon or manifest, and needs a token to save
const desktop: Plugin = {
  name: 'desktop',
  transformIndexHtml: {
    order: 'pre',
    handler: html =>
      html
        .replace(/<(link rel="(icon|apple-touch-icon|manifest)"|meta name="(mobile|apple|theme|description)).*\n/g, '')
        .replace('<title>', '<meta name="token" content="{{ token }}">\n<title>'),
  },
};

export default defineConfig(({ mode }) =>
  mode === 'offline'
    ? {
        base: './',
        publicDir: false,
        plugins: [desktop],
        build: {
          outDir: '../offline/gui',
          emptyOutDir: false,
          target: 'es2022',
          minify: false,
          modulePreload: false,
          assetsInlineLimit: 0,
          rolldownOptions: {
            output: { comments: false, entryFileNames: 'assets/[name].js', assetFileNames: 'assets/[name][extname]' },
          },
        },
      }
    : { base: './', build: { target: 'es2022', assetsInlineLimit: 0 }, preview: { headers } },
);
