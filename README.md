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
| `lib/local-ai.js`, `glossary.js`, `memory.js` | AI ក្នុងម៉ាស៊ីន ពាក្យខ្មែរ និងការចងចាំកុំឱ្យរឿងជាន់គ្នា |
| `lib/ai.js` | សរសេររឿងដោយ Claude API |
| `lib/tts.js` | សម្លេងនិយាយ |
| `lib/folder.js`, `pick-folder.ps1` | ទីតាំងដាក់វីដេអូ |
| `public/js/app.js` | ផ្ទាំងកម្មវិធី |
| `public/js/newstory.js` | បង្កើតរឿងថ្មីតាមប្រភេទ ដោយមិនជាន់រឿងចាស់ (២៤០០ រឿងក្នុងមួយប្រភេទ) |
| `public/js/plots.js`, `plots-shared.js` | គ្រោងរឿង ឈ្មោះ ភូមិ ចរិត និងឧបសគ្គ ដែល `newstory.js` ផ្សំ |
| `public/js/stories.js` | រឿងគំរូ និងរឿងបន្តចាស់ |
| `public/js/story.js` | បង្កើត បន្ត និងពិនិត្យរឿង |
| `public/js/paste.js` | អានរឿងដែល Paste |
| `public/js/reader.js` | អានន័យរឿងទាំងមូល (ប្រភេទ តួឯក កន្លែងសំខាន់ ពេលលំបាក ចុងបញ្ចប់) មុនកាត់ឈុត |
| `public/js/people.js` | រកតួអង្គក្នុងរឿងដែល Paste (តា យាយ បុរស ស្ត្រី ក្មេង…) |
| `public/js/cuts.js` | កាត់ឈុតតាមទីកន្លែង ពេលវេលា និងអាកាសធាតុក្នុងរឿង |
| `public/js/shots.js` | កាត់ឈុតនីមួយៗជារូបភាពខ្លីៗ (ឆ្ងាយ ពេញខ្លួន ជិតមុខ ជិតដៃ) តាមមាតិកា |
| `public/js/staging.js` | ដាក់តួអង្គ និងជ្រើសសកម្មភាពពីពាក្យ |
| `public/js/catalog.js` | បញ្ជីទីកន្លែង វត្ថុ និងសកម្មភាព |
| `public/js/stage.js` | គូរឈុតនៅពេល `t` |
| `public/js/rig.js` | គូរតួអង្គ និងចលនា |
| `public/js/places.js`, `objects.js`, `vehicles.js` | គូរទីកន្លែង វត្ថុ និងយានជំនិះ |
| `public/js/animals.js`, `things.js` | គូរសត្វ សម្ភារៈប្រើប្រាស់ និងអាវុធ |
| `public/js/names.js` | ឈ្មោះខ្មែរ/អង់គ្លេស និងទំហំរបស់សត្វ សម្ភារៈ និងអាវុធ |
| `public/js/audio.js` | ភ្លេង និងសម្លេងបរិយាកាស |
| `public/js/export.js` | បង្កើត MP4 |
| `public/js/thumb.js` | បង្កើត Thumbnail សម្រាប់រឿង វគ្គ និងភាគ |
| `public/js/prompt.js` | Prompt សម្រាប់ AI ផ្សេង |

**បន្ថែមរឿង៖** ថែមគ្រោងមួយក្នុង `plots.js` តាមទម្រង់ដែលមានស្រាប់ នោះប្រភេទនោះបានថែម ៦០០ រឿង។

**បន្ថែមវត្ថុថ្មី៖** គូរក្នុង `animals.js` ឬ `things.js` → បន្ថែមមួយបន្ទាត់ក្នុង `names.js` (ឈ្មោះ ពាក្យខ្មែរ ពាក្យអង់គ្លេស ទំហំ)។ កម្មវិធីស្គាល់វាក្នុងសាច់រឿងភ្លាម។

Folder `cache/` និង `exports/` និងឯកសារ `settings.json` និង `story-memory.json` កើតដោយខ្លួនឯងពេលប្រើ។