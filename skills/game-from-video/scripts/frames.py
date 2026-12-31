#!/usr/bin/env python3
"""Splits a video into contact sheets with timestamps for game analysis.
Usage: python frames.py video.mp4 out/ [--n 40] [--start 5 --end 9] [--crop x:y:w:h] [--width 360] [--cols 5]
--crop uses ratios 0..1, for example --crop 0:0:1:0.25 enlarges the text band at the top. Needs ffmpeg and Pillow."""
import argparse, json, pathlib, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw
a=argparse.ArgumentParser(); a.add_argument("video"); a.add_argument("out"); a.add_argument("--n",type=int,default=40); a.add_argument("--start",type=float,default=0); a.add_argument("--end",type=float)
a.add_argument("--crop"); a.add_argument("--width",type=int,default=360); a.add_argument("--cols",type=int,default=5); a.add_argument("--rows",type=int,default=4); o=a.parse_args()
out=pathlib.Path(o.out); out.mkdir(parents=True,exist_ok=True)
info=json.loads(subprocess.run(["ffprobe","-v","error","-show_format","-show_streams","-of","json",o.video],capture_output=True,text=True,check=True).stdout)
vs=next((s for s in info["streams"] if s["codec_type"]=="video"),None)
if not vs: sys.exit("The file has no picture.")
dur=float(info["format"]["duration"]); end=min(o.end or dur,dur); span=end-o.start
if span<=0: sys.exit("Empty time range.")
print(f"{vs['width']}x{vs['height']}  {dur:.1f}s  {vs['avg_frame_rate']} fps  audio: {'yes' if any(s['codec_type']=='audio' for s in info['streams']) else 'no'}")
vf=""
if o.crop: x,y,w,h=map(float,o.crop.split(":")); vf=f"crop=iw*{w}:ih*{h}:iw*{x}:ih*{y},"
sc=subprocess.run(["ffmpeg","-hide_banner","-ss",str(o.start),"-t",str(span),"-i",o.video,"-vf",vf+"scale=320:-2,select='gt(scene,0.25)',showinfo","-an","-f","null","-"],capture_output=True,text=True).stderr
print("Scene changes (s):"," ".join(f"{float(t)+o.start:.1f}" for t in re.findall(r"pts_time:([\d.]+)",sc)) or "none found")
with tempfile.TemporaryDirectory() as td:
    subprocess.run(["ffmpeg","-v","error","-ss",str(o.start),"-t",str(span),"-i",o.video,"-vf",f"{vf}fps={o.n/span},scale={o.width}:-2","-frames:v",str(o.n),f"{td}/%04d.png"],check=True)
    fs=sorted(pathlib.Path(td).glob("*.png")); per=o.cols*o.rows
    for s in range(0,len(fs),per):
        im=[Image.open(f).convert("RGB") for f in fs[s:s+per]]; w,h=im[0].size; sh=Image.new("RGB",(w*o.cols,(h+18)*-(-len(im)//o.cols)),"#111"); d=ImageDraw.Draw(sh)
        for i,m in enumerate(im): x,y=i%o.cols*w,i//o.cols*(h+18); sh.paste(m,(x,y+18)); d.text((x+4,y+3),f"{o.start+(s+i+.5)*span/o.n:.2f}s",fill="#ffd23c")
        p=out/f"sheet_{o.start:.0f}s_{s//per+1:02d}.png"; sh.save(p); print(p)
