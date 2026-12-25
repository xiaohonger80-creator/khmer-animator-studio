# មគ្គុទ្ទេសក៍ពេញលេញ ២០ ឈុត៖ គ្រប់ Button & មុខងារនៃ Khmer Animator AI Studio

> រៀបចំជា **២០ ឈុត** ច្បាស់ៗ អាចអានរៀនប្រើផ្ទាល់ ឬយកទៅបង្កើតជាវីដេអូ Tutorial 9:16 / 16:9 បានភ្លាមៗ!

---

## ឈុតទី ១៖ បើកកម្មវិធីលើ Windows (`start-app-window.bat` / `start-desktop.bat`)
- **`start-app-window.bat`** — បើក `server.js` និងផ្ទាំងកម្មវិធីតាម Edge/Chrome (`--app` mode គ្មាន address bar) **មិនជាប់ Smart App Control**។
- **`start-cluster.bat`** — បើក Multi-Core Cluster server (`cluster-server.js`) ពេលប្រើច្រើន tab / លឿនបំផុត។
- **`start-desktop.bat` / `start-desktop.vbs`** — បើក Electron Desktop App (មាន System Tray & Auto-Update)។
- **`create-shortcut.bat`** — បង្កើត Shortcut **`Khmer Animator AI Studio`** លើ Desktop។
- **`setup.bat`** — ពិនិត្យ & install Node.js, Python, `edge-tts`, FFmpeg សម្រាប់ PC ថ្មី។

## ឈុតទី ២៖ បញ្ចូលសាច់រឿង (Script Input & Drag-Drop)
- **ប្រអប់ Script / Textarea** — វាយ ឬ paste រឿងខ្មែរផ្ទាល់។
- **Drag & Drop** — អូស file **`.txt`**, **`.md`**, ឬ **`.kas.json`** ទម្លាក់ចូលអេក្រង់ផ្ទាល់ ដើម្បីផ្ទុករឿងភ្លាមៗ។

## ឈុតទី ៣៖ ប្រព័ន្ធសម្លេង Whole-Sentence & Tune ស្វ័យប្រវត្តិ
- ប្រើ **Google Gemini TTS + Edge TTS (`km-KH-PisethNeural` / `km-KH-SreymomNeural`)**។
- អានជា**ប្រយោគទាំងមូល** (មិន break ពាក្យ/កាត់កណ្តាលប្រយោគ)។
- បញ្ចេញ **Tune តាមសញ្ញា & អត្ថន័យរឿង**៖
  - `!` → ភ័យ (ពេលមានពាក្យភ័យ/ខ្មោច), ខឹង (ពេលមានពាក្យខឹង/ឈប់), រំភើប/ភ្ញាក់ផ្អើល (ទូទៅ)
  - `!!` / `!!!` → ស្រែក/ភ្ញាក់ខ្លាំង
  - `?` → សម្លេងចម្ងល់/សួរ
  - `?!` / `!?` → ភ្ញាក់ផ្អើល + ចម្ងល់
  - `...` / `…` → ស្រពោន/ហត់/ស្ទាក់ស្ទើរ

## ឈុតទី ៤៖ ប៊ូតុងអណ្តែតខាងស្តាំក្រោម (Quick Action Dock)
- **`⚡ Pro Tools`** — បើកផ្ទាំងកែសម្លេង, Dictionary, Cache, Backup, Audio QC, Health & Update។
- **`✨ UX Suite`** — បើកផ្ទាំង Theme, Presets, Timeline, Waveform, Teleprompter, Spell & Hooks, Series Dashboard, Before/After, Export Est.។
- **`⌘ Ctrl+K`** — បើក **Command Palette** ស្វែងរកមុខងារទាំងអស់ដោយវាយអក្សរ។

## ឈុតទី ៥៖ `⚡ Pro Tools` → Tab **`🎙️ ស្តាប់/កែ Tune`**
- **Dropdown `ជ្រើសប្រយោគ`** — ជ្រើសប្រយោគណាមួយក្នុងរឿង។
- **Dropdown `អារម្មណ៍ / Tune`** — បង្ខំអារម្មណ៍ (`scared`, `surprised`, `angry`, `cry`, `curious`, `whisper`, `laugh`...) ឬទុក `(Auto)`។
- **Slider `ល្បឿន Rate (-20%..+20%)`** & **`កម្ពស់ Pitch (-18Hz..+18Hz)`** — កែចង្វាក់ និងកម្ពស់សម្លេងតាមចិត្ត។
- **`▶ ស្តាប់សាក (Preview)`** — ស្តាប់ភ្លាមៗដោយមិនបាច់ Generate រឿងទាំងមូល។
- **`💾 រក្សាទុក Tune`** — រក្សាទុក (ភ្ជាប់ចូលវីដេអូ Export ដោយស្វ័យប្រវត្តិ)។
- **`↺ Reset Auto`** — ត្រឡប់ទៅ Auto វិញ។

## ឈុតទី ៦៖ `⚡ Pro Tools` → Tab **`📖 កែការអានពាក្យ`**
- **ប្រអប់ `ពាក្យដើម` + `ឱ្យអានថា`** — ឧទាហរណ៍ `ChatGPT` → `ឆាតជីភីធី`។
- **`+ បន្ថែម`** — រក្សាទុកចូល Custom Pronunciation Dictionary របស់ម៉ាស៊ីន។
- **`🔍 Preview`** — មើលលទ្ធផលពាក្យក្រោយ Normalize មុន Generate។
- **`លុប`** — លុបពាក្យណាដែលមិនត្រូវការ។

## ឈុតទី ៧៖ `⚡ Pro Tools` → Tab **`🧹 Voice Cache`**
- បង្ហាញទំហំ **RAM Cache**, **`cache/tts-gemini`**, **`cache/tts (legacy)`**, និងចំនួន files សរុប។
- **`🧹 សម្អាត TTS Cache`** — សម្អាត cache សម្លេងបច្ចុប្បន្ន។
- **`🗑 សម្អាតទាំង Legacy`** — សម្អាតទាំង cache ចាស់ៗដើម្បីទំនេរ Disk។
- **`↺ ពិនិត្យឡើងវិញ`** — refresh ទំហំថ្មី។

## ឈុតទី ៨៖ `⚡ Pro Tools` → Tab **`💾 Project Backup`**
- **`⬇ Export .kas.json`** — ទាញយក Project ទាំងមូល (សាច់រឿង + settings + emotion & beat tune overrides) ជា file តែមួយ។
- **`⬆ Import .kas.json`** — នាំចូល Project ចាស់មកប្រើវិញ។
- លើសពីនេះ **Auto-Backup** រក្សាទុកស្វ័យប្រវត្តិរៀងរាល់ **៥ នាទី** (8 snapshots ចុងក្រោយ)។

## ឈុតទី ៩៖ `⚡ Pro Tools` → Tab **`✅ Audio QC`**
- បង្ហាញ **ប្រវែងសរុប**, **Beats / Unvoiced**, **Estimated LUFS** (ធៀបនឹង `-14 LUFS`), **Peak dB**, **RMS**, **Clipping**, និង **Retention QC Score (S/A/B/C/D)**។
- **`🔊 Auto-Normalize -14 LUFS`** — សម្រួលកម្រិតសម្លេងវីដេអូឱ្យត្រូវស្តង់ដារ YouTube / TikTok / Reels ដោយចុចតែម្តង!

## ឈុតទី ១០៖ `⚡ Pro Tools` → Tab **`🩺 Health & Update`**
- ពិនិត្យស្ថានភាព **Node.js**, **FFmpeg**, **Python**, **`edge-tts`**, និង **TTS Engine** (✅ / ❌)។
- បង្ហាញ **Version Badge** (ក្នុង Electron) ឬ **Browser / App-Window Mode**។
- **`🔄 ពិនិត្យកំណែថ្មី (GitHub)`** — ឆែក GitHub Releases របស់ `xiaohonger80-creator/khmer-animator-studio`។
- **`↺ ពិនិត្យឡើងវិញ`** — run health check ម្តងទៀត។

## ឈុតទី ១១៖ `✨ UX Suite` → Tab **`🎨 Theme & Presets`**
- **`🌙 Dark Studio` / `☀️ Light Clean` / `🎬 Warm Cinema`** (`Alt+T`) — ប្តូរផ្ទៃកម្មវិធី។
- **`📱 Safe-Zone (Alt+Z)`** — បើក/បិទបន្ទាត់តំបន់បាំងរបស់ TikTok/Reels/Shorts លើផ្ទាំង 9:16។
- **`📺 Mini Player (PiP)`** — បើកបង្អួច Preview តូចអាចអូសដាក់ជ្រុងអេក្រង់បាន។
- **`🎯 Tour`** — មើលមគ្គុទ្ទេសក៍ 4 ជំហានឡើងវិញ។
- **កាត Preset 4 មុខ** — *😂 រឿងកំប្លែង*, *👻 រឿងខ្មោច*, *🧸 និទានកុមារ*, *🎓 អប់រំ/ពន្យល់* (ចុចតែម្តង កំណត់ Pace, Mood, Narrator)។
- **Checkbox `#17 Smart Auto-Zoom`** — Zoom ចូលមុខតួអង្គស្វ័យប្រវត្តិពេលមាន `!`, `?!` ឬអារម្មណ៍ខ្លាំង។

## ឈុតទី ១២៖ `✨ UX Suite` → Tab **`〰 Timeline & Wave`**
- **Interactive Visual Timeline Strip** — បង្ហាញឈុតនីមួយៗមានពណ៌តាម Mood; **ចុចលើឈុតណាមួយដើម្បី Seek លោតទៅពេលនោះ**។
- **Real-Time Audio Waveform Visualizer** — មើលរលកសម្លេងពិតនៃរឿង។

## ឈុតទី ១៣៖ `✨ UX Suite` → Tab **`📜 Teleprompter`**
- **`▶ Auto-Scroll`** — អូសអត្ថបទឡើងស្វ័យប្រវត្តិអក្សរខ្មែរធំច្បាស់។
- **`⏸ Stop`** — ផ្អាកអូស។
- **Slider `ទំហំអក្សរ (16–36px)`** & **`ល្បឿន (1–5)`** — សម្រួលតាមភ្នែក។

## ឈុតទី ១៤៖ `✨ UX Suite` → Tab **`🔎 Spell & Hooks`**
- **Khmer Spell & Readability Helper** — ចាប់ប្រយោគវែង (>90 តួ), សញ្ញាជាន់ (`។។`), ពាក្យអង់គ្លេស, និងខ្វះសញ្ញាបញ្ចប់។
- **Viral Hook Generator (A/B Intro)** — បង្កើត Hook ៣ វិនាទីដំបូង ៥ ជម្រើសតាម Mood រឿង; ចុច **`Copy`** យកទៅប្រើភ្លាមៗ។

## ឈុតទី ១៥៖ `✨ UX Suite` → Tab **`📚 Series & Cast`**
- **`+ រក្សាទុករឿងនេះក្នុង Series`** — រក្សាទុករឿងជា Card ក្នុង **Multi-Episode Series Dashboard** (អាចចុច **`បើក`** ឬ **`លុប`**)។
- **`+ រក្សាទុក Cast ជា Favorite`** — រក្សាទុកក្រុមតួអង្គដែលចូលចិត្តទុកប្រើភាគក្រោយ។

## ឈុតទី ១៦៖ `✨ UX Suite` → Tab **`⚖ Before/After`**
- **Split-Screen Slider** — អូសបន្ទាត់កណ្តាលដើម្បីប្រៀបធៀប **Raw Preview (ឆ្វេង)** ទល់នឹង **Full Studio Style & FX (ស្តាំ)**។

## ឈុតទី ១៧៖ `✨ UX Suite` → Tab **`📦 Export & Est.`**
- បង្ហាញ **ប្រវែងវីដេអូ**, **ពេល Render ប៉ាន់ស្មាន**, **ទំហំ MP4 ប៉ាន់ស្មាន (1080p)**, និង **Browser Storage Free**។
- **Export History** — ទាញបញ្ជីវីដេអូដែលបាន Export រួចពី `/api/exports`។

## ឈុតទី ១៨៖ Command Palette (`Ctrl+K`) & Keyboard Shortcuts (`?`)
- **`Ctrl + K`** — ស្វែងរក និងបើក tool ណាមួយដោយមិនបាច់ចុចម៉ឺនុយ។
- **`?`** — បើកបញ្ជី Shortcuts។
- **`Alt + T`** — ប្តូរ Theme (`Dark → Light → Cinema`)។
- **`Alt + Z`** — បើក/បិទ Safe-Zone Overlay។
- **`Esc`** — បិទផ្ទាំង Modal ទាំងអស់។

## ឈុតទី ១៩៖ Electron System Tray & Auto-Update
- ពេលបើកតាម Desktop App មាន icon ក្នុង **System Tray**៖
  - **`បើកផ្ទាំងកម្មវិធី (Open)`**
  - **`ពិនិត្យកំណែថ្មី (Check for Updates)`** — ឆែក GitHub Releases ស្វ័យប្រវត្តិ
  - **`បើកក្នុង Browser`**
  - **`Restart Server`**
  - **`ចាកចេញ (Quit)`** — បិទ server ស្អាតគ្មាន process សល់។

## ឈុតទី ២០៖ Push ឡើង GitHub & ចេញ Release (`push_to_git.bat`)
- **`push_to_git.bat`** — Auto-detect `git.exe`, កំណត់ `user.name`/`user.email`, សួរ **bump version (`p`/`m`/`M`)**, Commit, Tag **`vX.Y.Z`**, និង Push ទៅ `https://github.com/xiaohonger80-creator/khmer-animator-studio.git`។
- រាល់ពេល push tag `v*` — GitHub Actions (`.github/workflows/release.yml`) Build `Khmer-Animator-Studio-Setup.exe` និង Publish Release ភ្ជាប់ Auto-Update ដោយស្វ័យប្រវត្តិ!
- ចំណាំ Code Signing: មើល **`docs/CODE_SIGNING.md`** ដើម្បីដាក់ `CSC_LINK` & `CSC_KEY_PASSWORD` បំបាត់ Smart App Control warning។
