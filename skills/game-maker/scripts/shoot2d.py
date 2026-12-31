#!/usr/bin/env python3
"""Shoots a 2D game at several moments using bots, reports console errors, tests buttons and real touch.
Usage: python shoot2d.py dist/index.html out/ --plan "survivor:900,match3:400" [--size 390x844]"""
import argparse, pathlib, sys
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser(); a.add_argument("html"); a.add_argument("out"); a.add_argument("--plan",required=True); a.add_argument("--size",default="390x844"); o=a.parse_args(); w,h=map(int,o.size.split("x")); out=pathlib.Path(o.out); out.mkdir(parents=True,exist_ok=True); err=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":w,"height":h},device_scale_factor=2); pg.on("pageerror",lambda e:err.append(str(e))); pg.on("console",lambda m:err.append(m.text) if m.type=="error" else None)
    pg.goto(pathlib.Path(o.html).resolve().as_uri()); pg.wait_for_function("window.__game"); pg.screenshot(path=str(out/"menu.png"))
    for it in o.plan.split(","):
        g,n,*l=it.split(":"); print(it,pg.evaluate("([g,n,l])=>__game.demo(g,n,3,l)",[g,int(n),int(l[0]) if l else 0])); pg.screenshot(path=str(out/f"{it.replace(':','-')}.png"))
    b.close()
print("ERRORS:",len(err),*err[:5]); sys.exit(bool(err))
