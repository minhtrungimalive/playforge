#!/usr/bin/env python3
"""Opens a game in headless Chromium, shoots each effect setting and reports console errors.
Usage: python shoot.py dist/index.html out/ [--sets "all;none;noise,normal"] [--ladder] [--frames 240] [--size 390x844]
The game needs window.__game.run(n) when opened with ?test (see assets/starter/src/main.js)."""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
FX="noise normal rough ao sky shadow reflect sss particles volumetric blur grade".split()
a=argparse.ArgumentParser(); a.add_argument("html"); a.add_argument("out"); a.add_argument("--sets",default="none;all"); a.add_argument("--ladder",action="store_true",help="add the effects one by one")
a.add_argument("--frames",type=int,default=240); a.add_argument("--size",default="390x844"); o=a.parse_args()
out=pathlib.Path(o.out); out.mkdir(parents=True,exist_ok=True); w,h=map(int,o.size.split("x"))
sets=[(f"{i:02d}-{'none' if i==0 else FX[i-1]}",",".join(FX[:i])) for i in range(13)] if o.ladder else [(s.replace(",","+")[:60],{"all":",".join(FX),"none":""}.get(s,s)) for s in o.sets.split(";")]
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    for name,fx in sets:
        pg=b.new_page(viewport={"width":w,"height":h}); logs=[]
        pg.on("console",lambda m:logs.append(m.text) if m.type in("error","warning") and "GPU stall" not in m.text else None); pg.on("pageerror",lambda e:logs.append("PAGEERROR "+str(e)))
        pg.goto(pathlib.Path(o.html).resolve().as_uri()+f"?test&fx={fx}")
        try:
            pg.wait_for_function("window.__game",timeout=120000); st=pg.evaluate("n=>__game.run(n)",o.frames); pg.screenshot(path=str(out/f"{name}.png"),timeout=90000); print(name,st)
        except Exception as e: logs.append("FAIL "+str(e)[:300])
        for l in logs: bad+=1; print("  !!",l[:600])
        pg.close()
    b.close()
print("ERRORS:",bad); sys.exit(1 if bad else 0)
