from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import math,random
out=Path('motion-art')
# A tileable 9-slice frame. All light and branching arcs stay inside its outer band.
N=208; pad=27; length=N-1; frames=20
def point(side,x,y):
 return [(x,y),(length-y,x),(length-x,length-y),(y,length-x)][side]
def drawframe(i,style):
 art=Image.new('RGBA',(N,N)); light=Image.new('RGBA',(N,N)); paint=ImageDraw.Draw(art);glow=ImageDraw.Draw(light)
 phase=i*2*math.pi/frames
 for side in range(4):
  coords=lambda pts:[point(side,x,y) for x,y in pts]
  if style!='lightning':
   rng=random.Random(19+side)
   for n in range(-7,N,9):
    v=rng.uniform(0,math.tau);base=rng.randint(8,19)
    high=5+base*(.7+.3*math.sin(v+phase*2));skew=7+4*math.sin(phase+v)
    poly=coords([(n-6,1),(n+10,1),(n+7,high*.32),(n+10+skew,high),(n+2,high*.68),(n+2,high*.42)])
    glow.polygon(poly,fill=(255,211,12,218))
    paint.polygon(poly,fill=(255,223,43,215))
    paint.polygon(coords([(n-1,1),(n+5,1),(n+3+skew,high*.70)]),fill=(255,251,176,245))
   paint.line(coords([(0,2),(N,2)]),fill=(255,249,162,245),width=2)
  if style!='aura':
   # Move bends continuously while retaining the recognizable forked silhouette.
   rng=random.Random(442+side)
   pts=[]
   for x in range(0,N+10,7):
    noise=rng.uniform(-3.8,3.8); v=rng.uniform(0,math.tau)
    pts.append((x,8+noise+2.5*math.sin(phase*2+v)))
   glow.line(coords(pts),fill=(95,131,255,255),width=5)
   paint.line(coords(pts),fill=(111,170,255,250),width=3)
   paint.line(coords(pts),fill=(238,252,255,255),width=1)
   for j in (3,12,23):
    x,y=pts[j];h=7+3*math.sin(phase+side+j)
    branch=coords([(x,y),(x+4,y+h*.6),(x+2,y+h*.7),(x+10,y+h+3)])
    paint.line(branch,fill=(195,233,255,230),width=1)
 soft=light.filter(ImageFilter.GaussianBlur(2.5));soft.alpha_composite(art);return soft
for name in ('aura','charged'):
 pics=[drawframe(i,name) for i in range(frames)]
 pics[0].save(out/f'rim-{name}-still.webp',lossless=True)
 pics[0].save(out/f'rim-{name}.webp',save_all=True,append_images=pics[1:],duration=75,loop=0,quality=80,method=4)
