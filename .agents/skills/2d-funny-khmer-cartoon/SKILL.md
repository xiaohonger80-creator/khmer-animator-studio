---
name: 2d-funny-khmer-cartoon
description: Produce 9:16 (vertical) 2D chibi cartoon Khmer comedy videos (default about 60 s) - original story, Khmer voice script with speaker labels, character sheets, timed scenes, image and animation prompts, sound design, captions, FFmpeg render and QC. Use whenever the user wants a Khmer funny cartoon, រឿងកំប្លែង, តុក្កតាខ្មែរ, a village/family/market/school/online-selling comedy, a 2D cartoon illustration for such a story, or a Cambodian version inspired by a reference video. Asks the user to confirm the story or pick a title first.
---

# Funny Khmer Cartoon 2D (9:16)

Talk to the user in Khmer. Prompts, code and filenames in English.
Details: `references/story-beats.md`, `references/visual-style.md`, `references/sound-design.md`.

## Step 0 - Ask first (never skip)
Do nothing else until the user answers.
- No story given: offer 10 title options (family, grandma and grandson, village, school, market, farm, food stall, online selling, new technology, neighbors) and let them pick or type their own.
- Story given: restate it in two lines. Do not offer other titles.

Then confirm in one message: channel name (optional), length (default 60 s), size (default 1080x1920, 30 fps), voice plan.
If the user already answered these or says to proceed, use the defaults and go on.
Never use another creator's name or channel.

## Step 1 - Story (follow `references/story-beats.md`)
Formula: **absurd hook -> goal -> misunderstanding -> escalation -> payoff -> twist punchline -> held reaction**.
The cast comes from the story. Do not add or swap characters without saying so. A supplied script is used as written.

## Step 2 - Voice script (TTS-safe Khmer)
- Natural spoken Khmer, short lines, one idea per line.
- Spell all numbers in Khmer words. No digits, symbols or Latin words in voice text.
- Label each line with its speaker, e.g. `[GRANDMA]`.
- Leave a short pause before the punchline.
- Deliver clean voiceover text and a timed scene list (line -> scene -> camera -> SFX).

## Step 3 - Scenes (follow `references/visual-style.md`)
1. Character sheets first; reuse each LOCK description verbatim.
2. Scenes of 3-8 s, whole seconds, no gaps. Layers: background, characters, foreground, effects.
3. Routes: (A) code-drawn vector animation (SVG with Python), (B) the user's image/video tool.
4. Animate characters (blink, mouth, arms, reactions), not only the camera.

Write `project.json` (copy the shape of `examples/grandma-grandson-comedy.json`), then:

    python3 scripts/make_package.py project.json -o output/

## Step 4 - Sound (follow `references/sound-design.md`)
Files by scene number: `assets/voice/scene_01.wav`, `assets/sfx/scene_01.wav`, optional `assets/music.mp3`.
The render step ducks music under speech and normalizes loudness.

## Step 5 - Render and QC
Visuals go in `assets/clips/scene_01.mp4` or `assets/images/scene_01.png`.

    python3 scripts/build_video.py project.json --assets assets/ -o final.mp4 --subs output/subtitles.srt
    python3 scripts/audio_qc.py final.mp4

- `--placeholder` makes a timing animatic when visuals are missing. Label it as a draft.
- Run ffprobe and make a contact sheet: `ffmpeg -i final.mp4 -vf "fps=1/3,scale=270:-1,tile=5x4" -frames:v 1 sheet.jpg` (one sheet covers 60 s).
- Check character consistency, extra limbs, cut-off lines, caption timing and Khmer letter shaping. Fix and re-render.
- Deliver: MP4, SRT, voiceover text, scene list, 3 title options + description + tags.

## Reference videos
Analyze only what you can open (extract frames; ask for a transcript if you cannot hear it). Reuse structure and timing, never characters, lines or compositions.

## Honest limits
This skill does not draw or speak by itself; it needs code you run, a connected generator, or the user's files. Never claim a render or check that did not run. Ask a native speaker to check jokes before publishing.
