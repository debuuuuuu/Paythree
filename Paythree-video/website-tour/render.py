from tour import *
import sys,shutil,subprocess
fps=30
titles=['Homepage', 'Ask for approval', 'Block a payment', 'Agent Services', 'Run a GitHub query', 'Read the result and compare MCP', 'Launch App', 'Funding the jar', 'New session', 'Session limits', 'Optional permissions', 'Policies', 'Approvals', 'MCP settings', 'Cursor setup', 'Provider workspace', 'Publish a service', 'Sample listings', 'Jobs and settlement', 'Activity', 'Payment recovery', 'Audit log', 'Contacts', 'Emergency access control', 'Where to start']
def ease(t):
 t=max(0,min(1,t));return t*t*(3-2*t)
def stamp(t):return '%d:%02d'%divmod(t,60)
def timeline(p):
 out=[];offset=0;last=None
 for tag,t,dur,args in p.commands:
  if last:
   dist=math.dist(last,args[0][0]);offset+=min(.94,dist/785)+(.26 if dist>100 else 0)
  out.append([tag,t+offset,dur,args]);last=args[0][-1]
 scale=(p.duration-2.03)/(out[-1][1]+out[-1][2])
 return [(tag,.83+t*scale,dur*scale,a) for tag,t,dur,a in out]
def surface():return cairo.ImageSurface(cairo.FORMAT_RGB24,W,H)
def camera(c,view):
 x,y,w=view;c.scale(W/w,W/w);c.translate(-x,-y)
def image_at(img,view):
 base=surface();c=cairo.Context(base);camera(c,view)
 c.set_source_surface(img);c.get_source().set_filter(cairo.FILTER_BILINEAR);c.paint();return base
def shadow(c,rects,opacity=1):
 for x,y,w,h in rects:
  for k in range(36):
   c.set_source_rgba(.02,.023,.03,.047*opacity);c.rectangle(x-k*1.6,y-1.6*k,w+k*3.2,h+3.2*k);c.fill()
def paint_pen(c,cmds,i,t):
 if i==len(cmds):
  old=cmds[-1];f=ease((t-old[1]-old[2])/.24)
  if f>=1:return
  x,y=old[3][0][-1];col=old[3][2];x+=57*f;y+=62*f;opacity=1-f
 else:
  cur=cmds[i];pts,_,col,_,_=cur[3];opacity=1
  if t>=cur[1]:
   u=(t-cur[1])/cur[2];pos,col=part(c,cur,u);x,y=pos
  elif i:
   prev=cmds[i-1];a=prev[3][0][-1];b=pts[0];t0=prev[1]+prev[2]
   f=ease((t-t0)/(cur[1]-t0));x,y=[s+(e-s)*f for s,e in zip(a,b)]
   y-=sin(pi*f)*min(50,math.dist(a,b)*.18)
   if math.dist(a,b)>245:opacity=1-.78*sin(pi*f)
  else:
   f=ease((cur[1]-t)/.23);opacity=1-f
   if opacity<=0:return
   x,y=pts[0];x+=84*f;y+=34*f
 c.save();c.translate(x,y);c.scale(.77,.77)
 if opacity<1:
  c.rectangle(-8,-50,302,222);c.clip();c.push_group()
 nib(c,0,0,col,t)
 if opacity<1:c.pop_group_to_source();c.paint_with_alpha(opacity)
 c.restore()
def render(movie):
 stage=Path('/tmp/paythree-tour');stage.mkdir(exist_ok=True)
 if movie:
  ff=shutil.which('ffmpeg') or next(Path('/tmp/paythree-video-deps/imageio_ffmpeg/binaries').glob('ffmpeg-linux*'))
  proc=subprocess.Popen([str(ff),'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','bgr0','-video_size','1920x1080','-framerate',str(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','6','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',str(D.parent/'Paythree-Website-Tour.mp4')],stdin=subprocess.PIPE)
 else:
  guide=['# Paythree website tour','','Record your narration to the time marks below. The video runs 2 minutes 52 seconds. No funds move in the recording.','']
  board=Image.new('RGB',(1560,5*296),'#444')
 prev=None;start=0;target=surface()
 for j,p in enumerate(pages):
  img=cairo.ImageSurface.create_from_png(str(D/'screens'/(p.src+'.png')))
  view=p.view;cmds=timeline(p)
  base=image_at(img,view);bc=cairo.Context(base);camera(bc,view);shadow(bc,p.shade)
  if not movie:
   for cmd in cmds:part(bc,cmd)
   if not j:base.write_to_png(str(D.parent/'Paythree-Website-Cover.png'))
   b=io.BytesIO();base.write_to_png(b);b.seek(0)
   board.paste(Image.open(b).resize((516,290),Image.Resampling.LANCZOS),(520*(j%3),296*((j%15)//3)))
   if j in (14,len(pages)-1):
    board.save(stage/('sheet'+str(j)+'.jpg'),quality=96);board.paste('#444',(0,0,*board.size))
   guide.extend([f'### {stamp(start)} – {stamp(start+p.duration)}  /  {titles[j]}','',p.voice,''])
   start+=p.duration;continue
  print(stamp(start),p.src,flush=True);i=0
  x,y,w=view
  wide=1500 if p.src in ('hero','overview','form','sessions','catalog','guide') else min(1500,w*1.18)
  first=(max(0,min(1500-wide,x+(w-wide)*.5)),max(0,min(851-wide*9/16,y+(w-wide)*.28125)),wide)
  if j and p.src in ('blocked','jobs'):first=view
  if j and p.src=='ask':first=pages[j-1].view
  if p.src=='github-after':first=(74,90,1324)
  for fr in range(p.duration*fps):
   t=fr/fps;c=cairo.Context(target)
   while i<len(cmds) and t>=cmds[i][1]+cmds[i][2]:
    part(bc,cmds[i]);i+=1
   if t<.80:
    f=ease(t/.8);moving=tuple(a+(b-a)*f for a,b in zip(first,view))
    c.save();camera(c,moving);c.set_source_surface(img);c.paint();shadow(c,p.shade,f);c.restore()
    if prev and t<.29:
     c.set_source_surface(prev);c.paint_with_alpha(1-ease(t/.29))
   else:c.set_source_surface(base);c.paint()
   c.save();camera(c,view)
   paint_pen(c,cmds,i,t)
   left=p.duration-t
   if left<.52 and p.click:
    x0,y0=p.click;u=ease(1-left/.52)
    color(c,chalk,1-u);c.set_line_width(3);c.arc(x0,y0,6+37*u,0,2*pi);c.stroke()
    color(c,sun,sin(pi*u));c.arc(x0,y0,6,0,2*pi);c.fill()
   c.restore()
   proc.stdin.write(target.get_data())
  start+=p.duration;prev=base
 if movie:
  proc.stdin.close();assert proc.wait()==0
 else:(D.parent/'Paythree-Website-Voice-Cues.md').write_text('\n'.join(guide))
if __name__=='__main__':render('movie' in sys.argv)
