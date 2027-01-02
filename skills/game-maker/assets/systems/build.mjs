// Builds the chest demo into one file: dist/chest-demo.html   (npm install, then npm run build)
import { build } from 'esbuild'; import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
const r=await build({ entryPoints:['demo.js'], bundle:true, minify:true, format:'iife', write:false });
mkdirSync('dist',{recursive:true}); writeFileSync('dist/chest-demo.html',readFileSync('demo.html','utf8').replace('/*CSS*/',()=>readFileSync('chest.css','utf8')).replace('/*JS*/',()=>r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'))); console.log('dist/chest-demo.html');
