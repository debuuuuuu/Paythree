"""Create a thumbnail using the real homepage capture."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

root=Path(__file__).resolve().parent
base=Image.new("RGB",(1280,720),(13,17,19))
d=ImageDraw.Draw(base)
for x in range(0,1280,48): d.line((x,0,x,720),fill=(20,27,29))
for y in range(0,720,48): d.line((0,y,1280,y),fill=(20,27,29))
fonts=Path("/usr/share/fonts/truetype")
def font(size,bold=False):
    return ImageFont.truetype(str(fonts/("noto/NotoSans-Bold.ttf" if bold else "noto/NotoSans-Regular.ttf")),size)
def label(x,y,s,size,col,bold=False):
    d.text((x,y),s,font=font(size,bold),fill=col)
screen=Image.open(root/"assets/hero.png").convert("RGB").crop((875,150,1410,750))
screen=ImageOps.fit(screen,(460,516),method=Image.Resampling.LANCZOS)
mask=Image.new("L",screen.size)
ImageDraw.Draw(mask).rounded_rectangle((0,0,459,515),radius=28,fill=255)
base.paste(screen,(756,102),mask)
d.rounded_rectangle((755,101,1217,619),radius=29,outline=(62,79,78),width=2)
label(65,62,"PAYTHREE",24,(135,224,188),True)
label(61,190,"AI agents",73,(239,243,239),True)
label(61,280,"& payments",73,(239,243,239),True)
d.line((66,398,645,398),fill=(58,77,74),width=2)
label(65,427,"A guided walkthrough",29,(166,182,179))
label(65,615,"MCP  /  STELLAR TESTNET",19,(135,224,188),True)
base.save(root.parent/"Paythree-Live-Walkthrough-Thumbnail.png")
