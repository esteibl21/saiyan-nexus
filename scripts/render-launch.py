"""Render offline loading movies from the original pose masks and the bundled soundtrack.
Run: python scripts/render-launch.py AUDIO_DIRECTORY OUTPUT_DIRECTORY [goku|vegeta|gohan|trunks]
AUDIO_DIRECTORY contains the launch-*.mp4 files. Use a separate output directory.
"""
import argparse
import math
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

FPS = 24
WIDTH, HEIGHT = 3840, 1600
# Each cue is a frame on the recording's own timeline. Pre-form, final-form, cue, frame count.
SCENES = {"goku": (0, 1, 146, 219), "vegeta": (2, 3, 155, 209), "gohan": (4, 5, 169, 274), "trunks": (6, 7, 128, 201)}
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
    return np.convolve(np.pad(power, (2, 2), mode="edge"), [.09, .22, .38, .22, .09], mode="valid")


def sprite(atlas, index, transformed, color, max_width):
    pose = atlas.crop((index*768, 0, (index+1)*768, 1024))
    pose = pose.crop(pose.getchannel("A").getbbox())
    fit = min(HEIGHT*(.80 if transformed else .72)/pose.height, HEIGHT*max_width/pose.width)
    pose = pose.resize((round(pose.width*fit),round(pose.height*fit)),Image.Resampling.LANCZOS)
    mask = Image.new("L",(880,1440))
    offset = ((880-pose.width)//2,1370-pose.height)
    mask.paste(pose.getchannel("A"),offset)
    rim = mask.filter(ImageFilter.MaxFilter(9))
    glow = rim.filter(ImageFilter.GaussianBlur(18))
    alpha = ImageChops.lighter(rim, glow.point(lambda a:min(255,a*2)))
    art = Image.new("RGB",mask.size,tuple(color))
    art.paste((255,232,166),mask=rim)
    # Preserve the original ink lines, including Vegeta's forehead seal, at both decode sizes.
    art.paste(pose.convert('RGB'),offset,pose.getchannel('A'))
    art.putalpha(alpha)
    return art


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
    first, last, cue, count = SCENES[who]
    source = audio/f"launch-{who}.mp4"
    output = out/source.name
    if source.resolve() == output.resolve():
        raise ValueError("Use a separate output directory")
    atlas = Image.open(Path(__file__).with_name("launch-poses.webp"))
    base_color = {"goku": RED, "trunks": np.array([167, 115, 242])}.get(who, GOLD)
    max_width = .365 if who == "trunks" else .42
    poses = [sprite(atlas, first, False, base_color, max_width), sprite(atlas, last, True, GOLD, max_width)]
    power = energy_track(source, count)
    encoder = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "pipe:0", "-i", str(source), "-map", "0:v:0",
        "-map", "1:a:0", "-c:a", "copy", "-c:v", "libx264", "-threads", "3", "-preset", "veryfast",
        "-crf", "21", "-maxrate", "6M", "-bufsize", "6M", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(output)], stdin=subprocess.PIPE)
    # Soft atmospheric gradients are sampled separately from the high-resolution character, arcs and embers.
    aura = Aura()
    pose_tops = [(1510 - p.height + p.getchannel("A").getbbox()[1])/HEIGHT for p in poses]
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
        if who == "trunks":
            # Cut on the recorded accent so the two differently positioned heads never overlap.
            pose = poses[int(n >= cue)]
        else:
            pose = poses[0] if morph==0 else poses[1] if morph==1 else Image.blend(*poses,morph)
        # A slight crouch anticipates the reveal. The feet stay planted during the recoil.
        anticipation = max(0, 1-abs(elapsed+.24)/.63) if elapsed<0 else 0
        recoil = math.exp(-max(0,elapsed)*4.8)*math.sin(max(0,elapsed)*16)
        breath = .014*math.sin(t*3.1) + .009*level
        height = 1 + breath - .053*anticipation + .031*recoil
        width = 1 - breath*.35 + .032*anticipation
        body = pose.resize((round(pose.width*width),round(pose.height*height)),Image.Resampling.BICUBIC)
        sway = round(7*math.sin(t*2.2) + 6*level*math.sin(t*15))
        frame.paste(body,((WIDTH-body.width)//2+sway,1510-body.height),body.getchannel("A"))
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
        if n in (0,cue+20):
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
