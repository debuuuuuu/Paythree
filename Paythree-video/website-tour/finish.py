"""Rebuild with python3 voiced.py movie followed by python3 finish.py"""
from voiced import *
ff=shutil.which('ffmpeg') or next(Path('/tmp/paythree-video-deps/imageio_ffmpeg/binaries').glob('ffmpeg-linux*'))
chapters=[(0,'Paythree and spending controls'),(3,'Agent Services and the GitHub API'),(6,'Freighter and the spending jar'),(8,'Session budgets and permissions'),(11,'Policies and approvals'),(13,'MCP setup in Cursor'),(15,'Publishing a service'),(18,'Testnet escrow and refunds'),(19,'Activity and payment recovery'),(21,'Audit log and contacts'),(23,'Emergency controls and closing')]
s=';FFMETADATA1\ntitle=Paythree | AI payments on Stellar\n'
for i, (idx,label) in enumerate(chapters):
 end=frame[chapters[i+1][0]] if i+1<len(chapters) else frame[-1]
 s+=f'[CHAPTER]\nTIMEBASE=1/30\nSTART={frame[idx]}\nEND={end}\ntitle={label}\n'
(D/'chapters.txt').write_text(s)
pic=Path(os.getenv('VIDEO_TRACK',str(out/'Paythree-Picture.mp4')))
subprocess.run([str(ff),'-y','-loglevel','error','-i',str(pic),'-i',str(out/'Paythree-Narration.wav'),'-i',str(out/'Paythree-Final.srt'),'-i',str(D/'chapters.txt'),'-map','0:v','-map','1:a','-map','2:s','-map_metadata','3','-map_chapters','3','-c:v','copy','-c:a','aac','-b:a','192k','-ac','2','-af','pan=stereo|c0=c0|c1=c0','-c:s','mov_text','-metadata:s:s:0','language=eng','-metadata:s:a:0','language=eng','-disposition:s:0','0','-movflags','+faststart',str(out/'Paythree-Final.mp4')],check=True)
