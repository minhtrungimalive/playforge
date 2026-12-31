// Packs the whole game (code + models) into ONE file, dist/index.html, that opens on a phone with no server.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
// node build.mjs            -> dist/index.html      (driving game)
// node build.mjs adventure  -> dist/adventure.html  (adventure game)
const name = process.argv[2] || 'index', entry = name==='index' ? 'src/main.js' : `src/${name}/main.js`;
const r = await build({ entryPoints:[entry], bundle:true, minify:true, format:'iife', target:'es2022', write:false, loader:{ '.glb':'binary' } });
const js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = await readFile(`${name}.html`, 'utf8');
const out = html.replace(`<script type="module" src="./${entry}"></script>`, () => `<script>${js}</script>`);
if (out === html) throw new Error('No script tag found in '+name+'.html');
await mkdir('dist', { recursive:true });
await writeFile(`dist/${name}.html`, out);
console.log(`dist/${name}.html`, (out.length/1048576).toFixed(1)+' MB');
