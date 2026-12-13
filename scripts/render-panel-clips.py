"""Render the silent, seamless Final Flash and Destructo Disc panel loops."""
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[1] / 'motion-art'
W, H, FPS, FRAMES = 720, 400, 24, 72
y, x = np.mgrid[0:H, 0:W].astype('float32')
x, y = (x-W/2)/H, (y-H/2)/H


def frame(name, i):
    t = 2*math.pi*i/FRAMES
    if name == 'final-flash':
        # A broad white core, jagged gold corona and trailing strands moving down the beam.
        center = .011*np.sin(10*x-t*3) + .012*np.sin(19*x+t*2)
        dist = np.abs(y-center)
        leading = np.maximum(0, -.42-x)
        radius = np.hypot(leading*.9, dist)
        edge = .048 + .012*np.sin(39*x+3*t) + .016*np.maximum(0,np.sin(84*x+6*t))
        core = np.exp(-(radius/(edge+.012))**4)
        corona = np.exp(-(radius/(edge*2.3+.025))**2)
        filaments = (.5+.5*np.cos(dist*145+x*19+t*4+2*np.sin(x*38+t*3)))**6
        source = np.exp(-(((x+.42)/.15)**2+(y/.12)**2))
        hot = core+source*.68; halo = corona*(.48+.64*filaments)+source*.35
    else:
        # Foreshortened spinning energy disc with a serrated edge and concentric gold rings.
        dx = x-.045*np.sin(t)
        dy = y + dx*.22 - .018*np.cos(t)
        r = np.hypot(dx/.53,dy/.083)
        theta = np.arctan2(dy/.083,dx/.53)
        teeth = .027*np.sin(24*theta-5*t)+.014*np.sin(43*theta-4*t)
        ring = np.exp(-((r-1-teeth)/.069)**2)
        bands = (.5+.5*np.cos(32*r-4*t+1.5*np.sin(3*theta+t)))**6
        plate = np.clip(1.04-r,0,1)**.44
        hot = .63*plate+1.08*ring+.56*bands*plate
        halo = np.exp(-((r-1)/.38)**2)*.85 + .45*plate
    gold = np.array([246,129,8]); white = np.array([253,243,172])
    rgb = np.array([7,5,10])+halo[:,:,None]*gold+hot[:,:,None]*white
    return Image.fromarray(np.uint8(np.clip(rgb,0,255)))


for name in ('final-flash','destructo-disc'):
    proc = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24',
        '-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libvpx-vp9','-threads','2',
        '-row-mt','1','-crf','30','-b:v','0','-pix_fmt','yuv420p',str(OUT/(name+'.webm'))],stdin=subprocess.PIPE)
    for i in range(FRAMES):
        image=frame(name,i)
        if i==12:image.save(OUT/(name+'.webp'),quality=88)
        proc.stdin.write(image.tobytes())
    proc.stdin.close()
    if proc.wait():raise RuntimeError('Panel clip encoding failed')
