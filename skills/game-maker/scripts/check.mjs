#!/usr/bin/env node
// ONE COMMAND that runs every check a game project has and prints one scorecard, so nothing is forgotten and nothing is read twice.
//   node check.mjs [project folder]         --fast skips the browser and the difficulty curve
// It looks at what is in the folder and runs what applies:
//   rules    node playtest.mjs                    bots play in Node
//   build    npm run build                        the single HTML file
//   audit    scripts/audit.py on the built page   the shared standard (needs Python and Playwright)
//   curve    scripts/curve.mjs on each game that has a bot and more than one level
// Works on the 2D starter, the 3D starter and any project that follows the same layout. Exit code 1 if anything failed.
import { spawnSync } from 'node:child_process'; import { existsSync,readdirSync,readFileSync,statSync } from 'node:fs'; import { join,resolve,dirname } from 'node:path'; import { fileURLToPath,pathToFileURL } from 'node:url';
const A=process.argv.slice(2), dir=resolve(A.find(a=>!a.startsWith('--'))||'.'), fast=A.includes('--fast'), here=dirname(fileURLToPath(import.meta.url));
const run=(cmd,args,o={})=>{ const r=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',timeout:15*60e3,maxBuffer:64e6,...o}); return { ok:r.status===0, out:(r.stdout||'')+(r.stderr||''), missing:!!r.error }; };
const rows=[], add=(name,state,note,detail=[])=>{ rows.push({name,state,note,detail}); console.log(`${state.padEnd(5)} ${name.padEnd(7)} ${note}`); for(const d of detail.slice(0,8)) console.log('        '+d.trim().slice(0,150)); };
const pkg=existsSync(join(dir,'package.json'))?JSON.parse(readFileSync(join(dir,'package.json'),'utf8')):null;
console.log(`Checking ${dir}\n`);
// ---- rules
if(existsSync(join(dir,'playtest.mjs'))){ const r=run('node',['playtest.mjs']), pass=(r.out.match(/^\s*PASS/gm)||[]).length, fail=r.out.split('\n').filter(l=>/^\s*FAIL/.test(l));
  add('rules',r.ok&&!fail.length?'PASS':'FAIL',`${pass} checks passed, ${fail.length} failed`,fail.length?fail:r.ok?[]:r.out.trim().split('\n').slice(-4)); }
else add('rules','SKIP','no playtest.mjs. A game without bots has not been shown to be winnable: write one (see standard.md, Gate A).');
// ---- build
let page=null;
if(pkg?.scripts?.build){ if(!existsSync(join(dir,'node_modules'))) add('build','FAIL','node_modules is missing: run npm install first');
  else { const r=run('npm',['run','build','--silent']); add('build',r.ok?'PASS':'FAIL',r.ok?r.out.trim().split('\n').pop():'the build failed',r.ok?[]:r.out.trim().split('\n').slice(-6)); } }
else add('build','SKIP','no build script in package.json');
if(existsSync(join(dir,'dist'))){ const h=readdirSync(join(dir,'dist')).filter(f=>f.endsWith('.html')).map(f=>join(dir,'dist',f)).sort((a,b)=>(/index\.html$/.test(b)-/index\.html$/.test(a))||statSync(b).size-statSync(a).size); page=h[0]||null; }
if(page){ const kb=statSync(page).size/1024; if(kb>15e3) add('size','WARN',`${(kb/1024).toFixed(1)} MB: slow to open on a phone. Slim the models and textures.`); }
// ---- audit
if(fast) add('audit','SKIP','--fast'); else if(!page) add('audit','SKIP','no built page in dist/');
else { const r=run('python3',[join(here,'audit.py'),page,'--out',join(dir,'audit')]); if(r.missing||/No module named .playwright/.test(r.out)) add('audit','SKIP','needs Python with Playwright: pip install playwright && playwright install chromium');
  else { const last=r.out.trim().split('\n').pop(), bad=r.out.split('\n').filter(l=>/^\s*FAIL/.test(l)); add('audit',r.ok?'PASS':'FAIL',last,bad); } }
// ---- curve
if(fast) add('curve','SKIP','--fast'); else { const gd=[join(dir,'src','games'),join(dir,'src')].find(d=>existsSync(d)), files=gd?readdirSync(gd).filter(f=>f.endsWith('.js')).map(f=>join(gd,f)):[]; let any=false;
  for(const f of files){ let m; try{ m=await import(pathToFileURL(f).href); }catch{ continue; } const G=m.default&&m.default.step?m.default:m; if(!G.create||!G.step||!G.bot||(G.levels||1)<2) continue; any=true;
    const r=run('node',[join(here,'curve.mjs'),f,'--seeds','20','--json']); let j=null; try{ j=JSON.parse(r.out); }catch{} if(!j){ add('curve','FAIL',`${G.name||f}: the curve tool did not finish`,r.out.trim().split('\n').slice(-3)); continue; }
    const av=j.rows.map(x=>Math.round(x.by[1].win*100)+'%').join(' '); add('curve',r.ok?(j.notes.length?'WARN':'PASS'):'FAIL',`${G.name||f}: the average player wins ${av}`,j.notes); }
  if(!any) add('curve','SKIP','no game here has both a bot and more than one level'); }
// ---- what to do next
const fail=rows.filter(r=>r.state==='FAIL'), warn=rows.filter(r=>r.state==='WARN'), skip=rows.filter(r=>r.state==='SKIP'&&!/--fast/.test(r.note));
console.log('\n'+(fail.length?`NOT READY: fix ${fail.map(r=>r.name).join(', ')} first.`:warn.length?`Machine checks pass, with ${warn.length} warning${warn.length>1?'s':''} to read.`:'Machine checks pass.'));
if(!fail.length) console.log(`Still for your eyes: the pictures in ${join(dir,'audit')} (Gates C and D), and real touch on a real phone.`+(skip.length?` Not checked: ${skip.map(r=>r.name).join(', ')}.`:''));
process.exit(fail.length?1:0);
