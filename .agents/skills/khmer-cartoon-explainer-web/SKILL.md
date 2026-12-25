---
name: khmer-cartoon-explainer-web
description: Build interactive browser-based 2D cartoon explainer web tools and animation studios that replicate the vertical 9:16 thick-outline bean-body cartoon style with Khmer typography, expressive rigged characters, floating UI cards, smartphone chat mockups, infographic grids, and balance-scale metaphors. Use whenever the user asks to create a web tool, HTML5 Canvas or SVG studio, or browser animation app in this Khmer 2D cartoon explainer style.
---
# Khmer Cartoon Explainer Web

Build interactive web-based 2D cartoon drawing and animation tools designed for vertical 9:16 Khmer explainer videos (Reels, TikTok, Shorts). Every generated web app uses clean HTML5 Canvas 2D (with optional SVG overlays), Kantumruy Pro typography, thick dark cartoon outlines, expressive character rigs, and smooth procedural motion.

## When to Use

- The user wants a web tool or browser studio to draw and animate 2D Khmer cartoon explainer stories.
- The user asks for scenes featuring bean-body stick-limb characters, floating price/alert cards, smartphone chat UIs, blueprint explainer grids, or balance scales.
- The user wants live preview playback, scene timelines, expression switching, or browser video export (WebM/MP4 via MediaRecorder).

## Visual Style Spec

Match this exact aesthetic across all generated web tools:

1. **Format & Linework**
   - Default canvas: vertical 9:16 (`1080x1920` logical resolution scaled cleanly to fit the browser viewport).
   - Consistent thick dark outlines (`#1b1b1e`, `6px-10px` relative to 1080p width) with rounded line caps and joins (`lineCap = 'round'`, `lineJoin = 'round'`).
   - Subtle drop shadows under floating UI cards, props, and character feet for 2.5D depth.

2. **Character Rig**
   - **Head:** Round peach-toned face with layered bangs/hair caps and optional accessories (round glasses, sunglasses).
   - **Torso:** Pill/bean shape with outfit details (e.g., teal hoodie with white drawstrings and front pocket, orange vest over white collar).
   - **Limbs:** Smooth Bezier/quadratic stick arms and legs with simple circular hands and flat feet.
   - **Expression Library:** Include swappable face states: `happy`, `smug`, `neutral`, `skeptical`, `shocked`, `worried`, `cool` (sunglasses), and `talking` (lip-sync toggle).
   - **FX Attachments:** Sweat drops, exclamation marks (`!!!`, `!?`), red blush/panic tint, and floating sparkles.

3. **Environments & Backgrounds**
   - **Room Scene:** Window with blue sky and curtains, warm wooden plank floor, teal/green rug, wooden table, framed wall art, desk lamp, and potted plant. Support lighting presets (daylight vs. warm sunset/evening).
   - **Explainer Grid:** Deep blue blueprint grid background (`#0d3b66` / `#132a4c`) with soft vignette and perspective floor grid lines.

4. **Props & Khmer UI Cards**
   - **Floating Cards:** Rounded rectangles with thick dark outlines and Kantumruy Pro bold text (e.g., green `$50` card with sparkles, red `$500 បន្ទាន់!` card, yellow `$20! សុំខ្ចីដែរ!` card).
   - **Smartphone Mockup:** Angled or upright phone frame displaying Khmer chat bubbles, typing dots, animated red `X` stamp, or green `-$50 SENT ✓` confirmation screen.
   - **Explainer Widgets:** Wooden-framed whiteboard with curved arrows and glowing lightbulb icon; tilting yellow balance scale comparing two weighted value cards; Wi-Fi router with blinking red LEDs and slashed Wi-Fi icon.

## Web Tool Architecture

When building the web tool, structure it as a single self-contained HTML file (or modular React/Vite app if requested):

1. **Responsive Layout:** Split studio workspace with a dark UI shell, centered 9:16 live canvas preview, left panel for Scene/Character/Prop controls, right panel for Khmer text and expression toggles, and bottom playback timeline.
2. **Animation Engine:** Use `requestAnimationFrame` with delta time (`dt`) and easing helpers (`easeOutBack`, `easeInOutCubic`, spring bounce). Support:
   - Idle breathing and subtle head bobbing.
   - Automatic blinking every 3-5 seconds.
   - Card pop-in with squash-and-stretch.
   - Smooth camera zoom, pan, and micro-shake on dramatic beats (`!!!`).
   - Balance scale physics tilt based on card weights.
3. **Typography:** Load Google Font `Kantumruy Pro` (weights 400, 600, 700) and wait for `document.fonts.ready` before drawing text onto Canvas.
4. **Export:** Include a one-click Record/Export button using `canvas.captureStream(30)` and `MediaRecorder` to download the animated clip directly from the browser.

## Gotchas

- Never draw Khmer text on Canvas before `Kantumruy Pro` finishes loading, or glyphs will fall back to default system fonts.
- Keep outline widths proportional to canvas scale so lines stay crisp on both mobile previews and 1080x1920 exports.
- Use simple Bezier arms instead of rigid straight lines so gestures look lively and natural.
