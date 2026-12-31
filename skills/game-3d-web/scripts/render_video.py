#!/usr/bin/env python3
"""Exports an MP4 from a Three.js scene, drawn frame by frame by number, so slow machines still give smooth video.
Usage: python render_video.py dist/index.html film.mp4 [--size 720x1280] [--fps 30] [--from 0 --to 4] [--board board.png]
--board: only shoots a few frames per shot into a storyboard; do this before exporting the whole film.
The page needs window.__game.filmFrame(i,fps), .filmLength and .SHOTS (see src/film.js). Needs ffmpeg and Pillow."""
import argparse, io, pathlib, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser(); a.add_argument("html"); a.add_argument("out"); a.add_argument("--size",default="720x1280"); a.add_argument("--fps",type=int,default=30); a.add_argument("--from",dest="t0",type=float,default=0); a.add_argument("--to",type=float)
a.add_argument("--board"); a.add_argument("--per-shot",type=int,default=3); a.add_argument("--fx"); a.add_argument("--audio",help="a music file you have the rights to use"); o=a.parse_args(); w,h=map(int,o.size.split("x")); w-=w%2; h-=h%2
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); pg=b.new_page(viewport={"width":w,"height":h}); err=[]
    pg.on("pageerror",lambda e:err.append(str(e))); pg.on("console",lambda m:err.append(m.text) if m.type=="error" else None)
    pg.goto(pathlib.Path(o.html).resolve().as_uri()+"?test"+("" if o.fx is None else "&fx="+o.fx)); pg.wait_for_function("window.__game",timeout=120000); L=pg.evaluate("__game.filmLength")
    shot=lambda i:(pg.evaluate("([i,f])=>__game.filmFrame(i,f)",[i,o.fps]),pg.screenshot(type="jpeg",quality=96,timeout=120000))[1]
    if o.board:
        T=0; im=[]
        for d in pg.evaluate("__game.SHOTS.map(s=>s.dur)"):
            for k in range(o.per_shot):
                i=int((T+d*(k+.5)/o.per_shot)*o.fps); pg.evaluate("([i,f])=>{ for(let j=Math.max(0,i-3);j<i;j++) __game.filmFrame(j,f) }",[i,o.fps]); im.append(Image.open(io.BytesIO(shot(i))))
            T+=d
        c=o.per_shot*2; q=Image.new("RGB",(w*c,h*-(-len(im)//c)))
        for i,m in enumerate(im): q.paste(m,(i%c*w,i//c*h))
        q.thumbnail((2000,2000)); q.save(o.board); print("board:",o.board,"length",round(L,1),"s")
    else:
        i0,i1=int(o.t0*o.fps),int(min(o.to or L,L)*o.fps); s=time.time()
        cmd=["ffmpeg","-v","error","-y","-f","image2pipe","-c:v","mjpeg","-r",str(o.fps),"-i","-"]+(["-i",o.audio,"-shortest","-c:a","aac"] if o.audio else [])+["-c:v","libx264","-crf","18","-preset","slow","-pix_fmt","yuv420p","-movflags","+faststart",o.out]
        ff=subprocess.Popen(cmd,stdin=subprocess.PIPE)
        for i in range(i0,i1):
            ff.stdin.write(shot(i))
            if (i-i0)%30==29: print(f"{i-i0+1}/{i1-i0} frames, {(time.time()-s)/(i-i0+1):.2f} s/frame",flush=True)
        ff.stdin.close(); ff.wait(); print(o.out)
    b.close()
for e in dict.fromkeys(err): print("  !!",e[:400])
sys.exit(1 if err else 0)
