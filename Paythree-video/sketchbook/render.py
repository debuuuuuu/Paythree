from story import *
import sys,subprocess,shutil
fps=30
def ease(t):
 t=max(0,min(1,t))
 return t*t*(3-2*t)
def stamp(s):return '%d:%02d'%divmod(s,60)
def timeline(p,seconds):
 out=[];offset=.0;last=None
 for tag,t,dur,args in p.commands:
  if tag=='ink' and last is not None:
   dist=math.dist(last,args[0][0])
   offset+=min(.91,dist/1000)+(.19 if dist>130 else 0)
  if tag=='photo' or (last is None and out):offset+=.52
  out.append([tag,t+offset,dur,args])
  last=args[0][-1] if tag=='ink' else None
 scale=(seconds-2.07)/(out[-1][1]+out[-1][2])
 return [(tag,.51+t*scale,dur*scale,a) for tag,t,dur,a in out]
def copy(base,out=None):
 if out is None:out=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H)
 c=cairo.Context(out);c.set_source_surface(base);c.paint();c.scale(1.5,1.5);return out,c
def render(draw=False,preview=True):
 pages=scenes(draw);prev=None;bg=paper();out=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H)
 title='Paythree-'+('Ink' if draw else 'Sketchbook')
 folder=Path('/tmp/paythree-book');folder.mkdir(exist_ok=True)
 if preview:
  board=Image.new('RGB',(1440,270*((len(pages)+2)//3)),'#263142')
  guide=['# Paythree  /  recording guide','','Both silent cuts run 2 minutes 29 seconds at 30 fps. Read conversationally and leave a little space as the page turns. The first version includes actual screen captures. The Ink version illustrates the same steps.','']
 else:
  ff=shutil.which('ffmpeg') or next(Path('/tmp/paythree-video-deps/imageio_ffmpeg/binaries').glob('ffmpeg-linux*'))
  proc=subprocess.Popen([str(ff),'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','bgr0','-video_size','1920x1080','-framerate',str(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','5','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(D.parent/(title+'.mp4'))],stdin=subprocess.PIPE)
 start=0
 for j,(p,seconds,name,cue) in enumerate(pages):
  base,bc=copy(bg);cmds=timeline(p,seconds)
  if preview:
   for cmd in cmds:part(bc,cmd)
   namefile=folder/(title+str(j)+'.png')
   base.write_to_png(str(namefile))
   if j==0 and not draw:base.write_to_png(str(D.parent/'Paythree-Sketchbook-Cover.png'))
   board.paste(Image.open(namefile).resize((476,268),Image.Resampling.LANCZOS),(480*(j%3),270*(j//3)))
   guide.extend([f'## {stamp(start)} – {stamp(start+seconds)}   {name}','',cue,''])
   start+=seconds;continue
  print(stamp(start),name,flush=True)
  i=0
  for fr in range(seconds*fps):
   t=fr/fps
   while i<len(cmds) and t>=cmds[i][1]+cmds[i][2]:
    part(bc,cmds[i]);i+=1
   _,c=copy(base,out);hand=None
   nxt=cmds[i] if i<len(cmds) else None
   past=cmds[i-1] if i else None
   if nxt and t>=nxt[1]:
    f=(t-nxt[1])/nxt[2]
    hand=part(c,nxt,ease(f) if nxt[0]=='photo' else f)
   else:
    a=past and past[0]=='ink';b=nxt and nxt[0]=='ink'
    t0=(past[1]+past[2]) if past else 0;t1=nxt[1] if nxt else seconds
    if a and b:
     prevtip=past[3][0][-1];tip=nxt[3][0][0]
     f=ease((t-t0)/(t1-t0));lift=sin(f*pi)*min(46,math.dist(prevtip,tip)*.21)
     hand=((prevtip[0]+(tip[0]-prevtip[0])*f,prevtip[1]+(tip[1]-prevtip[1])*f-lift),nxt[3][2])
    elif a and t-t0<.3:
     f=ease((t-t0)/.3);x,y=past[3][0][-1]
     hand=((x+183*f,y+540*f),past[3][2])
    elif b and t1-t<.29:
     f=ease((t1-t)/.29);x,y=nxt[3][0][0];hand=((x+60*f,y+290*f),nxt[3][2])
   if hand:
    c.save()
    if past and past[0]=='ink' and (not nxt or nxt[0]=='photo') and t>=past[1]+past[2]:opacity=1-ease((t-past[1]-past[2])/.27)
    elif nxt and nxt[0]=='ink' and (not past or past[0]=='photo') and t<nxt[1]:opacity=1-ease((nxt[1]-t)/.29)
    else:opacity=1
    if opacity<1:c.push_group()
    nib(c,*hand[0],hand[1],t)
    if opacity<1:c.pop_group_to_source();c.paint_with_alpha(opacity)
    c.restore()
   if prev and t<.49:
    c.identity_matrix();off=-round(ease(t/.49)*W)
    shadow=cairo.LinearGradient(W+off,0,W+off+64,0);shadow.add_color_stop_rgba(0,.1,.08,.04,.26);shadow.add_color_stop_rgba(1,.1,.08,.04,0)
    c.set_source(shadow);c.paint();c.set_source_surface(prev,off,0);c.paint()
   proc.stdin.write(out.get_data())
  start+=seconds;prev=base
 if preview:
  board.save(folder/(title+'.jpg'),quality=94)
  if not draw:(D.parent/'Paythree-Voice-Cues.md').write_text('\n'.join(guide))
 else:
  proc.stdin.close();assert proc.wait()==0
if __name__=='__main__':render('ink' in sys.argv,'movie' not in sys.argv)
