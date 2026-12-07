"""Render offline loading movies from the registered animation cels and bundled soundtrack.
Run: python scripts/render-launch.py AUDIO_DIRECTORY OUTPUT_DIRECTORY [goku|vegeta|gohan|trunks]
AUDIO_DIRECTORY contains the launch-*.mp4 files. Use a separate output directory.
"""
import argparse
import math
import subprocess
from pathlib import Path
from functools import lru_cache

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

FPS = 24
WIDTH, HEIGHT = 3840, 1600
# Transformation cue and total frame count on each recording's timeline.
SCENES = {"goku": (146, 219), "vegeta": (155, 209), "gohan": (169, 274), "trunks": (128, 201)}
GOLD = np.array([255, 224, 27])
RED = np.array([248, 48, 51])


def energy_track(movie, count):
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(movie), "-map", "0:a:0",
                                   "-af", "aresample=24000:async=1:first_pts=0", "-ac", "1", "-f", "f32le", "-"])
    samples = np.frombuffer(pcm, "<f4")
    samples = np.pad(samples, (0, max(0, count*1000-len(samples))))[:count*1000].reshape(count, 1000)
    rms = np.sqrt((samples**2).mean(axis=1))
    bass = np.linalg.norm(np.fft.rfft(samples*np.hanning(1000))[:, 2:13], axis=1)
    def normalize(x):
        lo, hi = np.percentile(x, (10, 95))
        return np.clip((x-lo)/max(hi-lo, 1e-6), 0, 1)
    power = .64*normalize(rms) + .36*normalize(bass)
    power = np.convolve(np.pad(power,(2,2),mode='edge'),[.09,.22,.38,.22,.09],mode='valid')
    spectrum = np.abs(np.fft.rfft(samples*np.hanning(1000)))**2
    vowel = spectrum[:,10:105].sum(axis=1)
    voice = normalize(np.log1p(vowel)) * np.clip(vowel/(spectrum[:,2:220].sum(axis=1)+1e-8)*2.1,0,1)
    voice = np.convolve(np.pad(voice,(1,1),mode='edge'),[.18,.66,.16],mode='valid')
    return power, np.rint(np.clip((voice-.10)/.83,0,1)*6).astype(int)


# The sixteen cels per fighter share a boot-registered grid. Both boots
# are registered to the baseline in the source artwork. These are exposure
# sheets in frames relative to the sound cue, with longer anticipation holds
# and closely spaced drawings through the release.
EXPOSURES = {
    "goku": [(0,0),(24,1),(48,2),(69,3),(86,4),(105,5),(116,4),(126,5),(135,6),(142,7),
             (146,8),(149,9),(155,10),(161,11),(169,10),(176,11),(188,12),(197,13),(204,14),(212,15)],
    "vegeta": [(0,0),(16,1),(31,2),(42,3),(57,4),(73,5),(84,4),(102,5),(117,4),(130,5),(141,6),(151,7),
               (155,8),(157,9),(162,10),(168,11),(173,10),(179,11),(185,12),(194,13),(201,14),(206,15)],
    "gohan": [(0,0),(18,1),(33,2),(47,3),(65,4),(81,5),(97,4),(111,5),(131,6),(146,5),(156,6),(165,7),
              (169,8),(172,9),(179,10),(187,11),(196,10),(203,11),(213,12),(227,13),(242,14),(259,15)],
    "trunks": [(0,0),(19,1),(38,2),(48,3),(62,4),(76,5),(85,4),(98,5),(111,6),(123,7),
               (128,8),(131,9),(137,10),(143,11),(151,10),(157,11),(164,12),(176,13),(188,14),(196,15)]}

# Closed and speaking lip lines in the cel artwork. Shouted vowels already
# have a painted mouth and teeth and are held through the vocal peak.
# Positions are relative to the left face guide (x=120) and top of its ink.
LIPS = {
    "goku": [(78,86),(78,92),(78,97),(77,104),(77,99),None,None,None,
             None,None,None,None,(75,102),(77,115),(75,102),(76,110)],
    "vegeta": [(74,106),(74,107),(74,116),(72,127),(75,125),None,None,None,
               None,None,None,None,None,None,(71,96),(73,100)],
    "gohan": [(75,106),(73,106),(79,125),(68,124),(76,123),None,None,None,
              None,None,None,None,None,None,(76,121),(76,123)],
    "trunks": [(77,80),(77,80),(78,83),(75,86),None,None,None,None,
               None,None,None,None,(74,111),(73,106),(75,109),(67,106)]}

def speaking_cel(tile, point, opening):
    if point is None or opening==0:
        return tile
    # Swap a small mouth drawing on a held face. Skin beside the ink supplies
    # the face shading under the open lip. The head outline never changes.
    x=point[0]+120
    y=tile.getchannel('A').getbbox()[1]+8+point[1]
    box=(x-6,y-2,x+7,y+5)
    patch=tile.crop(box)
    left,right=np.array(patch)[:,:1],np.array(patch)[:,-1:]
    u=np.linspace(0,1,13)[None,:,None]
    patch=Image.fromarray(np.uint8(left*(1-u)+right*u)).resize((52,28))
    draw=ImageDraw.Draw(patch)
    height=(4,9,15,22)[opening]
    draw.polygon([(6,8),(18,5),(34,5),(45,7),(39,height),(28,height+3),(15,height)],fill=(76,29,35,255))
    if opening>=2:draw.line([(12,7),(27,6),(40,7)],fill=(252,224,203,255),width=2)
    result=tile.copy();result.paste(patch.resize((13,7),Image.Resampling.LANCZOS),box[:2])
    return result


def registered_cel(atlas, index, who, opening):
    col,row=index%8,index//8
    tile_height=atlas.height//2
    tile=atlas.crop((col*384,row*tile_height,(col+1)*384,(row+1)*tile_height))
    tile=speaking_cel(tile,LIPS[who][index],opening)
    # One uniform scale for every cel of a fighter, including the transformed
    # form. All movement of knees, shoulders, hair and hands is in the drawing.
    scale=2.23 if who=="trunks" else 2.32
    tile=tile.resize((round(384*scale),round(tile_height*scale)),Image.Resampling.LANCZOS)
    return tile


# Each blade is a rising, tapered sheet of light. Coordinates are in units of frame height.
# Overlapping roots produce one continuous current from the boots up past the crown.
#              foot x, root height, tip x, tip height, half-width, outward bow
PLUMES = (
    (.063, -.010, .202, .262, .041, .018),
    (.083,  .008, .244, .403, .056, .012),
    (.106,  .111, .238, .512, .047, .029),
    (.134,  .207, .265, .681, .051, .021),
    (.141,  .323, .241, .752, .051, .026),
    (.130,  .436, .181, .840, .049, .033),
    (.091,  .522, .111, .916, .047, .024),
    (.037,  .558, .030, .953, .041, .017),
)


class Aura:
    def __init__(self):
        self.scale = 520
        self.x = (np.arange(401, dtype=np.float32)[None, :] - 200) / self.scale
        self.z = (.903 - np.arange(self.scale, dtype=np.float32)[:, None] / self.scale)
        self.radius = np.abs(self.x)
        self.side = np.sign(self.x)
        self.seeds = np.random.default_rng(124).uniform(0, math.tau, (2, len(PLUMES)))

    def image(self, t, color, level, elapsed, pose_top, tight):
        z, radius, side = self.z, self.radius, self.side
        surge = math.exp(-max(0, elapsed) * 2.4) if elapsed >= 0 else 0
        spread = (.88 + .12 * level + .24 * surge) * (.92 if tight else 1)
        reach = min(.94, (.903 - pose_top + .066) / .973)
        sheets = np.zeros_like(radius + z)
        hot = np.zeros_like(sheets)
        for i, (root, low, tip, high, width, bow) in enumerate(PLUMES):
            phi = np.where(side < 0, *self.seeds[:, i])
            flicker = np.sin(t * (5.2 + .31*i) + phi)
            lift = reach * (high + .020*np.cos(phi) + (.025 + .024*level)*flicker)
            u = np.clip((z - low*reach) / (lift - low*reach), 0, 1)
            # Fast taper at the tips. The outside edge bends first, the inner stream follows.
            arc = np.sin(math.pi*u)
            flow = np.sin(9*z - 5.6*t + phi)
            centre = (root + (tip-root)*u + bow*arc
                      + .007*arc*flow + (.013*flicker + .012*np.sin(phi))*u**2) * spread
            breadth = width * (.38 + .62*np.sin(math.pi*u*.87)) * (1-u)**.68
            across = (radius - centre) / np.maximum(breadth, .0007)
            density = np.maximum(0, 1-np.abs(across))**.66
            ends = np.clip((z-low*reach)/.048, 0, 1) * (u<1)
            grain = .5 + .5*np.sin(17*across + 2.7*flow + phi)
            streak = .5 + .5*np.sin(36*across - 2.1*u + phi)
            sheets += density * ends * (.66 + .21*grain + .10*streak)
            hot += ends * density * (.18 + .27*grain**4 + .12*streak**5) * (.55+.45*u)
        # The golden atmosphere is brightest near the feet and fades in the space between plumes.
        feather = Image.fromarray(np.uint8(np.minimum(1, sheets)*255))
        bloom = np.asarray(feather.filter(ImageFilter.GaussianBlur(10)),dtype=np.float32)/255
        strength = .83 + .17*level
        light = (1-np.exp(-2.1*sheets))*strength
        core = (1-np.exp(-1.55*hot))*strength
        height = np.clip(z / reach, 0, 1)
        inner_width = .092 + .11*np.maximum(0,np.sin(math.pi*height))**.85
        lift_mask = np.clip(z/.032,0,1)*np.clip((reach-z)/.15,0,1)
        atmosphere = .16*np.exp(-(radius/inner_width)**4)*lift_mask
        rgb = (light+.66*bloom+atmosphere)[:,:,None]*color + core[:,:,None]*[100,130,150]
        if surge:
            ground = np.exp(-((self.z-.003)/.016)**2 - (self.x/(.15+.22*(1-surge)))**2)
            rgb += ground[:,:,None]*color*surge*.5
        return Image.fromarray(np.uint8(np.clip(rgb,0,255)))


def render(who, audio, out):
    cue, count = SCENES[who]
    source = audio/f"launch-{who}.mp4"
    output = out/source.name
    if source.resolve() == output.resolve():
        raise ValueError("Use a separate output directory")
    atlas=Image.open(Path(__file__).with_name("launch-cels")/(who+".webp")).convert("RGBA")
    base_color = {"goku": RED, "trunks": np.array([167, 115, 242])}.get(who, GOLD)
    power, openings = energy_track(source, count)
    schedule=EXPOSURES[who]
    assert schedule[0]==(0,0) and (cue,8) in schedule and schedule[-1][0]<count

    @lru_cache(maxsize=12)
    def cel(index,opening):
        return registered_cel(atlas,index,who,opening)
    encoder = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "pipe:0", "-i", str(source), "-map", "0:v:0",
        "-map", "1:a:0", "-c:a", "copy", "-c:v", "libx264", "-threads", "3", "-preset", "veryfast",
        "-crf", "21", "-maxrate", "6M", "-bufsize", "6M", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(output)], stdin=subprocess.PIPE)
    # Soft atmospheric gradients are sampled separately from the high-resolution character, arcs and embers.
    aura = Aura()
    pose_tops = [(1450 - p.height + p.getchannel("A").getbbox()[1])/HEIGHT for p in [cel(0,0),cel(8,0)]]
    rng = np.random.default_rng(47)
    motes = rng.uniform(size=(62, 4))
    for n in range(count):
        t = n/FPS
        change = np.clip((n-cue+3)/6, 0, 1)
        morph = float(change*change*(3-2*change))
        level = power[n]
        color = base_color*(1-morph) + GOLD*morph
        # The wavefront begins on the recorded accent and travels out from the feet.
        elapsed = (n-cue)/FPS
        pose_top = pose_tops[0]*(1-morph) + pose_tops[1]*morph
        plume = aura.image(t, color, level, elapsed, pose_top, who in ("gohan","vegeta") and morph > .5)
        plume_width = round(plume.width * HEIGHT / plume.height)
        if who == "trunks":
            plume_width = round(plume_width * .72)
        frame = Image.new("RGB", (WIDTH, HEIGHT))
        frame.paste(plume.resize((plume_width, HEIGHT), Image.Resampling.BILINEAR),
                    ((WIDTH-plume_width)//2, 0))
        draw = ImageDraw.Draw(frame)
        for px,py,speed,size in motes:
            h = (py-t*(.06+.16*speed)) % 1
            xx = (px+.008*math.sin(t+py*17))*WIDTH
            yy = h*HEIGHT
            draw.line((xx,yy,xx+2,yy-4-11*size),fill=tuple((color*(.24+.41*size)*math.sin(math.pi*h)).astype(int)),width=2)
        index=next(i for start,i in reversed(schedule) if n>=start)
        opening=min(3,(int(openings[n])+1)//2) if LIPS[who][index] else 0
        body=cel(index,opening)
        frame.paste(body,((WIDTH-body.width)//2,1450-body.height),body.getchannel("A"))
        draw = ImageDraw.Draw(frame,"RGBA")
        if who in ("vegeta","gohan") and n>=cue:
            draw = ImageDraw.Draw(frame, "RGBA")
            # Discrete arcs around the fighter follow the local energy, without a full-frame flash.
            for k,side in enumerate((-1,1)):
                beat=elapsed*1.55+k*.38
                strength=max(0,1-(beat%1)*1.7)*(.36+.64*level)
                if strength<.1:continue
                jitter=np.random.default_rng(301+int(beat)*19+k)
                sx=WIDTH/2+side*float(jitter.uniform(126,235));sy=float(jitter.uniform(350,870))
                pts=[(sx,sy)]
                for step in range(7):
                    sx+=side*jitter.uniform(-56,60)
                    sy+=jitter.uniform(21,62)
                    pts.append((sx,sy))
                for stroke,ink in [(10,(68,140,246)),(4,(231,249,255))]:
                    draw.line(pts,fill=(*ink,round(245*strength)),width=stroke)
                bx,by=pts[3]
                draw.line([(bx,by),(bx+side*36,by+12),(bx+side*26,by+21),(bx+side*67,by+48)],
                          fill=(192,233,255,round(190*strength)),width=2)
        # One flash on the soundtrack cue masks the hard change of drawing.
        # The fast attack and longer decay read as one burst, with no strobe.
        flash = {-1:.24, 0:.94, 1:.68, 2:.39, 3:.16, 4:.05}.get(n-cue,0)
        if flash:
            frame=Image.blend(frame,Image.new('RGB',frame.size,(255,248,220)),flash)
        if n in (0,count-1):
            suffix="-start" if n==0 else ""
            frame.save(out/f"launch-{who}{suffix}.webp",quality=91,method=4)
        encoder.stdin.write(frame.tobytes())
    encoder.stdin.close()
    if encoder.wait():raise RuntimeError("Encoding failed: "+who)
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(output),"-vf","scale=1920:800:flags=lanczos",
        "-c:v","libx264","-threads","2","-preset","veryfast","-crf","21","-c:a","copy","-movflags","+faststart",
        str(out/f"launch-{who}-hd.mp4")],check=True)
    print(who, "reveal", round(cue/FPS,3), "seconds", flush=True)


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("audio_directory", type=Path)
    parser.add_argument("output_directory", type=Path)
    parser.add_argument("fighter", nargs="?",choices=SCENES)
    args=parser.parse_args()
    args.output_directory.mkdir(parents=True,exist_ok=True)
    for name in ([args.fighter] if args.fighter else SCENES):
        render(name,args.audio_directory,args.output_directory)
