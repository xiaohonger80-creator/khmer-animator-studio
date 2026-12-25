#!/usr/bin/env python3
"""Assemble supplied clips/images/audio into a 1080x1920 video with FFmpeg. Generates no art or voice."""
import argparse, json, shutil, subprocess, sys, tempfile
from pathlib import Path

W, H, FPS = 1080, 1920, 30

def run(args, cwd=None):
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error"] + args, cwd=cwd)
    if r.returncode:
        sys.exit("FFmpeg failed")

def find(folder, stem, exts):
    return next((folder / (stem + e) for e in exts if (folder / (stem + e)).exists()), None)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project"); ap.add_argument("--assets", default="assets")
    ap.add_argument("-o", "--out", default="final.mp4"); ap.add_argument("--subs")
    ap.add_argument("--placeholder", action="store_true", help="use colored frames for missing visuals")
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        sys.exit("FFmpeg not found on PATH")
    scenes = json.loads(Path(a.project).read_text(encoding="utf-8"))["scenes"]
    root, audio = Path(a.assets), [".wav", ".mp3", ".m4a"]
    fit = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1"
    with tempfile.TemporaryDirectory() as tmp:
        tmp, parts = Path(tmp), []
        for n, s in enumerate(scenes, 1):
            name, d = f"scene_{n:02d}", s["duration"]
            clip = find(root / "clips", name, [".mp4", ".mov", ".webm"])
            img = find(root / "images", name, [".png", ".jpg", ".jpeg", ".webp"])
            vf = f"{fit},fps={FPS}"
            if clip:
                src = ["-i", str(clip)]
                vf += f",tpad=stop_mode=clone:stop_duration={d}"
            elif img:
                src = ["-loop", "1", "-framerate", str(FPS), "-i", str(img)]
                if "Zoom" in s["camera"]:
                    step = f"on/{d*FPS}*0.12"
                    z = f"1.12-{step}" if "Out" in s["camera"] else f"1+{step}"
                    vf = f"{fit},zoompan=z='{z}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps={FPS}"
            elif a.placeholder:
                color = ["0xF4A261", "0x2A9D8F", "0xE76F51", "0x457B9D"][n % 4]
                src = ["-f", "lavfi", "-i", f"color=c={color}:s={W}x{H}:r={FPS}"]
            else:
                sys.exit(f"Missing visual for {name} (add a file or use --placeholder)")
            tracks = [t for t in (find(root / "voice", name, audio), find(root / "sfx", name, audio)) if t]
            args = src[:]
            for t in tracks:
                args += ["-i", str(t)]
            if not tracks:
                args += ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]
            count = max(len(tracks), 1)
            mix = "".join(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo[a{i}];" for i in range(1, count + 1))
            mix += "".join(f"[a{i}]" for i in range(1, count + 1))
            mix += f"amix=inputs={count}:duration=longest:normalize=0,apad[a]"
            part = tmp / f"{name}.mp4"
            run(args + ["-filter_complex", f"[0:v]{vf},format=yuv420p[v];{mix}", "-map", "[v]", "-map", "[a]",
                        "-t", str(d), "-c:v", "libx264", "-c:a", "pcm_s16le", "-f", "mov", str(part)])
            parts.append(part)
        (tmp / "list.txt").write_text("".join(f"file '{p.name}'\n" for p in parts))
        run(["-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "-f", "mov", "joined.mov"], cwd=tmp)
        args = ["-i", "joined.mov"]
        music = find(root, "music", audio)
        loud = "loudnorm=I=-14:TP=-1.5:LRA=7,aresample=48000"
        if music:
            args += ["-stream_loop", "-1", "-i", str(music.resolve()), "-filter_complex",
                     "[0:a]asplit[v][key];[1:a]aresample=48000,volume=0.25[m];"
                     "[m][key]sidechaincompress=threshold=0.03:ratio=4:attack=20:release=300[d];"
                     f"[v][d]amix=inputs=2:duration=first:normalize=0,{loud}[a]",
                     "-map", "0:v", "-map", "[a]"]
        else:
            args += ["-af", loud]
        if a.subs:
            shutil.copy(a.subs, tmp / "subs.srt")
            args += ["-vf", "subtitles=subs.srt:force_style='FontName=Noto Sans Khmer,FontSize=13,Outline=2,MarginV=60'",
                     "-c:v", "libx264"]
        else:
            args += ["-c:v", "copy"]
        run(args + ["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-t", str(sum(s["duration"] for s in scenes)),
                    str(Path(a.out).resolve())], cwd=tmp)
    print("OK:", a.out)

if __name__ == "__main__":
    main()
