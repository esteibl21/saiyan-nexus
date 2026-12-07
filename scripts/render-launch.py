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
from PIL import Image, ImageDraw, ImageFilter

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

# Mouth registration in native cel pixels: left and right corners, upper
# lip, lower lip. A single lip height denotes a closed ink line. Each pose
# has its own landmarks regardless of the hair, aura or transparent margin.
MOUTHS = {
    "goku": [(193,201,149,149), (194,202,152,152), (191,199,176,176), (191,200,177,177),
             (194,201,193,193), (187,203,167,175), (189,204,128,146), (188,204,122,139),
             (185,203,85,106), (185,204,83,105), (183,201,86,106), (184,202,85,106),
             (190,202,129,134), (191,204,129,129), (193,202,124,124), (193,203,122,122)],
    "vegeta": [(189,198,136,136), (188,197,136,136), (189,199,158,158), (191,201,161,161),
               (189,199,181,181), (187,202,165,171), (183,201,105,125), (186,202,107,123),
               (183,202,65,88), (182,203,67,91), (183,202,71,94), (182,201,71,94),
               (181,197,81,98), (183,199,81,100), (185,195,114,114), (187,198,118,118)],
    "gohan": [(189,200,128,128), (189,200,127,127), (195,204,164,164), (183,194,159,159),
              (191,201,166,166), (181,197,149,156), (186,203,94,116), (182,200,92,113),
              (187,206,75,98), (186,207,74,98), (187,203,117,134), (183,199,115,133),
              (189,203,134,140), (183,199,131,139), (191,200,136,136), (191,201,136,136)],
    "trunks": [(193,200,106,112), (192,201,106,111), (194,202,129,133), (190,198,124,128),
               (193,206,140,147), (187,199,122,126), (185,202,76,96), (184,201,69,89),
               (185,202,67,89), (185,204,66,89), (185,201,86,106), (183,200,82,104),
               (189,201,118,118), (187,199,114,114), (191,200,115,115), (182,192,113,113)]}


def speaking_cel(tile, mouth, opening):
    """Articulate the existing lips in place, before positioning the body."""
    left, right, upper, lower = mouth
    closed = upper == lower
    if (closed and opening == 0) or (not closed and opening == 3):
        return tile
    # Include the crease under the lip so that it can follow the lower lip.
    margin = 2 if closed else 5
    box = (left-margin, upper-3, right+margin+1, lower+6)
    source = np.asarray(tile.crop(box)).astype(float)
    h, w = source.shape[:2]
    yy, xx = np.indices((h, w))
    width = right - left
    across = np.clip((xx-margin) / width, 0, 1)
    weight = np.sin(np.pi * across)
    lip_y = upper - box[1]
    if closed:
        # Follow the small bow of the ink stroke in each column. A guessed
        # rectangular skin patch would erase the original expression.
        ink = source[lip_y-1:lip_y+2, :, :3].mean(axis=2)
        darkness = np.maximum(1.0, ink.max(axis=0) - ink)
        lip_y = lip_y + (darkness[2] - darkness[0]) / darkness.sum(axis=0)
        gap = min(2.5, width * .23) * (opening / 3) * weight
        floor = lip_y + gap
        source_y = np.where(yy <= lip_y, yy,
                            np.where(yy < floor, lip_y,
                                     lip_y + (yy-floor)*(h-1-lip_y)/(h-1-floor)))
    else:
        # Keep the upper lip in place and raise the
        # painted lower lip on quieter sounds. The lower teeth and tongue travel
        # with the original ink, including when the head tilts back.
        base = lower - box[1]
        # The full lower edge rises together. Taper the displacement out
        # in the surrounding skin to preserve the painted shape of a yell.
        edge = np.clip(np.minimum(xx, w-1-xx) / margin, 0, 1)
        weight = edge*edge*(3-2*edge)
        travel = min(3.5, (base-lip_y) * .25)
        floor = base - travel * (1-opening/3) * weight
        source_y = np.where(yy <= lip_y, yy,
                            np.where(yy <= floor, lip_y+(yy-lip_y)*(base-lip_y)/(floor-lip_y),
                                     base+(yy-floor)*(h-1-base)/(h-1-floor)))

    source_y = np.clip(source_y, 0, h-1)
    y0 = np.floor(source_y).astype(int)
    fraction = (source_y-y0)[..., None]
    pixels = source[y0, xx]*(1-fraction) + source[np.minimum(y0+1,h-1), xx]*fraction
    if closed:
        # Shade only the new space between the two ink edges. The feather
        # tends to zero at the fixed corners and on the outside of each lip.
        depth = np.clip(np.minimum(yy-lip_y, floor-yy), 0, 1)[..., None]
        cavity = pixels[..., :3] * [.52, .28, .30]
        pixels[..., :3] += depth*(cavity-pixels[..., :3])
    result = tile.copy()
    result.paste(Image.fromarray(np.uint8(np.rint(pixels))), box[:2])
    return result


def registered_cel(atlas, index, who, opening):
    col,row=index%8,index//8
    tile_height=atlas.height//2
    tile=atlas.crop((col*384,row*tile_height,(col+1)*384,(row+1)*tile_height))
    tile=speaking_cel(tile,MOUTHS[who][index],opening)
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
        opening=min(3,(int(openings[n])+1)//2)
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
