"""Render the Paythree walkthrough from real captures and recorded MCP data.

Requires Pillow and FFmpeg with libx264. Set FFMPEG to the encoder path if it
is not on PATH. Use --preview to produce chapter stills without encoding.
"""
import argparse
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import wave

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
OUT = ROOT.parent
W, H, FPS, SECONDS = 1280, 720, 24, 16
BG = (13, 17, 19)
PANEL = (23, 30, 32)
LINE = (48, 61, 63)
INK = (239, 243, 239)
MUTED = (166, 182, 179)
MINT = (135, 224, 188)
AMBER = (242, 190, 119)
FONTDIR = Path("/usr/share/fonts/truetype")
FONTS = {
    "regular": FONTDIR / "noto/NotoSans-Regular.ttf",
    "bold": FONTDIR / "noto/NotoSans-Bold.ttf",
    "mono": FONTDIR / "dejavu/DejaVuSansMono.ttf",
    "note": FONTDIR / "liberation/LiberationSerif-Italic.ttf",
}
FONT_CACHE = {}
def font(size, kind="regular"):
    key = (size, kind)
    if key not in FONT_CACHE:
        path = FONTS[kind]
        if not path.exists():
            path = FONTDIR / "dejavu/DejaVuSans.ttf"
        FONT_CACHE[key] = ImageFont.truetype(str(path), size)
    return FONT_CACHE[key]

def text(d, xy, value, size=20, color=INK, kind="regular"):
    d.text(xy, value, font=font(size, kind), fill=color, stroke_width=0)

def box(d, coords, fill=PANEL, outline=LINE, radius=18, width=1):
    d.rounded_rectangle(coords, radius=radius, fill=fill, outline=outline, width=width)

def ease(x):
    x = min(1, max(0, x))
    return x*x*(3-2*x)

def mix(a, b, t):
    return a + (b-a)*t

def bg():
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    for x in range(0, W, 44):
        d.line((x, 0, x, H), fill=(18, 24, 26))
    for y in range(0, H, 44):
        d.line((0, y, W, y), fill=(18, 24, 26))
    return im

BACKGROUND = bg()
TITLES = [
    ("Introduction", "Meet Paythree", "Real homepage  /  Stellar Testnet"),
    ("Wallet & sessions", "Start with the wallet owner", "Real dashboard  /  sign-in screen"),
    ("Policy controls", "See the spending rules", "Website policy simulator  /  illustrative scenarios"),
    ("Agent Services", "Query real public APIs", "Real website  /  read-only integrations"),
    ("MCP connection", "Follow the tool call", "Recorded local MCP request  /  HTTP 200"),
    ("Provider marketplace", "Publish and discover a service", "Real website  /  unverified local sample listings"),
    ("Testnet escrow", "Fund a job with clear terms", "Explained flow  /  wallet approval required"),
    ("Verification & refunds", "Review the evidence", "Explained flow  /  refund at expiry"),
    ("Payment recovery", "Recover without paying twice", "Explained flow  /  original payment proof"),
    ("Getting started", "Connect and explore", "Real setup guide  /  launch status"),
]
SHOTS = {0: ["hero"], 1: ["dashboard"], 2: ["ask", "blocked"],
         3: ["github"], 5: ["provider"], 9: ["guide", "security"]}
IMAGES = {name: Image.open(ASSETS / (name + ".png")).convert("RGB")
          for names in SHOTS.values() for name in names}
IMAGES["flow"] = Image.open(ASSETS / "flow.png").convert("RGB")
for name in ("github-before", "github-after"):
    IMAGES[name] = Image.open(ASSETS / (name + ".png")).convert("RGB")
QUERY_CAPTURES = {
    name: IMAGES[name].crop((0,105,1501,850)).resize((1080,536),Image.Resampling.LANCZOS)
    for name in ("github-before", "github-after")
}

def header(im, scene):
    d = ImageDraw.Draw(im)
    chapter, title, label = TITLES[scene]
    text(d, (62, 17), f"PAYTHREE  /  {scene+1:02}  /  {chapter.upper()}", 13, MINT, "mono")
    text(d, (60, 36), title, 35, INK, "bold")
    d.line((62, 91, 1218, 91), fill=LINE, width=1)
    text(d, (63, 677), label, 15, MUTED)
    text(d, (1120, 678), f"{scene+1:02} / 10", 14, MUTED, "mono")

def draw_trace(d, points, fraction, color=MINT, width=3):
    if fraction <= 0:
        return
    lengths = [math.dist(a, b) for a, b in zip(points, points[1:])]
    left = sum(lengths)*min(1, fraction)
    for (a, b), length in zip(zip(points, points[1:]), lengths):
        if length == 0:
            continue
        if left >= length:
            d.line((a, b), fill=color, width=width)
            left -= length
        else:
            end = (mix(a[0], b[0], left/length), mix(a[1], b[1], left/length))
            d.line((a, end), fill=color, width=width)
            break

def arrow(d, a, b, fraction=1, color=MINT):
    x, y = b
    angle = math.atan2(y-a[1], x-a[0])
    points = [a, b, (x-12*math.cos(angle-.48), y-12*math.sin(angle-.48))]
    draw_trace(d, points, fraction, color)
    if fraction > .92:
        d.line((b, (x-12*math.cos(angle+.48), y-12*math.sin(angle+.48))), fill=color, width=3)

def circle_mark(d, x, y, rx, ry, t, color=MINT):
    points = [(x+rx*math.cos(a)*(1+.012*math.sin(7*a)),
               y+ry*math.sin(a)*(1+.015*math.cos(5*a)))
              for a in [(-.4+i*math.tau/100) for i in range(104)]]
    draw_trace(d, points, t, color, 3)

def shot(im, name, t, scene):
    d = ImageDraw.Draw(im)
    source = IMAGES[name]
    # Gentle camera move, keeping the original screen content in frame.
    zoom = 1.0 + .016*ease(t/SECONDS)
    sw, sh = source.size
    cw, ch = sw/zoom, sh/zoom
    crop = ((sw-cw)/2, (sh-ch)/2, (sw+cw)/2, (sh+ch)/2)
    view = source.resize((1000, 567), Image.Resampling.BILINEAR, box=crop)
    mask = Image.new("L", view.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 999, 566), radius=12, fill=255)
    im.paste(view, (140, 101), mask)
    d.rounded_rectangle((139, 100, 1140, 669), radius=13, outline=LINE, width=2)
    # Draw restrained annotation marks over relevant parts of the capture.
    marks = {
        "dashboard": (750, 405, 180, 230),
        "ask": (1100, 325, 175, 115),
        "blocked": (1100, 325, 175, 115),
        "github": (356, 490, 188, 235),
    }
    if name in marks:
        x, y, rx, ry = marks[name]
        circle_mark(d, 140+x/1501*1000, 101+y/851*567,
                    rx/1501*1000, ry/851*567, ease((t-1)/2), AMBER)

def query_scene(im, t):
    # Both frames are actual website captures around the same live query.
    before, after = QUERY_CAPTURES["github-before"], QUERY_CAPTURES["github-after"]
    blend=ease((t-5.5)/.8)
    im.paste(Image.blend(before,after,blend),(100,118))
    d=ImageDraw.Draw(im)
    d.rectangle((99,117,1181,655),outline=LINE,width=2)
    # An illustrated cursor follows a smooth path to the real Run query button.
    if .5 < t < 9:
        p=ease((t-.5)/3)
        x,y=mix(720,240,p),mix(550,427,p)
        if t>7:
            q=ease((t-7)/2); x+=q*140; y+=q*100
        if 3.5 < t < 5.2:
            r=5+15*ease((t-3.5)/1.7)
            d.ellipse((x-r,y-r,x+r,y+r),outline=AMBER,width=2)
        d.polygon([(x,y),(x+4,y+23),(x+10,y+15),(x+17,y+17)],
                  fill=INK,outline=BG,width=2)
    if t>7:
        circle_mark(d,305,548,190,95,ease((t-7)/3),AMBER)

def node(d, x, y, w, title, detail, active=False):
    box(d, (x, y, x+w, y+130), outline=MINT if active else LINE)
    text(d, (x+19, y+18), title, 23, INK, "bold")
    text(d, (x+19, y+63), detail, 16, MUTED)

def pulse(d, a, b, progress, color=MINT):
    if not 0 <= progress <= 1:
        return
    x, y = mix(a[0],b[0],ease(progress)), mix(a[1],b[1],ease(progress))
    d.ellipse((x-5,y-5,x+5,y+5),fill=color)

def diagram(im, scene, t):
    d = ImageDraw.Draw(im)
    if scene == 4:
        text(d, (72, 115), "REQUEST  →  TOOL  →  UPSTREAM", 15, MINT, "mono")
        items = [("AI agent", "Requests repository data"), ("Paythree MCP", "public_data_query"),
                 ("GitHub API", "Public repository metadata")]
        for i, (a, b) in enumerate(items):
            node(d, 72+i*401, 150, 320, a, b, t > i*2)
        for i in range(2):
            arrow(d, (400+i*401, 215), (462+i*401, 215), ease((t-i*1.5)/2))
            pulse(d, (400+i*401,215), (462+i*401,215), (t-2-i*2)/2)
        box(d, (72, 315, 550, 620))
        box(d, (570, 315, 1208, 620))
        text(d, (94, 329), "REQUEST  /  arguments", 14, MINT, "mono")
        raw = json.loads((ASSETS/"mcp-result.json").read_text())
        text(d, (95, 379), f'"service": "{raw["arguments"]["service"]}",', 20, INK, "mono")
        text(d, (95, 418), '"query":', 20, INK, "mono")
        text(d, (95, 454), f'"{raw["arguments"]["query"]}"', 20, INK, "mono")
        text(d, (594, 329), "ACTUAL RESPONSE  /  selected fields", 14, MINT, "mono")
        raw = json.loads((ASSETS/"mcp-result.json").read_text())
        data = raw["data"]["data"]
        rows = ['{', f'  "repository": "{data["repository"]}",',
                f'  "stars": {data["stars"]}, "forks": {data["forks"]},',
                f'  "language": "{data["language"]}"', '}']
        for i, row in enumerate(rows):
            text(d, (595, 366+i*40), row, 19, INK if i else MUTED, "mono")
        text(d, (902, 565), "No wallet charge", 17, AMBER, "note")
    elif scene == 6:
        text(d, (72, 124), "TESTNET  /  FUNDING", 15, MINT, "mono")
        items = [("Buyer", "Reviews and signs"), ("Escrow contract", "Holds testnet XLM"),
                 ("Provider", "Receives after release")]
        for i, (a,b) in enumerate(items):
            node(d, 72+i*401, 205, 320, a,b,i==1)
        arrow(d, (400,270), (462,270), ease(t/3))
        arrow(d, (801,270), (863,270), ease((t-7)/3))
        pulse(d, (400,270), (462,270), (t-2)/2)
        pulse(d, (801,270), (863,270), (t-9)/2)
        box(d, (72, 391, 1208, 605))
        text(d, (96, 410), "The agreement binds the job", 26, INK, "bold")
        text(d, (97, 462), "Brief  ·  price  ·  parties  ·  deadline  ·  evidence requirements", 19, MUTED)
        text(d, (97, 528), "Release requires buyer approval and the configured verifier.", 19, MINT)
        circle_mark(d, 638, 270, 161, 76, ease((t-3)/3), AMBER)
    elif scene == 7:
        text(d, (72, 123), "EVIDENCE  /  TWO POSSIBLE OUTCOMES", 15, MINT, "mono")
        node(d, 72, 185, 315, "PNG evidence", "Format, size, digest", True)
        node(d, 480, 185, 315, "Buyer review", "Human quality decision")
        arrow(d, (394,250), (470,250), ease(t/3))
        box(d, (885, 150, 1208, 295), outline=MINT)
        text(d, (904, 170), "Approve", 23, MINT, "bold")
        text(d, (904, 219), "Release to provider", 17, MUTED)
        box(d, (885, 335, 1208, 480), outline=AMBER)
        text(d, (904, 354), "Dispute", 23, AMBER, "bold")
        text(d, (904, 404), "Refund at expiry", 17, MUTED)
        arrow(d, (803,232), (876,215), ease((t-3)/3))
        arrow(d, (803,275), (876,400), ease((t-7)/3), AMBER)
        text(d, (74, 540), "A digest checks integrity. Artistic quality still needs review.", 22, MUTED, "note")
        circle_mark(d, 1039, 408, 150, 67, ease((t-10)/3), AMBER)
    elif scene == 8:
        text(d, (72, 123), "RECOVERY  /  LOST RESPONSE", 15, MINT, "mono")
        items=[("Paid request", "Transaction recorded"), ("Reconcile", "Check original proof"),
               ("Retrieve", "Allowlisted result")]
        for i,(a,b) in enumerate(items):
            node(d, 72+i*401, 205, 320, a,b,i==1)
        for i in range(2):
            arrow(d, (400+i*401,270), (462+i*401,270), ease((t-i*4)/3))
            pulse(d, (400+i*401,270), (462+i*401,270), (t-2-i*4)/2)
        box(d, (72, 396, 1208, 598))
        text(d, (97, 420), "No second payment", 27, MINT, "bold")
        text(d, (98, 475), "If settlement is uncertain, pause and investigate before retrying.", 19, MUTED)
        circle_mark(d, 270, 442, 182, 31, ease((t-5)/3), AMBER)

def frame(scene, t):
    im = BACKGROUND.copy()
    header(im, scene)
    if scene == 3:
        query_scene(im,t)
    elif scene == 4 and t < 3.5:
        shot(im,"flow",t,scene)
    elif scene == 4 and t < 4.2:
        other=im.copy()
        shot(im,"flow",t,scene)
        diagram(other,scene,0)
        im=Image.blend(im,other,ease((t-3.5)/.7))
    elif scene in SHOTS:
        names = SHOTS[scene]
        if len(names)==1:
            shot(im,names[0],t,scene)
        else:
            if t < 7.5:
                shot(im,names[0],t,scene)
            elif t > 8.3:
                shot(im,names[1],t-8,scene)
            else:
                other=im.copy()
                shot(im,names[0],t,scene)
                shot(other,names[1],0,scene)
                im=Image.blend(im,other,ease((t-7.5)/.8))
    else:
        diagram(im,scene,t)
    d=ImageDraw.Draw(im)
    progress=(scene*SECONDS+t)/(len(TITLES)*SECONDS)
    d.rectangle((0,715,W,719), fill=LINE)
    d.rectangle((0,715,int(W*progress),719), fill=MINT)
    return im

def audio_track(path):
    with wave.open(str(ASSETS/"speech01.wav")) as first:
        rate, channels, width = first.getframerate(), first.getnchannels(), first.getsampwidth()
    with wave.open(str(path),"wb") as out:
        out.setparams((channels,width,rate,0,"NONE","not compressed"))
        for i in range(1,11):
            with wave.open(str(ASSETS/f"speech{i:02}.wav")) as src:
                assert (src.getframerate(),src.getnchannels(),src.getsampwidth())==(rate,channels,width)
                data=src.readframes(src.getnframes())
            lead=int(.65*rate)
            total=SECONDS*rate
            count=len(data)//(channels*width)
            if count+lead>total:
                raise ValueError(f"Speech {i} exceeds chapter duration")
            out.writeframes(b"\0"*(lead*channels*width))
            out.writeframes(data)
            out.writeframes(b"\0"*((total-lead-count)*channels*width))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--preview",action="store_true")
    args=parser.parse_args()
    if args.preview:
        dest=ROOT/"previews"; dest.mkdir(exist_ok=True)
        for i in range(10):
            frame(i,10).save(dest/f"chapter-{i+1:02}.png")
        return
    ff=os.environ.get("FFMPEG") or shutil.which("ffmpeg")
    if not ff: raise SystemExit("Set FFMPEG to an FFmpeg executable")
    import tempfile
    with tempfile.TemporaryDirectory(prefix="paythree-edit-") as tmp:
        tmp=Path(tmp); audio_track(tmp/"voice.wav")
        command=[ff,"-y","-hide_banner","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24",
                 "-s",f"{W}x{H}","-r",str(FPS),"-i","-","-i",str(tmp/"voice.wav"),
                 "-vf","scale=1920:1080:flags=lanczos,format=yuv420p",
                 "-c:v","libx264","-preset","veryfast","-crf","20","-threads","4",
                 "-af","loudnorm=I=-16:TP=-1.5:LRA=11","-c:a","aac","-b:a","192k",
                 "-movflags","+faststart",str(OUT/"Paythree-Live-Walkthrough.mp4")]
        proc=subprocess.Popen(command,stdin=subprocess.PIPE)
        previous=None
        try:
            for scene in range(10):
                for n in range(SECONDS*FPS):
                    t=n/FPS
                    im=frame(scene,t)
                    if previous is not None and t<.5:
                        im=Image.blend(previous,im,ease(t/.5))
                    proc.stdin.write(im.tobytes())
                previous=frame(scene,SECONDS-.01)
                print(f"Rendered chapter {scene+1}/10",flush=True)
        finally:
            proc.stdin.close()
        if proc.wait()!=0: raise SystemExit("FFmpeg failed")

if __name__=="__main__":
    main()
