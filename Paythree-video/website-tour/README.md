# Paythree website tour

The full-screen cut is 2 minutes 52 seconds long. It contains no sound. Use Paythree-Website-Voice-Cues.md to record your own narration. For the clearest button labels, export at 1080p or higher.

## Edit and render

Use Python 3 with Pycairo and Pillow, plus FFmpeg with libx264 on PATH. In the folder with this file, run the following commands.

```sh
python3 render.py
python3 render.py movie
```

The first command writes the cover and narration cues one folder above the script, plus two contact sheets for visual checks under /tmp/paythree-tour. The second renders the MP4. Rendering replaces the outputs with the same names.

- tour.py contains the shots in order. Each Shot sets the source name, seconds, camera crop (left, top, width), recording cue, optional tap location and optional area to dim. Pen coordinates refer to the 1501 × 851 capture. A ring takes its center and two radii.
- pen.py contains the original pen paths, handwriting and marker.
- render.py moves the camera, animates the pen, and writes the video.
- screens contains local Paythree captures with private identifiers and jar amounts masked. Preserve the masking if you replace a capture.
- receipt.json holds public fields from the separate read-only MCP call to public_data_query for stellar/stellar-core. The GitHub result on screen is from the web interface. Values can change over time.

This is a walkthrough assembled from screen captures. Highlights and tap indicators illustrate the controls. No session was issued, service published, payment sent or access revoked for this tour. The simulator is illustrative. Jobs and payment recovery show the current empty account views.
