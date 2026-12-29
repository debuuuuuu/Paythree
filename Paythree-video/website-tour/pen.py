"""An original pen alphabet and animated strokes, in page coordinates."""
import cairo,random,math,os,io,functools
from pathlib import Path
from PIL import Image,ImageOps
from math import pi,sin,cos,hypot
D=Path(__file__).resolve().parent
W,H=1920,1080
ink='#192942'; blue='#265cc4'; red='#e34b34'; green='#087b67'; gold='#ffd15a'; grey='#64748b'; white='#fffdf6'
# Each pair is a nib stop. A slash lifts the pen. Curved strokes use ~.
alphabet={
'A':'0,10 3.6,0 7,10/1.4,6.6 5.9,6.4','B':'0,10 0,0/~0,0 4,0 6,1.6 5,4 1,5 4,5 6.5,6 6,8.7 3,10 0,10',
'C':'~6,1 4,0 1,1 0,5 1,9 4,10 6.5,8.5','D':'0,0 0,10/~0,0 4,0.5 6,3 6,6 4,9 0,10',
'E':'6,0 0,0 0,10 6,9.8/0,5 4.5,4.8','F':'6,0 0,0 0,10/0,5.2 4.7,5',
'G':'~6.5,1 4,0 1,1.4 0,5 1,9 4,10 6.5,8 6.6,5.6/6.6,5.6 3.5,5.6','H':'0,0 0,10/6,0 6.2,10/0,5 6,4.8',
'I':'0,0 4,0/2,0 2,10/0,10 4,10','J':'1,0 6,0/~5,0 5,7 4,9.5 1.5,10 0,8',
'K':'0,0 0,10/6,0 0,5.5 6.2,10','L':'0,0 0,10 5.5,9.8','M':'0,10 .3,0 4,6.5 7.7,0 8.1,10',
'N':'0,10 0,0 6.6,10 6.4,0','O':'~3,0 1,.8 0,4.4 .5,8 3,10 6,9 7,5 6,1 3,0',
'P':'0,10 0,0/~0,0 4,0 6.2,1.5 5.6,4.5 2.7,5.8 0,5.7','Q':'~3,0 1,.8 0,4.4 .5,8 3,10 6,9 7,5 6,1 3,0/4.4,7 8.3,11',
'R':'0,10 0,0/~0,0 4,0 6.2,1.5 5.6,4.5 2.7,5.4 0,5.2/2.1,5.4 6.7,10',
'S':'~6,1 4,0 1,.5 .1,2.4 1.1,4 5.2,5.5 6.3,7.7 4.5,9.8 1.6,10 0,8.9',
'T':'0,0 7,0/3.4,.1 3.6,10','U':'~0,0 0,6 .7,9 3.3,10 6,8 6.6,0',
'V':'0,0 3.3,10 6.8,0','W':'0,0 2,10 5,3 7,10 10,0','X':'0,0 6.5,10/6.5,0 0,10',
'Y':'0,0 3.5,5 7,0/3.5,5 3.4,10','Z':'0,0 6.7,0 0,10 6.8,10',
'a':'~5,4 3,3 .6,4.6 0,8 1.6,10 4,9 5.1,5/5.2,3.4 5.1,9.8 6,10',
'b':'0,-.5 0,10/~0,6 2.3,3 5,3.6 5.6,6 4.7,9 2.1,10 .1,9',
'c':'~5,4 3,3.2 .5,5 0,8 2,10 5,9','d':'~5.2,4 3,3.3 .5,5 0,8 1.6,10 4,9 5.2,6/5.4,-.5 5.2,10',
'e':'~.3,6.8 4,6 5,4.8 4,3.2 1.6,3.8 0,6.8 .8,9 3.3,10 5.4,9',
'f':'~5,.4 3,0 1.6,1.5 1.3,10/0,4 4.3,3.8',
'g':'~5,4 3,3 0,5 .3,8.6 3,9.4 5,6.5/~5,3.3 5.1,10 4,13.2 1,13.5 0,12.6',
'h':'0,-.4 0,10/~.1,6 2.2,3.5 4.5,3.6 5,6 5.2,10','i':'1,3.4 1,10/.9,.5 1,.7',
'j':'~2.5,3.5 2.6,10 2,13 0,13.4/2.5,.6 2.5,.8','k':'0,0 0,10/4.9,3.2 .3,6.7 5.2,10',
'l':'~.5,-.2 .3,7 .6,9.7 1.9,10','m':'0,3.2 0,10/~0,6 1.8,3.3 3.6,4 4,9.8/~4,6 6,3.3 8,4 8.2,10',
'n':'0,3.4 .1,10/~0,6.5 2,3.7 4.2,3.5 5,5.4 5.1,10',
'o':'~2.6,3.2 .5,4.5 0,7 1,9.6 3.3,10 5.3,8 5.3,5 4,3.5 2.6,3.2',
'p':'0,3.4 .2,13.7/~0,5.7 2.2,3.5 4.6,4 5.4,6.5 3.5,9.5 .3,9.2',
'q':'~5,4 3,3.2 .4,5 0,8 1.7,9.7 4,9 5,6/5.3,3.3 5,13.7',
'r':'0,3.4 0,10/~0,7 1.8,4 4,3.4','s':'~4.6,4 2,3.2 .4,4.5 1,6 4,7 4.5,9 2,10 0,9.4',
't':'~2,.6 1.8,7.8 2.4,10 4.3,9.4/0,4.1 4.4,3.8','u':'~0,3.5 .1,8 1.4,10 3.5,9.6 5.1,6/5.2,3.2 5.2,10',
'v':'0,3.4 2.6,10 5.5,3.3','w':'0,3.2 1.8,10 4.2,5.2 6,10 8.4,3.3','x':'0,3.6 5,10/5.4,3.3 0,10',
'y':'0,3.5 2.8,10/~5.7,3.2 2.3,11.5 1,13.5 0,13.7','z':'0,3.5 5.1,3.3 0,10 5.2,9.8',
'0':'~3,0 1,1 0,6 .7,9 3,10 5,8.6 6,3.5 5,1 3,0','1':'0,2 2.7,.2 2.6,10/.2,10 5,10',
'2':'~0,2 2,0 5,.4 6,3 4,6 0,10/0,10 6.3,9.7',
'3':'~0,1 3,0 5.5,1 5,3.5 2.3,4.8 5,5.6 6,8 4,10 1.5,10 0,9',
'4':'4,0 0,6.7 6.6,6.5/5,2 5,10','5':'6,0 1,0 .4,4.6/~.4,4.6 3.3,4 5.4,5 5.7,8 3,10 0,9.4',
'6':'~5,0 2,1 0,5.5 .5,8.7 3,10 5.5,8.5 5.1,5.6 2.6,5 .2,6.5','7':'0,0 6,0 1.4,10',
'8':'~3,0 .5,1 .5,3 4,5.5 5.8,8 4.4,10 1.6,10 0,8 1,6 5,3 5,1 3,0',
'9':'~5.6,4 5,1 2.6,0 .3,1.4 .4,4.5 3,5.5 5.6,3.7 5,7 2,10',
'.':'0,9.6 .2,10',',':'1.1,9.4 0,11.6','?':'~0,2 1,0 4,0 5.3,2 4,4.5 2.4,6 2.5,7/2.5,9.7 2.6,10',
'!':'1,0 .6,7/.6,9.6 .7,10','-':'0,6 4.8,5.8','_':'0,11 6,11','+':'0,5 6,5/3,2 3,8',
'=':'0,4 6,4/0,7 6,7',"'":'1,0 .3,2',':':'.5,4 .6,4.3/.4,9 .5,9.3','%':'0,10 7,0/~1,0 0,1 1,2 2,1 1,0/~6,8 5,9 6,10 7,9 6,8',
'/':'0,10 5,0','(':'~3,-1 .3,3 .4,8 3,12',')':'~0,-1 2.6,3 2.4,8 0,12',
}
def smooth(p):
 if len(p)<3:return p
 out=[]
 for i in range(len(p)-1):
  a,b,c,e=p[max(0,i-1)],p[i],p[i+1],p[min(i+2,len(p)-1)]
  for j in range(9):
   u=j/9
   out.append(tuple(.5*(2*y+(-x+z)*u+(2*x-5*y+4*z-w)*u*u+(-x+3*y-3*z+w)*u**3) for x,y,z,w in zip(a,b,c,e)))
 return out+[p[-1]]
def parse(g):
 parts=[g] if g=='/' else alphabet[g].split('/')
 return [(s.startswith('~'),[tuple(map(float,q.split(','))) for q in ('0,10 5,0' if g=='/' else s.lstrip('~')).split()]) for s in parts]
def advance(g):
 return 4.6 if g==' ' else max(x for _,p in parse(g) for x,y in p)+2.25
def color(c,h,a=1):
 c.set_source_rgba(*(int(h[i:i+2],16)/255 for i in (1,3,5)),a)
def path(c,pts):
 c.move_to(*pts[0])
 for q in pts[1:]: c.line_to(*q)
def stroke(c,pts,h,w,alpha=1):
 color(c,h,alpha);c.set_line_width(w);c.set_line_cap(1);c.set_line_join(1);path(c,pts);c.stroke()
def fill(c,p,h,alpha=1):
 color(c,h,alpha);path(c,p);c.close_path();c.fill()
def egg(x,y,a,b,phase=0):
 return [(x+a*cos(t)*(1+.016*sin(3*t+phase)),y+b*sin(t)*(1+.013*cos(5*t+phase))) for t in [phase+i*2*pi/72 for i in range(74)]]
class Page:
 def __init__(self,index):
  self.r=random.Random(200+index);self.commands=[];self.t=.08;self.idx=index
 def wait(self,dt): self.t+=dt
 def line(self,p,col=ink,w=3.4,curve=False,speed=810,alpha=1):
  if curve:p=smooth(p)
  pts=[p[0]]
  for a,b in zip(p,p[1:]):
   n=max(1,math.ceil(math.dist(a,b)/12))
   for j in range(1,n+1):
    f=j/n
    pts.append(tuple(x+(y-x)*f+self.r.uniform(-.52,.52)*min(1,math.dist(a,b)/10) for x,y in zip(a,b)))
  lens=[0]
  for a,b in zip(pts,pts[1:]):lens.append(lens[-1]+math.dist(a,b))
  duration=max(.022,lens[-1]/speed)*self.r.uniform(.93,1.07)
  self.commands.append(('ink',self.t,duration,(pts,lens,col,w*self.r.uniform(.93,1.07),alpha)))
  self.t+=duration+.024
 def write(self,x,y,s,size=36,col=ink,limit=1140,tilt=0,weight=1):
  scale=min(size/10,limit/sum(advance(g) for g in s))
  start=x
  for g in s:
   if g!=' ':
    Y=y+self.r.uniform(-.24,.24)*scale+(x-start)*tilt+math.sin((x-start)/55)*scale*.14
    sk=self.r.uniform(.035,.14); sy=scale*self.r.uniform(.966,1.036);sx=scale*self.r.uniform(.96,1.04)
    rot=self.r.uniform(-.04,.04)
    for curve,pts in parse(g):
     p=[(x+sx*(a+sk*(10-b)+self.r.uniform(-.068,.068)),Y+sy*(b+rot*a+self.r.uniform(-.067,.067))) for a,b in pts]
     self.line(p,col,max(1.85,scale*1.03)*weight,curve,600)
   else:self.wait(.065)
   x+=scale*advance(g)
 def oval(self,x,y,a,b,col=ink,w=3.3): self.line(egg(x,y,a,b,self.r.uniform(-1,1)),col,w)
 def arc(self,p,col=ink,w=3.4):self.line(p,col,w,True)
 def arrow(self,p,col=blue,w=4):
  self.arc(p,col,w)
  x,y=p[-1];u=math.atan2(y-p[-2][1],x-p[-2][0]); a,b=[(x-19*cos(u+i),y-19*sin(u+i)) for i in (-.54,.54)]
  self.line([a,(x+1,y),b],col,w)
 def wash(self,x,y,length,col=gold,w=25):
  self.line([(x,y),(x+length*.54,y-2),(x+length,y-5)],col,w,True,1500,.58)
 def check(self,x,y):self.line([(x,y),(x+10,y+11),(x+31,y-16)],green,5)
 def rect(self,x,y,a,b,col=ink,w=3):
  self.line([(x+2,y),(x+a-8,y-1),(x+a,y+6),(x+a+1,y+b-3),(x+a-6,y+b),(x,y+b+1),(x-2,y+6),(x+2,y-1)],col,w)
 def photo(self,file,crop,x,y,width,angle=-.025):
  img=Image.open(D.parent/'walkthrough-source/assets'/(file+'.png')).convert('RGB').crop(crop)
  img=img.resize((round(width*1.5),round(width*1.5*img.height/img.width)),Image.Resampling.LANCZOS)
  b=io.BytesIO();img.save(b,format='PNG');b.seek(0)
  self.commands.append(('photo',self.t,.52,(cairo.ImageSurface.create_from_png(b),x,y,angle)))
  self.t+=.67

def heading(p,s,note=''):
 p.write(97,60,s,52,ink,1030,-.012,1.08)
 if note:p.write(960,145,note,21,red,245,-.05)
def bot(p,x,y,u=1,pose=0):
 def a(points,c=ink,w=4):p.arc([(x+u*i,y+u*j) for i,j in points],c,w*u)
 def l(points,c=ink,w=4):p.line([(x+u*i,y+u*j) for i,j in points],c,w*u)
 def o(i,j,w,h,c=ink,t=4):p.oval(x+i*u,y+j*u,w*u,h*u,c,t*u)
 a([(-60,-48),(-74,-43),(-80,-4),(-75,28),(-54,39),(37,36),(69,27),(74,-14),(64,-46),(28,-52),(-60,-48)])
 l([(-8,-52),(-19,-76)],blue);o(-20,-81,7,7,red)
 a([(-77,-18),(-91,-17),(-93,6),(-79,9)],blue)
 a([(73,-24),(85,-21),(87,1),(75,6)],blue)
 for i in [-25,27]:l([(i,-17),(i+1,-6)],ink,8)
 a([(-15,11),(-2,18),(15,10)],ink,3.5)
 for i in (-55,44):
  for j in range(2):l([(i+j*6,3),(i+j*6-3,10)],red,2.6)
 a([(-35,40),(-45,66),(-42,102),(-19,107),(39,102),(37,59),(27,36)])
 l([(-21,63),(-21,84),(18,81),(17,61),(-21,63)],blue,3)
 l([(-10,74),(-4,78),(7,67)],green,3)
 for i in [-21,23]:
  l([(i,108),(i-1,121),(i+11,122)],ink,5)
 if pose==1:
  a([(40,68),(67,82),(91,37)]);l([(83,35),(91,40),(100,32)],blue)
 else:
  a([(39,69),(68,82),(92,73)]);a([(93,67),(91,75),(100,80)],blue)
 a([(-44,67),(-64,72),(-68,90)])
 l([(-75,91),(-68,87),(-60,94)],blue)
def star(p,x,y,r,c=gold):
 p.line([(x+r*(1 if i%2==0 else .39)*cos(-pi/2+i*pi/5),y+r*(1 if i%2==0 else .39)*sin(-pi/2+i*pi/5)) for i in range(11)],c,3.4)
def jar(p,x,y):
 p.arc([(x-60,y-70),(x-61,y-53),(x-79,y-28),(x-78,y+80),(x-66,y+102),(x+57,y+102),(x+77,y+88),(x+79,y-23),(x+60,y-53),(x+57,y-70)])
 p.rect(x-67,y-90,134,20,blue,4)
 for i in range(8):p.line([(x-57+i*16,y-88),(x-60+i*16,y-75)],blue,2.4)
 for i,j in [(-43,72),(7,74),(43,60),(-15,40)]:
  p.oval(x+i,y+j,18,17,'#e09a1b',4)
 p.write(x-52,y-30,'JAR',32,green,112)
def lock(p,x,y):
 p.arc([(x-32,y-17),(x-31,y-53),(x-7,y-70),(x+25,y-60),(x+34,y-16)],ink,5)
 p.rect(x-49,y-18,98,77,blue,4)
 p.oval(x,y+10,8,8);p.line([(x,y+17),(x-1,y+34)],ink,6)
def banner(p,x,y,w,h):
 p.rect(x,y,w,h,ink,3.3)
 p.oval(x+w*.77,y+h*.29,h*.112,h*.11,red,4)
 p.arc([(x+9,y+h-17),(x+w*.3,y+h*.42),(x+w*.56,y+h*.83),(x+w*.71,y+h*.6),(x+w-8,y+h-15)],blue,4)
 p.line([(x+11,y+h-8),(x+w-10,y+h-9)],green,3)
def sheet(p,x,y,w,h):
 p.line([(x+3,y),(x+w-37,y-2),(x+w,y+34),(x+w+2,y+h),(x-1,y+h-3),(x,y)])
 p.line([(x+w-37,y),(x+w-37,y+37),(x+w,y+35)])
 for i in range(3):p.line([(x+19,y+57+20*i),(x+w-24-i*11,y+55+20*i)],blue,3)
def rays(p,x,y,col=red):
 for a in [-1.42,-.85,-.27]:p.line([(x+19*cos(a),y+19*sin(a)),(x+42*cos(a),y+42*sin(a))],col,4)

def paper():
 im=cairo.ImageSurface(cairo.FORMAT_RGB24,W,H);c=cairo.Context(im);c.scale(1.5,1.5)
 color(c,'#fbf7ec');c.paint()
 r=random.Random(57)
 for j in range(28000):
  x,y=r.random()*1280,r.random()*720
  stroke(c,[(x,y),(x+r.uniform(.1,2.1),y+r.uniform(-.24,.24))],ink,.55,r.random()*.057)
 for x in range(25,1280,28):
  for y in range(18,720,28):
   color(c,'#577aa3',.22);c.arc(x,y,.94,0,2*pi);c.fill()
 stroke(c,[(63,0),(62,720)],red,1.15,.30)
 for y in range(56,720,121):
  for dx,dy,r,h in [(1,2,10,'#ffffff'),(0,0,10,'#bdb9b0'),(-1,1,8,'#293641')]:
   color(c,h);c.arc(28+dx,y+dy,r,0,2*pi);c.fill()
 return im

def nib(c,x,y,col,t):
 c.save();c.translate(x,y);c.rotate(-.14+.048*sin(t*2.4))
 shape=[(0,0),(11,5),(36,13),(52,16),(214,81),(221,92),(211,112),(202,114),(40,45),(27,36),(9,16)]
 for a in [12,8,5]:
  fill(c,[(i+a*.4,j+a) for i,j in shape],ink,.065)
 fill(c,[(0,0),(14,4),(11,16),(0,5)],col)
 fill(c,[(9,3),(47,16),(34,42),(9,14)],'#354256')
 fill(c,[(39,11),(209,79),(197,112),(27,41)],'#233148')
 fill(c,[(46,15),(192,73),(183,98),(35,39)],'#f0ecde')
 fill(c,[(57,19),(72,25),(62,51),(46,45)],col)
 fill(c,[(178,68),(217,82),(223,89),(213,114),(204,116),(166,100)],col)
 stroke(c,[(55,24),(162,67)],white,2.6,.78)
 stroke(c,[(79,41),(121,58)],ink,4)
 stroke(c,[(80,49),(144,75)],ink,1.5)
 c.restore()

def photo(c,args,f):
 img,x,y,angle=args;w=img.get_width()/1.5;h=img.get_height()/1.5
 c.save();c.translate(x+w/2,y+h/2-36*(1-f));c.rotate(angle+.045*(1-f));c.translate(-w/2,-h/2)
 c.push_group()
 for k in range(10):
  color(c,ink,.033);c.rectangle(-10-k/2,-7+k*.1,w+23+k,h+22+k);c.fill()
 color(c,white);c.rectangle(-10,-10,w+20,h+20);c.fill()
 c.save();c.scale(1/1.5,1/1.5);c.set_source_surface(img);c.paint();c.restore()
 for dx,dy,rot in [(w*.18,-6,-.09),(w*.83,h+7,-.08)]:
  c.save();c.translate(dx,dy);c.rotate(rot)
  fill(c,[(-44,-10),(44,-10),(42,-5),(46,1),(43,11),(-46,10),(-43,4),(-46,-3)],'#e9cf94',.83)
  c.restore()
 c.pop_group_to_source();c.paint_with_alpha(f);c.restore()

def part(c,cmd,f=1):
 tag,t,dur,args=cmd
 if tag=='photo':photo(c,args,f);return
 pts,lens,col,w,alpha=args
 if f==1:stroke(c,pts,col,w,alpha);return
 import bisect
 dist=f*lens[-1];i=min(len(pts)-1,max(1,bisect.bisect_left(lens,dist)))
 a,b=pts[i-1],pts[i];u=(dist-lens[i-1])/max(.0001,lens[i]-lens[i-1])
 pos=tuple(v+(z-v)*u for v,z in zip(a,b))
 stroke(c,pts[:i]+[pos],col,w,alpha)
 return pos,col
