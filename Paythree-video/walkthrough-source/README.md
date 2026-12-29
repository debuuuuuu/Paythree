# Paythree live walkthrough

The 2 minute 40 second edit combines actual local website captures, a recorded
read-only MCP response, and animated diagrams of the Testnet settlement flow.
The website policy simulator and unverified provider samples are labeled.
The video does not show a real-money payment or claim a Mainnet launch.

## Files

- `assets/*.png` are local website captures.
- `assets/mcp-result.json` contains selected recorded MCP response data.
- `assets/narration.json` contains the spoken script.
- `assets/speech*.wav` contains the synthesized narration.
- `render.py` renders the video. `make-captions.py` produces approximate
  sentence-level subtitles.
- `make-thumbnail.py` creates a thumbnail from the homepage capture.

## Chapters

| Time | Topic |
| --- | --- |
| 0:00 | Introduction |
| 0:16 | Wallet and sessions |
| 0:32 | Policy controls |
| 0:48 | Live public APIs |
| 1:04 | MCP request and response |
| 1:20 | Provider marketplace |
| 1:36 | Testnet escrow |
| 1:52 | Verification and refunds |
| 2:08 | Payment recovery |
| 2:24 | Setup and launch status |

## Render

Install Python 3, Pillow and FFmpeg with libx264. The renderer uses Noto Sans,
DejaVu Sans Mono and Liberation Serif when available on Linux. Set `FFMPEG`
to the executable path if it is not on PATH.

```bash
python3 render.py --preview
python3 render.py
python3 make-captions.py
python3 make-thumbnail.py
```

The narration was synthesized locally using Piper and the
[Lessac medium voice](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US/lessac/medium).
The voice model is not bundled. The screenshots depict the local development
site. Settlement and recovery chapters are explanatory diagrams.
