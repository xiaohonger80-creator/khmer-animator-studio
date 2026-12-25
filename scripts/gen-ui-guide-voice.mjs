import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { speakBuiltinUnlimitedTts, shutdownEdgeDaemon } from '../lib/builtin-tts.js';

const OUT_DIR = path.resolve('exports/ui-guide-voice');
await mkdir(OUT_DIR, { recursive: true });

// Concise, natural, viewer-friendly Khmer narration for our 16:9 YouTube Full UI Guide (20 scenes)
const SCENES = [
  ['01_launch', 'សូមស្វាគមន៍មកកាន់ Khmer Animator AI Studio! ដើម្បីចាប់ផ្តើម គ្រាន់តែចុច double-click លើ start-app-window.bat ឬ Desktop Shortcut នោះកម្មវិធីនឹងបើកឡើងភ្លាមៗដោយគ្មានបញ្ហា Smart App Control ឡើយ!'],
  ['02_script', 'បន្ទាប់មក អ្នកអាចសរសេរ ឬបិទភ្ជាប់សាច់រឿងខ្មែរផ្ទាល់ ឬ Drag and Drop file txt, md, ឬ kas.json ទម្លាក់ចូលអេក្រង់តែម្តង!'],
  ['03_voice_tune', 'ប្រព័ន្ធសម្លេងប្រើ Google Gemini TTS និង Edge TTS Piseth និង Sreymom ដែលអានជាប្រយោគទាំងមូល មិនកាត់ពាក្យកណ្តាលប្រយោគទេ! ហើយវាបញ្ចេញអារម្មណ៍ស្វ័យប្រវត្តិតាមសញ្ញាឧទាន សញ្ញាសួរ និងអត្ថន័យរឿង!'],
  ['04_dock', 'នៅជ្រុងខាងស្តាំក្រោម មានប៊ូតុងសំខាន់ៗបី គឺ Pro Tools, UX Suite, និង Command Palette Ctrl+K សម្រាប់ស្វែងរកមុខងាររហ័ស!'],
  ['05_audition', 'នៅក្នុង Pro Tools ផ្នែក ស្តាប់និងកែ Tune អ្នកអាចជ្រើសប្រយោគណាមួយ កែអារម្មណ៍ ល្បឿន Rate និងកម្ពស់ Pitch ហើយចុច ស្តាប់សាក បានភ្លាមៗ!'],
  ['06_dict', 'ផ្នែក កែការអានពាក្យ អនុញ្ញាតឱ្យអ្នកបង្រៀនកម្មវិធីអានពាក្យបច្ចេកទេស ឬពាក្យអង់គ្លេសឱ្យបានត្រឹមត្រូវ ដូចជា ChatGPT អានថា ឆាតជីភីធី ហើយអាចចុច Preview មើលមុនបាន!'],
  ['07_cache', 'ផ្នែក Voice Cache បង្ហាញទំហំ RAM និង Disk ដែលបានរក្សាទុក ហើយអ្នកអាចចុច សម្អាត Cache តែម្តងដើម្បីទំនេរទំហំម៉ាស៊ីន!'],
  ['08_backup', 'ផ្នែក Project Backup ឱ្យអ្នក Export និង Import Project ទាំងមូលជា file kas.json តែមួយ ព្រមទាំងមាន Auto-Backup រក្សាទុកស្វ័យប្រវត្តិរៀងរាល់ ប្រាំនាទី!'],
  ['09_qc', 'ផ្នែក Audio QC ពិនិត្យកម្រិតសម្លេង LUFS, Peak, Clipping, និង Retention Score ហើយអ្នកអាចចុច Auto-Normalize minus 14 LUFS ដើម្បីឱ្យសម្លេងត្រូវស្តង់ដារ YouTube និង TikTok!'],
  ['10_health', 'ផ្នែក Health and Update ពិនិត្យ Node.js, FFmpeg, Python, edge-tts, និងមានប៊ូតុង ពិនិត្យកំណែថ្មី ពី GitHub Releases ដោយផ្ទាល់!'],
  ['11_theme_preset', 'ឥឡូវចូលមកកាន់ UX Suite! នៅផ្នែក Theme and Presets អ្នកអាចប្តូរ Dark, Light, ឬ Warm Cinema បើក TikTok Safe-Zone បើក Mini Player និងជ្រើស Mood Preset ដោយចុចតែម្តង!'],
  ['12_timeline', 'ផ្នែក Timeline and Wave បង្ហាញឈុតនីមួយៗមានពណ៌តាមអារម្មណ៍ ដែលអាចចុចលោតទៅពេលវេលាណាមួយបានភ្លាមៗ រួមជាមួយរលកសម្លេង Waveform!'],
  ['13_teleprompter', 'ផ្នែក Teleprompter ជួយអ្នកអានសាច់រឿងអក្សរខ្មែរធំៗ Auto-Scroll ដើម្បីពិនិត្យពាក្យពេចន៍មុនពេល Generate សម្លេង!'],
  ['14_spell_hooks', 'ផ្នែក Spell and Hooks ចាប់ប្រយោគវែងពេក ឬសញ្ញាជាន់គ្នា ហើយបង្កើត Viral Hook បីវិនាទីដំបូង ប្រាំជម្រើស សម្រាប់ Copy ទៅប្រើភ្លាមៗ!'],
  ['15_series', 'ផ្នែក Series and Cast ជួយរក្សាទុករឿងជាស៊េរីភាគ មួយ ពីរ បី និងរក្សាទុកក្រុមតួអង្គដែលចូលចិត្តទុកប្រើឡើងវិញ!'],
  ['16_compare', 'ផ្នែក Before and After មានបន្ទាត់អូសប្រៀបធៀបផ្ទាំង Raw Preview ទល់នឹង Full Studio Style and FX!'],
  ['17_export_est', 'ផ្នែក Export and Estimate គណនាពេល Render ប៉ាន់ស្មាន ទំហំ MP4 ទំហំ Storage ទំនេរ និងបង្ហាញប្រវត្តិ Export!'],
  ['18_shortcuts', 'អ្នកអាចចុច Ctrl+K ដើម្បីបើក Command Palette ឬចុចសញ្ញាសួរ ដើម្បីមើល Keyboard Shortcuts ទាំងអស់ ដូចជា Alt+T ប្តូរ Theme និង Alt+Z បើក Safe-Zone!'],
  ['19_tray', 'ពេលបើកជាមួយ Electron Desktop App អ្នកមាន System Tray សម្រាប់បើកផ្ទាំងកម្មវិធី Restart Server និងពិនិត្យ Auto-Update ពី GitHub!'],
  ['20_github', 'ចុងក្រោយ អ្នកអាចចុច push_to_git.bat ដើម្បី commit, bump version, និង push ឡើង GitHub ឱ្យប្រព័ន្ធ Build និងចេញកំណែថ្មីដោយស្វ័យប្រវត្តិ! សូមអរគុណដែលបានទស្សនា!'],
];

const manifest = [];
for (const [id, text] of SCENES) {
  process.stdout.write(`Generating ${id}... `);
  try {
    const res = await speakBuiltinUnlimitedTts({
      text,
      voice: 'Charon', // km-KH-PisethNeural
      isNarrator: true,
    });
    const outPath = path.join(OUT_DIR, `${id}.mp3`);
    await writeFile(outPath, res.buffer);
    manifest.push({ id, file: outPath, bytes: res.buffer.length, text, engine: res.engineUsed });
    console.log(`OK (${(res.buffer.length / 1024).toFixed(1)} KB)`);
  } catch (err) {
    console.log(`FAIL: ${err.message}`);
    manifest.push({ id, error: err.message, text });
  }
}

await writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
shutdownEdgeDaemon();
console.log(`Done! Saved ${manifest.filter(x => x.file).length}/${SCENES.length} clips to ${OUT_DIR}`);
