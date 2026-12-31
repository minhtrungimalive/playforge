// Packs the whole game into ONE file, dist/index.html, that opens on a phone with no server.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
const r = await build({ entryPoints:['src/main.js'], bundle:true, minify:true, format:'iife', target:'es2022', write:false });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = await readFile('index.html', 'utf8');
const out = html.replace('<script type="module" src="./src/main.js"></script>', () => `<script>${js}</script>`);
if (out === html) throw new Error('No script tag found in index.html');
await mkdir('dist', { recursive:true });
await writeFile('dist/index.html', out);
console.log('dist/index.html', (out.length/1024).toFixed(0)+" KB");
