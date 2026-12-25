# Visual style

## Look
- Flat 2D chibi vector, head about 1/3 of height, thick clean black outlines, soft cel shading.
- Oversized eyes. Shock: huge eyes, tiny pupils. Smug: half lids. Tired: sweat drops, spiral eyes.
- Day: warm yellow-green village. Market: bright umbrellas. Evening: orange. Night: navy with one warm lamp.
- Faces upper-middle; bottom 20% clear for captions. At most 3 characters.

## Cast (from the story)
For each: ID, Khmer and English name, age, gender, face, body proportions, hair and color, skin, eyes, clothes with exact colors, accessories, personality, voice, speaking style, expressions, movements, and a one-sentence English LOCK.
Sheet: front, side, back, 3/4, expressions, poses. Attach approved sheets as image references; regenerate frames that drift.

## Scene fields (in order)
Time Code, Scene Number, Camera Move, Location, Characters, Scene Description, Character Actions, Facial Expressions, Body Language, Comedy Elements, Dialogue (Khmer), Image Generation Prompt, Video Animation Prompt, Sound Effects, Background Music.

## Camera
Quick zoom for hooks and shocks, static for dialogue, slow push-in before a punchline, pan for travel, shake for chaos.

`scripts/make_package.py` adds LOCKs, style and avoid text to every prompt. If another outline color or style is requested, edit STYLE there.
