#!/usr/bin/env python3
"""Grades any HTML game against the SHARED STANDARD (references/standard.md); the game needs no test hooks of its own.
Usage: python audit.py game.html [--out audit/] [--query "?game=match3"] [--start "Play"]
Passing the machine check does not make a good game: the part graded by eye is in standard.md, using the pictures in --out."""
import argparse, io, pathlib, random, re, sys, time
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser(); a.add_argument("html"); a.add_argument("--out",default="audit"); a.add_argument("--query",default=""); a.add_argument("--start",default=r"^(chơi|bắt đầu|play|start|tiếp tục)"); a.add_argument("--monkey",type=int,default=120); o=a.parse_args()
f=pathlib.Path(o.html).resolve(); out=pathlib.Path(o.out); out.mkdir(parents=True,exist_ok=True); bad=warn=0
def ok(c,m,soft=False):
    global bad,warn
    print(("  PASS    " if c else "  note  " if soft else "  FAIL    ")+m)
    if not c:
        if soft: warn+=1
        else: bad+=1
    return c
INIT="""(()=>{ const w=window.__a={snd:0,raf:0}; for(const n of ['AudioContext','webkitAudioContext']){ const C=window[n]; if(!C) continue; for(const k of ['createOscillator','createBufferSource']){ const f=C.prototype[k]; if(f.__p) continue; C.prototype[k]=function(){ const s=f.apply(this,arguments), st=s.start; s.start=function(){ w.snd++; return st.apply(this,arguments); }; return s; }; C.prototype[k].__p=1; } } const p=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ w.snd++; return p.apply(this,arguments); }; })();"""
NOSTORE="Object.defineProperty(window,'localStorage',{get(){ throw new DOMException('blocked','SecurityError'); }});"
BTN="""()=>[...document.querySelectorAll('button,a[href],[role=button],input,select')].filter(e=>{ const r=e.getBoundingClientRect(), s=getComputedStyle(e); return r.width&&r.height&&s.visibility!=='hidden'&&+s.opacity>.05&&e.checkVisibility(); }).map(e=>{ const r=e.getBoundingClientRect(); return {t:(e.getAttribute('aria-label')||e.textContent||e.title||'').trim(),w:r.width,h:r.height,x:r.left,y:r.top,r:r.right,b:r.bottom,inl:e.tagName==='A'&&getComputedStyle(e).display==='inline'}; })"""
TXT="""()=>{ let m=99,s=''; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); while(w.nextNode()){ const n=w.currentNode,e=n.parentElement; if(!n.textContent.trim()||!e.checkVisibility()||['SCRIPT','STYLE'].includes(e.tagName)) continue; const z=parseFloat(getComputedStyle(e).fontSize); if(z<m){ m=z; s=n.textContent.trim().slice(0,24); } } return [m,s]; }"""
img=lambda p:Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert("RGB")
diff=lambda x,y:sum(ImageStat.Stat(ImageChops.difference(x,y)).mean) if x.size==y.size else 99
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--autoplay-policy=user-gesture-required"]); err=[]; net=[]
    def page(w,h,touch=True,init=""):
        c=b.new_context(viewport={"width":w,"height":h},has_touch=touch); c.add_init_script(INIT+init); g=c.new_page(); g.on("pageerror",lambda e:err.append(str(e)[:200])); g.on("console",lambda m:err.append(m.text[:200]) if m.type=="error" else None); g.on("request",lambda r:net.append(r.url) if r.url.startswith("http") else None); g.goto(f.as_uri()+o.query); return g
    def settle(g,s=40):
        t=time.time()
        while time.time()-t<s:
            i=img(g)
            if max(ImageStat.Stat(i).stddev)>8 and (g.locator("canvas").count()==0 or start_btn(g) or time.time()-t>12): return time.time()-t
            g.wait_for_timeout(300)
        return None
    def start_btn(g):
        for e in g.locator("button,[role=button]").all():
            if e.is_visible() and re.search(o.start,(e.inner_text() or "").strip(),re.I): return e
    def begin(g):
        e=start_btn(g)
        if e:
            tap=e.tap if g.evaluate("navigator.maxTouchPoints")>0 else e.click
            try: tap(timeout=4000)
            except Exception: tap(force=True)   # a button that never stops animating still gets pressed
        else: g.touchscreen.tap(g.viewport_size["width"]/2,g.viewport_size["height"]/2)
        g.wait_for_timeout(1200); return bool(e)
    print("Technical"); mb=f.stat().st_size/1048576; ok(mb<8,f"{mb:.1f} MB (aim for under 8 MB on mobile networks)",mb<25)
    g=page(390,844); t=settle(g); ok(t is not None,"something is drawn on screen"); src=f.read_text("utf8",errors="ignore"); ok(bool(re.search(r"<title>[^<]{2,}",src)),"the game's name is in <title>"); ok('name="viewport"' in src,"has a viewport tag"); ok(bool(re.search(r"<html[^>]+lang=",src)),"declares its language",True)
    g.screenshot(path=str(out/"1-open.png"),timeout=120000); st=begin(g); x=img(g); x.save(out/"2-play.png"); g.wait_for_timeout(1500); ok(st,"has a clear start button",True); ok(diff(x,img(g))>.02,"the play screen moves",True)
    print("Phone")
    ok(not g.evaluate("document.documentElement.scrollWidth>innerWidth+1||document.documentElement.scrollHeight>innerHeight+1"),"the page does not scroll while playing"); ok(g.evaluate("getComputedStyle(document.body).touchAction!=='auto'||getComputedStyle(document.documentElement).touchAction!=='auto'||[...document.querySelectorAll('canvas')].some(c=>getComputedStyle(c).touchAction!=='auto')"),"blocks the browser's pan and zoom gestures")
    for (w,h) in [(360,640),(390,844),(844,390),(1280,720)]:
        g.set_viewport_size({"width":w,"height":h}); g.wait_for_timeout(900); B=[q for q in g.evaluate(BTN) if not q["inl"]]; sm=[f'{q["t"][:14]} {q["w"]:.0f}x{q["h"]:.0f}' for q in B if min(q["w"],q["h"])<43.5]; off=[q["t"][:14] for q in B if q["x"]<-1 or q["y"]<-1 or q["r"]>w+1 or q["b"]>h+1]; ov=[f'{u["t"][:10]}/{v["t"][:10]}' for i,u in enumerate(B) for v in B[i+1:] if min(u["r"],v["r"])-max(u["x"],v["x"])>4 and min(u["b"],v["b"])-max(u["y"],v["y"])>4]
        g.screenshot(path=str(out/f"3-{w}x{h}.png"),timeout=120000); ok(not sm and not off and not ov,f"{w}x{h}: {len(B)} buttons"+(f", smaller than 44 px: {sm}" if sm else "")+(f", off screen: {off}" if off else "")+(f", overlapping: {ov}" if ov else ""))
    g.set_viewport_size({"width":390,"height":844}); g.wait_for_timeout(500); m,s=g.evaluate(TXT); ok(m>=14,f"smallest text {m:.0f} px"+(f" ({s})" if m<14 else "")); ok(all(q["t"] for q in g.evaluate(BTN)),"every button has a name for screen readers")
    print("Robustness"); random.seed(5); K=["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space","KeyA","KeyD","KeyW","KeyS","Enter","Escape"]
    for i in range(o.monkey):
        try:
            if i%3: g.touchscreen.tap(random.uniform(5,385),random.uniform(5,839))
            else: g.keyboard.press(random.choice(K),delay=random.choice([0,60]))
        except Exception as e: err.append("random tapping: "+str(e)[:120]); break
    g.wait_for_timeout(500); ok(not err,f"random tapping {o.monkey} times, rotating the screen: no errors"); g.screenshot(path=str(out/"4-after-random-taps.png"),timeout=120000); snd=g.evaluate("__a.snd"); ok(snd>0,f"has sound ({snd} sounds played)"); g.context.close()
    g=page(390,844); settle(g); begin(g); ok(bool(re.search(r"tiếng|âm|mute|sound|♪|🔊|🔇",g.evaluate("[...document.querySelectorAll('button,[role=button]')].map(e=>e.textContent+' '+(e.getAttribute('aria-label')||'')).join('|')"),re.I)),"has a mute button")
    g.evaluate("()=>{ Object.defineProperty(document,'hidden',{get:()=>true,configurable:true}); Object.defineProperty(document,'visibilityState',{get:()=>'hidden',configurable:true}); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('blur')); }"); g.wait_for_timeout(700); x=img(g); g.wait_for_timeout(900); dlg=g.evaluate("[...document.querySelectorAll('button')].some(e=>e.checkVisibility()&&/tiếp|resume|continue/i.test(e.textContent))"); ok(dlg or diff(x,img(g))<.02,"pauses when switching to another app"); g.context.close()
    n=len(err); g=page(390,844,init=NOSTORE); settle(g); begin(g); ok(len(err)==n,"still runs when the browser blocks storage"); g.context.close(); b.close()
    ok(not net,"runs without a network"+(f", loading: {sorted(set(net))[:4]}" if net else ""),True)
for e in dict.fromkeys(err): print("   !!",e)
print(f"\n{'PASSED' if not bad else 'NOT PASSED'} machine check: {bad} failures, {warn} notes. Pictures to grade by eye: {out}/"); sys.exit(bool(bad))
