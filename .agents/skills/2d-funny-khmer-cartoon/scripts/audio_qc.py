#!/usr/bin/env python3
"""Usage: audio_qc.py final.mp4  -  report loudness and true peak (needs only FFmpeg)."""
import re, subprocess, sys

r = subprocess.run(["ffmpeg", "-nostats", "-i", sys.argv[1], "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"],
                   capture_output=True, text=True)
summary = r.stderr.split("Summary:")[-1]
loud = re.search(r"I:\s+(-?[\d.]+)", summary)
peak = re.search(r"Peak:\s+(-?[\d.]+|-inf)", summary)
if r.returncode or not loud or not peak:
    sys.exit("Could not measure audio")
i, p = float(loud[1]), float(peak[1])
print(f"Integrated {i} LUFS (target -14): {'OK' if abs(i + 14) <= 1.5 else 'CHECK'}")
print(f"True peak {p} dBFS (target <= -1): {'OK' if p <= -1 else 'CHECK'}")
