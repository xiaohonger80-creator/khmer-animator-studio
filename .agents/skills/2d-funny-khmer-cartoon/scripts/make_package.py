#!/usr/bin/env python3
"""Validate project.json and write the production package."""
import argparse, json, sys
from pathlib import Path

STYLE = ("2D digital illustration, cute cartoon animation style, colorful hand-drawn artwork, clean bold black outlines, "
         "simple rounded shapes, oversized expressive eyes, soft cel shading, bright clothing, detailed illustrated "
         "Cambodian background, professional 2D animated series look, vertical 9:16")
AVOID = "photorealistic, 3D render, CGI, text, captions, watermark, logo, extra fingers, duplicated characters"

def tc(s):
    return f"{int(s)//60:02d}:{int(s)%60:02d}"

def validate(p):
    errors, warns = [], []
    chars = {c["id"]: c for c in p["characters"]}
    for c in chars.values():
        if not c.get("offscreen") and not c.get("lock"):
            errors.append(f"{c['id']}: missing lock")
    for n, s in enumerate(p["scenes"], 1):
        d = s.get("duration", 0)
        if not isinstance(d, int) or d <= 0:
            errors.append(f"scene {n}: duration must be a positive whole number"); continue
        if not 3 <= d <= 8:
            warns.append(f"scene {n}: {d}s is outside 3-8s")
        for key in ("camera", "location", "description", "actions", "faces", "body", "comedy",
                    "image", "start", "motion", "end", "sfx", "music"):
            if not s.get(key):
                errors.append(f"scene {n}: missing {key}")
        for cid in s["characters"] + [x[0] for x in s["dialogue"]]:
            if cid not in chars:
                errors.append(f"scene {n}: unknown character {cid}")
        length = sum(len(line.replace(" ", "")) for _, line in s["dialogue"])
        if length > d * 15:
            warns.append(f"scene {n}: dialogue may be too long ({length} chars in {d}s)")
    return errors, warns

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project"); ap.add_argument("-o", "--out", default="output")
    a = ap.parse_args()
    p = json.loads(Path(a.project).read_text(encoding="utf-8"))
    errors, warns = validate(p)
    for w in warns: print("WARNING:", w)
    if errors:
        sys.exit("\n".join("ERROR: " + e for e in errors))
    chars = {c["id"]: c for c in p["characters"]}
    md = [f"# {p['title_km']}", f"**{p['title']}** · {p['category']} · 9:16 · {sum(s['duration'] for s in p['scenes'])}s",
          "", "## សាច់រឿង", p["story_km"], "", "## ១. តួអង្គ (Character Reference)"]
    labels = [("age","Age"),("gender","Gender"),("face","Face shape"),("body","Body proportions"),("hairstyle","Hairstyle"),
              ("hair_color","Hair color"),("skin","Skin tone"),("eyes","Eye shape"),("clothing","Clothing"),
              ("accessories","Accessories"),("personality","Personality"),("voice_personality","Voice personality"),
              ("speaking_style","Speaking style"),("expressions","Typical expressions"),("movements","Typical movements")]
    views = ["front view, full body", "side view, full body", "back view, full body", "three-quarter view, full body",
             "facial expression sheet: neutral, happy, shocked, angry, confused, smug, exhausted",
             "pose sheet: standing, sitting, running, pointing, arms crossed, signature pose"]
    for c in chars.values():
        if c.get("offscreen"):
            continue
        md += [f"\n### {c['id']} — {c['name_km']} ({c['name_en']})"] + [f"- {l}: {c.get(k,'')}" for k, l in labels]
        md += ["", "Reference sheet prompts:", "```"]
        md += [f"{c['lock']} Character reference, {v}, plain white background. {STYLE}. Avoid: {AVOID}\n" for v in views]
        md += ["```"]
    md += ["", "## ២. អត្ថបទសន្ទនា (Khmer Script)"]
    srt, t, board = [], 0, ["", "## ៣–៥. Storyboard, Image Prompts, Video Prompts"]
    for n, s in enumerate(p["scenes"], 1):
        start, end = t, t + s["duration"]; t = end
        lines = [f"{chars[c]['name_km']}៖ {x}" for c, x in s["dialogue"]]
        md.append(f"\n**ឈុត {n:02d}** ({tc(start)}-{tc(end)})  \n" + ("  \n".join(lines) or "—"))
        at, total = start * 1000, sum(len(x) for _, x in s["dialogue"])
        for _, x in s["dialogue"]:
            until = at + s["duration"] * 1000 * len(x) // total
            a_, b_ = (f"00:{tc(v // 1000)},{v % 1000:03d}" for v in (at, until))
            srt.append(f"{len(srt)+1}\n{a_} --> {b_}\n{x}\n"); at = until
        locks = " ".join(chars[c]["lock"] for c in s["characters"] if not chars[c].get("offscreen"))
        image = f"{locks} {s['image']} {STYLE}. Avoid: {AVOID}"
        speak = " then ".join(f"{chars[c]['name_en']} says \"{x}\" in Khmer" + (" (off-screen)" if chars[c].get("offscreen") else "")
                              for c, x in s["dialogue"]) or "no dialogue, mouths closed"
        video = (f"{s['duration']}-second smooth 2D cartoon animation of the scene image. {locks} Starting pose: {s['start']} "
                 f"Movement: {s['motion']} Facial and eye animation: {s['faces']}. Dialogue sync: {speak}; only the speaker's "
                 f"mouth moves. Camera: {s['camera']}. Ending pose: {s['end']} Keep designs and colors unchanged, no 3D, no morphing, no text.")
        fields = [("Time Code", f"{tc(start)}-{tc(end)}"), ("Scene Number", f"{n:02d}"), ("Camera Move", s["camera"]),
                  ("Location", s["location"]), ("Characters", ", ".join(chars[c]["name_km"] for c in s["characters"])),
                  ("Scene Description", s["description"]), ("Character Actions", s["actions"]),
                  ("Facial Expressions", s["faces"]), ("Body Language", s["body"]), ("Comedy Elements", s["comedy"]),
                  ("Dialogue (Khmer)", " / ".join(lines) or "—"), ("Image Generation Prompt", image),
                  ("Video Animation Prompt", video), ("Sound Effects", s["sfx"]), ("Background Music", s["music"])]
        board += ["", "---"] + [f"\n{k}: {v}" for k, v in fields]
    md += board + ["", "## ៦–៧. សំឡេង និង Sound Effects"]
    for c in chars.values():
        md += [f"\n### {c['name_km']}"] + [f"- {k.title()}: {v}" for k, v in c["voice"].items()]
    md += ["", "| ឈុត | SFX | Music |", "|---|---|---|"]
    md += [f"| {n:02d} | {s['sfx']} | {s['music']} |" for n, s in enumerate(p["scenes"], 1)]
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    (out / "production-package.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    (out / "subtitles.srt").write_text("\n".join(srt), encoding="utf-8")
    print(f"OK: {len(p['scenes'])} scenes, {t}s -> {out}")

if __name__ == "__main__":
    main()
