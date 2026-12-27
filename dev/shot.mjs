import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , entry, out, scale = 2, w = 1000, h = 800] = process.argv;
const r = await esbuild.build({ entryPoints: [entry], bundle: true, format: 'iife', write: false });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +scale });
p.on('pageerror', (e) => console.log('ERR', e.message));
p.on('console', (m) => console.log(m.text()));
await p.setContent('<body style="background:#5a6a8a;margin:0"><canvas id=c style="image-rendering:pixelated"></canvas>');
const { readFileSync } = await import('node:fs');
await p.evaluate(
  (f) => {
    window.FONT = f;
  },
  'data:font/woff2;base64,' +
    readFileSync('node_modules/@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2').toString('base64'),
);
await p.addScriptTag({ content: r.outputFiles[0].text });
await p.waitForFunction('window.ok', null, { timeout: 20000 });
await p.screenshot({ path: out });
await b.close();
