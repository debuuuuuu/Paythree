# Paythree narrated website tour

The finished edit is 2 minutes 55 seconds. The standalone narration stays local. The separate SRT has 57 timed English captions. The MP4 contains selectable captions and 11 chapters. Some players turn captions on by default. You can switch them off to view the full annotations.

The 25 shots use local website captures with masked wallet data. The GitHub query and the separate read-only MCP result are real. Payment decisions are examples. Escrow, refunds and recovery are explained over the Testnet dashboard without a live transaction.

## Rebuild

From this folder, use Python 3 with Pycairo, Pillow and FFmpeg with libx264 on PATH.

```sh
# Recover the soundtrack from the finished movie if the local WAV is absent.
test -f ../Paythree-Narration.wav || ffmpeg -i ../Paythree-Final.mp4 -vn -ac 1 ../Paythree-Narration.wav
python3 voiced.py movie
python3 finish.py
```

The first command draws a new picture track and writes subtitles. The second attaches the cleaned WAV, English subtitles and chapters. Both commands overwrite their outputs one folder above this file. The original voice recording is excluded from this package.

Edit the shot starts and caption lines in narrated.json, the pen cues in voiced.py and the camera in sync.py. The underlying website shots are in tour.py. The snippet below the timed page definitions converts elapsed seconds to 30 fps frame boundaries.
