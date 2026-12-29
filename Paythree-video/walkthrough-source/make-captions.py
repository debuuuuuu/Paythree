"""Create approximate sentence-level captions from the chapter narration."""
import json
from pathlib import Path
import re
import textwrap
import wave

root=Path(__file__).resolve().parent
assets=root/"assets"
scripts=json.loads((assets/"narration.json").read_text())
def stamp(seconds):
    ms=round(seconds*1000)
    h,ms=divmod(ms,3600000)
    m,ms=divmod(ms,60000)
    s,ms=divmod(ms,1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
lines=[]
for i,script in enumerate(scripts):
    with wave.open(str(assets/f"speech{i+1:02}.wav")) as w:
        duration=w.getnframes()/w.getframerate()
    sentences=re.split(r"(?<=[.!?])\s+",script.strip())
    pieces=[]
    for sentence in sentences:
        chunks=textwrap.wrap(sentence,width=76,break_long_words=False,break_on_hyphens=False)
        pieces.extend(chunks)
    total=sum(len(s) for s in pieces)
    elapsed=0
    for piece in pieces:
        start=i*16+.65+duration*elapsed/total
        elapsed+=len(piece)
        end=i*16+.65+duration*elapsed/total
        caption="\n".join(textwrap.wrap(piece,width=42,break_long_words=False))
        lines.append(f"{len(lines)+1}\n{stamp(start)} --> {stamp(end)}\n{caption}\n")
(root.parent/"Paythree-Live-Walkthrough.srt").write_text("\n".join(lines))
