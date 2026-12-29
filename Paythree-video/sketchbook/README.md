# Paythree sketchbook

Both films are silent 1920 × 1080 H.264 at 30 frames per second. Record a single narration against Paythree-Voice-Cues.md and use it with either version. The 13 pages have identical cut points. You can replace only the dashboard shot by swapping the section from 00:19 through 00:31.

## Render locally

Install Python 3, Pycairo, Pillow and an FFmpeg build with libx264 on PATH. From the directory containing this guide run the following commands.

```sh
python3 render.py
python3 render.py movie
python3 render.py ink movie
```

The first command renders the cover and the narration guide, plus a contact sheet in /tmp/paythree-book. The second renders Paythree-Sketchbook.mp4 with taped website captures, and the third renders Paythree-Ink.mp4 with only drawn illustrations. Outputs go one directory above this guide. Running the commands again replaces these outputs.

## Edit

- The stroke alphabet, pen tip, character and paper are drawn in pen.py.
- Edit the page text, cue lines and timings in story.py. Coordinates use a 1280 × 720 page scaled to 1080p. If you change durations, also update the total in the recording guide preface in render.py.
- The GitHub figures in receipt.json are selected public fields from a read-only public_data_query call via the local MCP server. They describe the moment of capture. Rendering uses no credentials or external requests.
- The web captures in walkthrough-source/assets show the local website, a signed-in overview with a pending smart account, a policy simulation, a public API query and a sample listing. The wallet address and private sign-in link are excluded.
- Escrow, buyer review, refunds and the recovery pilot are illustrated explanations. No payments were sent during filming. Keep the Testnet and sample labels if editing these scenes.
