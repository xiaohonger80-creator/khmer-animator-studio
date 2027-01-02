# Khmer Animator AI Studio

កម្មវិធី Web បង្កើតវីដេអូ 2D ជាភាសាខ្មែរ៖ សាច់រឿង សម្លេង ភ្លេង អក្សររត់ និង Export MP4។

## បើកប្រើ

ត្រូវមាន [Node.js](https://nodejs.org) 22 ឡើងទៅ និង Chrome ឬ Edge។

1. Extract ឯកសារ ZIP រួចបើក Folder `khmer-animator-studio` ក្នុង IDE។
2. ក្នុង Terminal របស់ IDE វាយ៖

   ```
   npm start
   ```

3. បើក <http://localhost:4173>

- VS Code, Cursor, Windsurf៖ ចុច **F5** ក៏បាន។
- Windows ដោយមិនប្រើ IDE៖ ចុចពីរដងលើ `start.bat`។
- `node_modules` មានក្នុងកញ្ចប់រួចហើយ។ បើបាត់ វាយ `npm install --ignore-scripts`។
- Port 4173 ជាប់រវល់? កំណត់ `PORT` មុនបើក៖ `$env:PORT=5000; npm start` (PowerShell) ឬ `PORT=5000 npm start` (Mac/Linux)។

## មុខងារដែលត្រូវការអ្វីបន្ថែម

| មុខងារ | ត្រូវការ |
|---|---|
| រឿងក្នុងបណ្ណាល័យ, Paste រឿង, Export | មិនត្រូវការ |
| សម្លេងនិយាយ | អ៊ីនធឺណិត (Microsoft Edge TTS មិនមែន API ផ្លូវការ) |
| AI ក្នុងម៉ាស៊ីន | [Ollama](https://ollama.com) និងម៉ូដែលមួយ។ កម្មវិធីយកម៉ូដែលធំជាងគេដែលម៉ាស៊ីនរត់បាន |
| សរសេរដោយ Claude API (ស្រេចចិត្ត គិតប្រាក់) | `ant auth login` ឬ `ANTHROPIC_API_KEY` |
| ជ្រើស Folder ដាក់វីដេអូ | Windows។ ប្រព័ន្ធផ្សេងដាក់ក្នុង `exports/` |

## រចនាសម្ព័ន្ធកូដ

មិនមាន build step ទេ។ កែក្នុង `public/` រួច Refresh browser។ កែ `server.js` ឬ `lib/` រួចបិទបើក server ឡើងវិញ។

| ឯកសារ | តួនាទី |
|---|---|
| `server.js` | Web server និង API (127.0.0.1 ប៉ុណ្ណោះ) |
| `lib/local-ai.js`, `glossary.js`, `memory.js` | AI ក្នុងម៉ាស៊ីន (Ollama) ពាក្យខ្មែរ និងការចងចាំកុំឱ្យរឿងជាន់គ្នា |
| `lib/free-ai-story.js`, `lib/story-batches.js` | សរសេររឿង Free AI (Gemini/Groq) និងចែកជា batch ម្តង ១០ ឈុត ព្រមទាំងអាច resume បាន |
| `lib/ai.js` | សរសេររឿងដោយ Claude API (គាំទ្រ batch) |
| `lib/edge-tts-service.js`, `lib/edge-tts-daemon.py`, `lib/builtin-tts.js`, `lib/tech-lang-tts.js` | សម្លេងនិយាយ (Microsoft Edge TTS, daemon, built-in fallback និងពាក្យបច្ចេកទេសខ្មែរ-អង់គ្លេស) |
| `lib/voxcpm-tts.js`, `lib/voxcpm-audio.js`, `lib/voxcpm-hf-free.js`, `lib/voxcpm-tunes.js` | សម្លេង VoxCPM Khmer និងការកាត់ត/ផ្សំអូឌីយ៉ូ (FFmpeg) |
| `lib/khmer-normalizer.js`, `lib/khmer-normalizer-core.js`, `lib/khmer-tts-normalizer.js` | កែតម្រូវអក្សរខ្មែរ លេខ និងសញ្ញា មុនបញ្ចូល TTS |
| `lib/cartoon-shorts-kit.js`, `lib/story-studio-bridge.js` | ស្ពានភ្ជាប់ Cartoon Shorts Kit (2D-in-3D) និង Story Studio (3D sets/stickers/SFX) |
| `lib/ai-draw.js`, `lib/smart-draw-brain.js`, `lib/explainer-skills.js`, `lib/funny-skill.js`, `lib/custom-genres.js`, `lib/series-lock-store.js` | ប្រព័ន្ធគូររូប AI, Skills, ប្រភេទរឿងផ្ទាល់ខ្លួន និងចាក់សោតួអង្គ Series |
| `lib/auth.js`, `lib/desktop-auth.js`, `lib/licensing.js`, `lib/secret-box.js`, `lib/request-ctx.js`, `lib/updater.js` | គណនី អាជ្ញាប័ណ្ណ សុវត្ថិភាព និង auto-update |
| `lib/export-stream.js`, `lib/job-queue.js`, `lib/object-store.js`, `lib/perf-scale.js`, `lib/redis-cache.js`, `lib/shared-db.js`, `lib/desktop-tools-api.js`, `lib/studio-pro-api.js` | ការងារ Export/Queue, cache, storage និង API សម្រាប់ Web/Desktop |
| `lib/folder.js`, `pick-folder.ps1` | ទីតាំងដាក់វីដេអូ |
| `public/js/app.js` | ផ្ទាំងកម្មវិធីមេ |
| `public/js/simple-mode.js`, `public/simple-mode.css` | របៀបសាមញ្ញ ៤ ជំហាន (ជម្រើសបើក/បិទ មិនលុបមុខងារ Pro) |
| `public/js/studio-menus.js`, `public/studio-pro.css` | ម៉ឺនុយរួម ៥ ក្រុម, `Ctrl+K` Command Palette និងរចនាប័ទ្ម Studio |
| `public/js/newstory.js` | បង្កើតរឿងថ្មីតាមប្រភេទ ដោយមិនជាន់រឿងចាស់ (រក្សាទីកន្លែង និងសំលៀកបំពាក់ខ្មែរតាមលំនាំដើម) |
| `public/js/plots.js`, `plots-shared.js`, `plots-extra.js`, `plots-epic.js`, `plots-world.js` | គ្រោងរឿងគ្រប់ ២៥ ប្រភេទ (រួមទាំងពិធីបុណ្យ និងប្រភេទពិសេស), ឈ្មោះ ភូមិ ចរិត និងឧបសគ្គ |
| `public/js/stories.js`, `genres-extra.js`, `story-minutes.js` | រឿងគំរូ ប្រភេទបន្ថែម និងការពន្យារប្រវែងរឿង |
| `public/js/story.js` | បង្កើត បន្ត import (ដល់ ៦០០ ឈុត) និងពិនិត្យរឿង |
| `public/js/paste.js` | អានរឿងដែល Paste (គាំទ្រ cast block និងទង់ភេទមិនច្បាស់) |
| `public/js/reader.js` | អានន័យរឿងទាំងមូល (ប្រភេទ តួឯក កន្លែងសំខាន់ ពេលលំបាក ចុងបញ្ចប់) មុនកាត់ឈុត |
| `public/js/people.js` | រកតួអង្គ និងសត្វ/ទេវតា/ខ្មោចក្នុងរឿងដែល Paste |
| `public/js/cuts.js` | កាត់ឈុតតាមទីកន្លែង ពេលវេលា និងអាកាសធាតុក្នុងរឿង |
| `public/js/shots.js` | កាត់ឈុតនីមួយៗជារូបភាពខ្លីៗ (ឆ្ងាយ ពេញខ្លួន ជិតមុខ ជិតដៃ) តាមមាតិកា |
| `public/js/staging.js` | ដាក់តួអង្គ និងជ្រើសសកម្មភាពពីពាក្យ |
| `public/js/catalog.js` | បញ្ជីទីកន្លែង វត្ថុ និងសកម្មភាព |
| `public/js/stage.js` | គូរឈុតនៅពេល `t` |
| `public/js/rig.js` | គូរតួអង្គ និងចលនា |
| `public/js/places.js`, `objects.js`, `vehicles.js` | គូរទីកន្លែង វត្ថុ និងយានជំនិះ |
| `public/js/animals.js`, `things.js` | គូរសត្វ សម្ភារៈប្រើប្រាស់ និងអាវុធ |
| `public/js/names.js` | ឈ្មោះខ្មែរ/អង់គ្លេស និងទំហំរបស់សត្វ សម្ភារៈ និងអាវុធ |
| `public/js/audio.js` | ភ្លេង សម្លេងបរិយាកាស ការទាញ TTS (មាន retry cap) និង silent preview |
| `public/js/cinema-config.js`, `cinema-audio.js`, `music-ambience-library.js`, `khmer-ancient-audio.js` | ការកំណត់ Cinema FX, បណ្ណាល័យសម្លេង ១,០០០+ និងឧបករណ៍ភ្លេងបុរាណខ្មែរ |
| `public/js/export.js` | បង្កើត MP4 |
| `public/js/thumb.js` | បង្កើត Thumbnail សម្រាប់រឿង វគ្គ និងភាគ |
| `public/js/prompt.js` | Prompt សម្រាប់ AI ផ្សេង |

**បន្ថែមរឿង៖** ថែមគ្រោងមួយក្នុង `plots.js` តាមទម្រង់ដែលមានស្រាប់ នោះប្រភេទនោះបានថែម ៦០០ រឿង។

**បន្ថែមវត្ថុថ្មី៖** គូរក្នុង `animals.js` ឬ `things.js` → បន្ថែមមួយបន្ទាត់ក្នុង `names.js` (ឈ្មោះ ពាក្យខ្មែរ ពាក្យអង់គ្លេស ទំហំ)។ កម្មវិធីស្គាល់វាក្នុងសាច់រឿងភ្លាម។

Folder `cache/` និង `exports/` និងឯកសារ `settings.json` និង `story-memory.json` កើតដោយខ្លួនឯងពេលប្រើ។