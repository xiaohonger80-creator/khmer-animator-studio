// Unified Cinema FX Modal & Sound Effects Board UI (Features #1-#22 controls).
// Adds one clean header button ("🎬 Cinema FX") with Presets, grouped toggles, and live SFX Board.
import {
  cinemaConfig, saveCinemaConfig, applyCinemaPreset, resetCinemaConfig,
  PACE_OPTIONS, SEASON_OPTIONS, BGM_STYLES, THUMB_STYLES,
  LUT_OPTIONS, WIPE_OPTIONS, MASCOT_OPTIONS,
  clearSceneOffsets, getManualSfx, setManualSfx,
} from './cinema-config.js';
import { SFX_BOARD_ITEMS, playSfxPreview } from './cinema-audio.js';
import { analyzeRetentionQc, applyRetentionAutoFix, exportViralTeaser } from './retention-qc.js';
import { WORLD_FLAG_LIST, drawFlag, getActiveFlagCode, setActiveFlagCode } from './flags-world.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};

let installed = false;
let modal = null;

export function initCinemaUi(studioHooks) {
  if (installed || typeof document === 'undefined') return;
  installed = true;

  const topActions = document.querySelector('header .top-actions');
  if (topActions && !$('cinemaFxBtn')) {
    const btn = el('button', {
      id: 'cinemaFxBtn',
      type: 'button',
      textContent: '🎬 Cinema FX',
      title: 'កំណត់មុខងារ Cinema & Viral Polish ទាំង ៤៩ (Karaoke, Teaser, Wardrobe, Spotlight, Reactions, CTA...)',
      onclick: () => openCinemaModal(),
    });
    const postBtn = $('postKitBtn') || $('thumb');
    if (postBtn) postBtn.before(btn);
    else topActions.append(btn);
  }

  function repaint() {
    try { studioHooks?.paint?.(); } catch { /* ignore */ }
  }

  function makeToggle(label, key, note = '') {
    const chk = el('input', {
      type: 'checkbox',
      checked: Boolean(cinemaConfig[key]),
      onchange: () => {
        cinemaConfig[key] = chk.checked;
        saveCinemaConfig();
        repaint();
      },
    });
    return el('label', { className: 'kas-cfx-chk' },
      chk,
      el('span', {}, el('b', { textContent: label }), note ? el('small', { textContent: note }) : ''),
    );
  }

  function makeSelect(label, key, opts) {
    const sel = el('select', { className: 'kas-cg-input' });
    for (const o of opts) {
      sel.append(el('option', { value: o.key, textContent: o.km, selected: cinemaConfig[key] === o.key }));
    }
    sel.onchange = () => {
      cinemaConfig[key] = sel.value;
      saveCinemaConfig();
      repaint();
    };
    return el('label', { className: 'kas-exp-field' }, el('span', { textContent: label }), sel);
  }

  function makeInput(label, key, placeholder = '') {
    const inp = el('input', {
      type: 'text',
      className: 'kas-cg-input',
      value: cinemaConfig[key] || '',
      placeholder,
      oninput: () => {
        cinemaConfig[key] = inp.value;
        saveCinemaConfig();
        repaint();
      },
    });
    return el('label', { className: 'kas-exp-field' }, el('span', { textContent: label }), inp);
  }

  function buildBody() {
    const body = $('cfxBody');
    if (!body) return;
    body.replaceChildren();

    // Master switch & 1-click Presets
    const masterRow = el('div', { className: 'kas-cfx-master' },
      makeToggle('✨ បើកមុខងារ Cinema & Viral FX ទាំងអស់ (Master)', 'enabled', 'បិទដើម្បីមើលដូចទម្រង់ដើម 100%'),
    );
    const presetRow = el('div', { className: 'kas-cfx-presets' },
      ...[['default', '⚖️ លំនាំដើម'], ['story', '🎬 រឿងកុន'], ['tiktok', '⚡ Viral TikTok'], ['off', '⏹ បិទទាំងអស់']].map(([k, lbl]) =>
        el('button', {
          type: 'button',
          className: 'kas-cg-btn-sm',
          textContent: lbl,
          onclick: () => {
            applyCinemaPreset(k);
            buildBody();
            repaint();
            $('cfxMsg').textContent = `✅ បានដាក់ Preset: ${lbl}`;
          },
        }),
      ),
    );
    body.append(masterRow, presetRow);

    // Visual & Atmosphere section
    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: '🎨 រូបភាព & បរិយាកាស (Visual FX)' }),
      el('div', { className: 'kas-cfx-grid' },
        makeToggle('#1 Fast Hook Intro', 'fastHook', 'បង្ហាញឈុត ១ ភ្លឺច្បាស់ភ្លាមៗ'),
        makeToggle('#2 ភាគល្អិត & បក្សី (Particles)', 'livingParticles', 'ល្អងមាស ស្លឹកឈើ អំពិលអំពែក'),
        makeToggle('#3 ប្រតិកម្មអ្នកស្តាប់ & Icon', 'listenerReactions', '💡 ❤️ ❓ 💢 💧 ✨ 🎵'),
        makeToggle('#4 Badge ឈ្មោះអ្នកនិយាយ', 'speakerBadges', 'បង្ហាញឈ្មោះតួអង្គលើ Subtitle'),
        makeToggle('#4 អក្សររត់ធំច្បាស់ (Big Subs)', 'bigSubs', 'ងាយមើលលើទូរស័ព្ទ & មនុស្សចាស់'),
        makeToggle('#7 ភ្លៀងរលក & ផ្លេកបន្ទោរ', 'weatherFx', 'រលកទឹកលើដី + ភ្លឺផ្លេកបន្ទោរ'),
        makeToggle('#11 ពន្លឺព្រះអាទិត្យ & ធូលីជើង', 'godRays', 'God Rays + ធូលីពេលដើរ/បើកបរ'),
        makeToggle('#15 ខ្យល់បក់ & ចលនារលូន', 'secondaryMotion', 'បន្ទាត់ខ្យល់ស្រាលនៅក្រៅផ្ទះ'),
        makeToggle('#17 Vignette & ផ្តោតអ្នកនិយាយ', 'depthFraming', 'ពន្លឺស្រទន់លើអ្នកកំពុងនិយាយ'),
        makeToggle('#18 មនុស្សផ្ទៃក្រោយ (ផ្សារ & ក្រុង)', 'crowdLife', 'បង្ហាញតែក្នុងផ្សារ/ទីក្រុង (wide shot)'),
      ),
    );

    // Story & Engagement Cards section
    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: '📖 សាច់រឿង & ទាក់ទាញ (Story & Cards)' }),
      el('div', { className: 'kas-cfx-grid' },
        makeToggle('#6 កាតមេរៀន & Follow CTA', 'moralCard', 'បង្ហាញនៅចុងវីដេអូ'),
        makeToggle('#8 កាតណែនាំតួអង្គថ្មី', 'introCards', 'ពេលតួអង្គចេញមុខដំបូង'),
        makeToggle('#9 Punchline Zoom Pop', 'punchlineFx', '«ហា៎?!» «អុញ!» «ប៉ុន្តែ...»'),
        makeToggle('#10 ពពុះគិត & Sepia Flashback', 'thoughtFlashback', 'ចងចាំ/អតីតកាល/សុបិន'),
        makeToggle('#10 Split Before/After', 'splitMode', 'បែងអេក្រង់ មុន ↔ ក្រោយ'),
        makeToggle('#12 រំលឹកវគ្គមុន (Recap)', 'recapBanner', 'លើវគ្គទី ២ ឡើង'),
        makeToggle('#12 សំណួរកណ្តាលវីដេអូ', 'midQuestion', 'ជំរុញ Comment'),
        makeToggle('#20 កាតពេលវេលា & ទីកន្លែង', 'dateCard', '«ព្រឹក · ភូមិ»'),
      ),
      el('div', { className: 'kas-cfx-inputs' },
        makeInput('មេរៀនចុងវីដេអូ (#6 ទុកទទេ = ទាញស្វ័យប្រវត្តិ)', 'moralText', 'ឧ. ភាពស្មោះត្រង់តែងឈ្នះជានិច្ច'),
        makeInput('Follow CTA Handle (#6)', 'followCta', '@MyPage'),
        makeInput('សំណួរកណ្តាលវីដេអូ (#12)', 'midQuestionText', 'បើជាអ្នក តើអ្នកជ្រើស A ឬ B?'),
      ),
      el('label', { className: 'kas-exp-field' },
        el('span', { textContent: '#20 បញ្ជី Checklist អណ្តែត (១ បន្ទាត់ = ១ ចំណុច, ទុកទទេ = បិទ)' }),
        (() => {
          const ta = el('textarea', {
            rows: 2, className: 'kas-cg-input',
            placeholder: 'ដំណាក់កាលទី ១\nដំណាក់កាលទី ២',
            value: cinemaConfig.checklistText || '',
            oninput: () => { cinemaConfig.checklistText = ta.value; saveCinemaConfig(); repaint(); },
          });
          return ta;
        })(),
      ),
    );

    // Season, Music, Thumbnail Style & Pace
    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: '🎉 រដូវកាល ភ្លេង ល្បឿន & ទីតាំង' }),
      el('div', { className: 'kas-cfx-inputs' },
        makeSelect('#16 ពិធីបុណ្យ / រដូវកាល', 'season', SEASON_OPTIONS),
        makeSelect('#13 ប្រភេទភ្លេងផ្ទៃក្រោយ', 'bgmStyle', BGM_STYLES),
        makeSelect('#14 Style Thumbnail', 'thumbStyle', THUMB_STYLES),
        makeSelect('#19 ចង្វាក់ឈប់ដកដង្ហើម (Pace)', 'pace', PACE_OPTIONS),
      ),
      el('div', { className: 'kas-cfx-grid' },
        makeToggle('#5 សម្លេងវប្បធម៌ (មាន់រងាវ/ជួង/កង្កែប)', 'culturalAmbience', 'និង SFX ប្តូរឈុត'),
        makeToggle('#5 Voice Clarity Ducking', 'smartDucking', 'បន្ថយភ្លេងពេលនិយាយ'),
        makeToggle('#13 Loudness Normalize (~-14 LUFS)', 'loudnessNorm', 'សម្លេងស្មើគ្នា មិនបែក'),
        makeToggle('#19 អូសតួអង្គលើអេក្រង់ Stage', 'dragActors', 'បើកដើម្បីអូសផ្លាស់ទីឆ្វេង/ស្តាំ'),
      ),
      el('div', { className: 'kas-pk-actions' },
        el('button', {
          type: 'button',
          className: 'kas-cg-btn-sm',
          textContent: '↩️ កំណត់ទីតាំងតួអង្គឈុតនេះដើមវិញ',
          onclick: () => {
            const st = window.studio;
            const sg = st?.tl?.segs?.find(s => s.scene);
            if (sg) clearSceneOffsets(sg);
            repaint();
            $('cfxMsg').textContent = '✅ បានកំណត់ទីតាំងតួអង្គដើមវិញ';
          },
        }),
        el('button', {
          type: 'button',
          className: 'kas-cg-btn-sm',
          textContent: '🔄 Reset ទាំងអស់',
          onclick: () => {
            resetCinemaConfig();
            buildBody();
            repaint();
            $('cfxMsg').textContent = '✅ បាន Reset ទៅលំនាំដើម';
          },
        }),
      ),
      el('p', { className: 'hint', textContent: 'ចំណាំ៖ ការប្តូរភ្លេង, សម្លេងវប្បធម៌, Loudness និង Pace នឹងអនុវត្តពេលបង្កើតសម្លេង/ចាក់ម្តងទៀត។' }),
    );

    // #21 SFX Board
    const beats = (window.studio?.tl?.beats || []).filter(b => b.who !== '-').slice(0, 60);
    const beatSel = el('select', { className: 'kas-cg-input' });
    if (!beats.length) beatSel.append(el('option', { value: '', textContent: '— មិនទាន់មានប្រយោគ —' }));
    else beats.forEach((b, i) => beatSel.append(el('option', {
      value: b.id,
      textContent: `#${i + 1} ${(b.km || b.en || '').slice(0, 28)}${getManualSfx(b.id) ? ` [${getManualSfx(b.id)}]` : ''}`,
    })));

    const sfxGrid = el('div', { className: 'kas-sfx-grid' });
    for (const item of SFX_BOARD_ITEMS) {
      const playBtn = el('button', {
        type: 'button',
        className: 'kas-sfx-btn',
        title: `ចុចស្តាប់ ${item.km} — ចុច + ដើម្បីភ្ជាប់ចូលប្រយោគ`,
        textContent: `${item.icon} ${item.km}`,
        onclick: () => {
          playSfxPreview(item.key).catch(() => {});
          $('cfxMsg').textContent = `🔊 ${item.km}`;
        },
      });
      const addBtn = el('button', {
        type: 'button',
        className: 'kas-sfx-add',
        title: 'ភ្ជាប់ SFX នេះចូលប្រយោគដែលបានជ្រើស',
        textContent: '+',
        onclick: () => {
          const bid = beatSel.value;
          if (!bid) return;
          setManualSfx(bid, item.key);
          $('cfxMsg').textContent = `✅ បានភ្ជាប់ ${item.icon} ${item.key} ចូលប្រយោគ!`;
          buildBody();
        },
      });
      sfxGrid.append(el('div', { className: 'kas-sfx-cell' }, playBtn, addBtn));
    }

    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: '🔊 #21 SFX Board (ចុចស្តាប់ & ភ្ជាប់ចូលប្រយោគ)' }),
      el('div', { className: 'kas-pk-actions' },
        beatSel,
        el('button', {
          type: 'button',
          className: 'kas-cg-btn-sm',
          textContent: '🗑️ ដក SFX ចេញ',
          onclick: () => {
            if (beatSel.value) {
              setManualSfx(beatSel.value, 'none');
              $('cfxMsg').textContent = '✅ បានដក SFX ចេញពីប្រយោគ';
              buildBody();
            }
          },
        }),
      ),
      sfxGrid,
    );

    // --- Next-Gen 11 Retention & All-Age Polish Section ---
    const brollFile = el('input', {
      type: 'file',
      accept: 'image/*',
      hidden: true,
      onchange: e => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          cinemaConfig.brollCustomImg = String(rd.result || '');
          saveCinemaConfig();
          repaint();
          $('cfxMsg').textContent = `✅ បានដាក់រូបផលិតផល B-Roll៖ ${f.name}`;
        };
        rd.readAsDataURL(f);
      },
    });

    const qc = analyzeRetentionQc(window.studio?.tl, Boolean(window.studio?.audio));
    const qcBox = el('div', { className: 'kas-qc-card' },
      el('div', { className: 'kas-qc-head' },
        el('div', {},
          el('b', { textContent: `📊 Retention QC Score: ${qc.score}/100` }),
          el('span', { className: `kas-qc-grade g-${qc.grade}`, textContent: ` Grade ${qc.grade} ` }),
        ),
        el('div', { className: 'kas-pk-actions' },
          el('button', {
            type: 'button',
            className: 'kas-cg-btn-sm',
            textContent: '⚡ Auto-Fix ១ ចុច',
            onclick: () => {
              applyRetentionAutoFix();
              buildBody();
              repaint();
              $('cfxMsg').textContent = '✅ បានបើក Retention FX ល្អបំផុតទាំងអស់!';
            },
          }),
        ),
      ),
      el('ul', { className: 'kas-qc-list' },
        ...qc.checks.map(ch => el('li', {
          className: ch.ok ? 'is-ok' : 'is-warn',
          textContent: `${ch.ok ? '✅' : '⚠️'} ${ch.label} (+${ch.pts})`,
        })),
      ),
      el('div', { className: 'kas-pk-actions' },
        el('button', {
          type: 'button',
          className: 'kas-batch-btn',
          textContent: '✂️ Export Viral Teaser 15s (9:16)',
          onclick: async ev => {
            const btn = ev.currentTarget;
            btn.disabled = true;
            $('cfxMsg').textContent = '⏳ កំពុងកាត់ Teaser 15s (0%)...';
            try {
              const res = await exportViralTeaser(15, {
                onProgress: k => { $('cfxMsg').textContent = `⏳ កំពុងកាត់ Teaser 15s (${Math.round(k * 100)}%)...`; },
              });
              if (res) $('cfxMsg').textContent = `✅ បានរក្សាទុក Teaser 15s៖ ${res.name}`;
            } catch (err) {
              $('cfxMsg').textContent = `⚠ ${err?.message || err}`;
            } finally { btn.disabled = false; }
          },
        }),
        el('button', {
          type: 'button',
          className: 'kas-batch-btn',
          textContent: '✂️ Export Teaser 30s (9:16)',
          onclick: async ev => {
            const btn = ev.currentTarget;
            btn.disabled = true;
            $('cfxMsg').textContent = '⏳ កំពុងកាត់ Teaser 30s (0%)...';
            try {
              const res = await exportViralTeaser(30, {
                onProgress: k => { $('cfxMsg').textContent = `⏳ កំពុងកាត់ Teaser 30s (${Math.round(k * 100)}%)...`; },
              });
              if (res) $('cfxMsg').textContent = `✅ បានរក្សាទុក Teaser 30s៖ ${res.name}`;
            } catch (err) {
              $('cfxMsg').textContent = `⚠ ${err?.message || err}`;
            } finally { btn.disabled = false; }
          },
        }),
      ),
    );

    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: '🚀 មុខងារទាក់ទាញថ្មី ១១ ចំណុច (Karaoke / Camera / LUT / Mascot / QC)' }),
      el('div', { className: 'kas-cfx-grid' },
        makeToggle('🎤 Karaoke Word-Highlight', 'karaokeSubs', 'ពាក្យកំពុងនិយាយភ្លឺមាសម្តងមួយៗ'),
        makeToggle('🎥 Camera Choreography', 'cameraChoreo', 'Dutch-Angle, Dolly-In & Handheld'),
        makeToggle('🙂 Micro-Acting មានព្រលឹង', 'microActing', 'រលកសម្លេង & ងក់ក្បាលស្តាប់'),
        makeToggle('💬 អក្សរសម្លេងខ្មែរ (ផាំង!/គ្រឹប!)', 'comicSfxText', 'លោតផ្ទាល់ក្បែរសកម្មភាព'),
        makeToggle('🤫 Silence Drop មុន Punchline', 'silenceDrop', 'ស្ងាត់ 0.4s មុនកំប្លែង/Twist'),
        makeToggle('📊 Auto B-Roll / ផែនទីកម្ពុជា', 'brollCutaway', 'បង្ហាញក្រាហ្វ/ផែនទី/រូបផលិតផល'),
        makeToggle('📏 Top Progress Bar វគ្គរឿង', 'storyProgressBar', 'បន្ទាត់រីកចម្រើនលើអេក្រង់'),
      ),
      el('div', { className: 'kas-cfx-inputs' },
        makeSelect('🎞️ Color Grading LUT', 'colorLut', LUT_OPTIONS),
        makeSelect('🌿 Object-Wipe Transition', 'objectWipe', WIPE_OPTIONS),
        makeSelect('🐾 សត្វចិញ្ចឹម / Mascot ជ្រុង', 'mascotPet', MASCOT_OPTIONS),
        makeInput('🏷️ ឈ្មោះផលិតផល B-Roll', 'brollLabel', 'ឧ. ឈ្មោះផលិតផល'),
      ),
      el('div', { className: 'kas-pk-actions' },
        brollFile,
        el('button', { type: 'button', className: 'kas-cg-btn-sm', textContent: '🖼️ Upload រូបផលិតផល B-Roll', onclick: () => brollFile.click() }),
        cinemaConfig.brollCustomImg ? el('button', {
          type: 'button', className: 'kas-cg-btn-sm', textContent: '🗑️ លុបរូប B-Roll',
          onclick: () => { cinemaConfig.brollCustomImg = ''; saveCinemaConfig(); buildBody(); repaint(); },
        }) : '',
      ),
      qcBox,
    );

    // --- Ultra 10 Storytelling & Cinema Polish Section (Total: 43 Features!) ---
    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: '🌟 កម្រិតកំពូល ២១ ចំណុចថ្មី (Total: 54 មុខងារ)' }),
      el('div', { className: 'kas-cfx-grid' },
        makeToggle('😡 Emotion-Animated Subtitle', 'emotionSubs', 'ពណ៌/ញ័រ/លោត/រសាត់តាមអារម្មណ៍'),
        makeToggle('📷 Bokeh Close-Up', 'bokehCloseUp', 'ព្រិលផ្ទៃក្រោយពេល Zoom ជិត'),
        makeToggle('🌈 Weather Shift + ឥន្ទធនូ', 'rainbowShift', 'ភ្លៀងចប់ចេញពន្លឺថ្ងៃ + ឥន្ទធនូ'),
        makeToggle('🔊 សម្លេងជីវិតពិត & ជំហានជើង', 'liveSoundscapes', 'ផ្សារ សាលា ចែវទូក ក្រុង ដើរ/រត់'),
        makeToggle('✨ Logo Sting 1.3s ដើមវីដេអូ', 'brandSting', 'បង្ហាញ Logo ឆានែល + សម្លេងជួង'),
        makeToggle('📞 Phone / Video Call Frame', 'phoneCallFrame', 'បង្អួចទូរស័ព្ទពេលតួអង្គខលគ្នា'),
        makeToggle('🔢 Animated Counter (0 → 100k៛)', 'numberCounter', 'រាប់លេខខ្មែរ/ឡាតាំងឡើងស្វ័យប្រវត្តិ'),
        makeToggle('⏱️ Quiz Countdown 3-2-1', 'quizCountdown', 'រាប់ថយក្រោយ + tick-tick-ding!'),
        makeToggle('🎬 "នៅវគ្គបន្ទាប់..." Montage', 'nextEpPreview', 'ឈុតកាត់ខ្លីចុងវីដេអូ'),
        makeToggle('📱 Safe-Zone Guide (Preview តែប៉ុណ្ណោះ)', 'safeZoneGuide', 'បង្ហាញតំបន់ប៊ូតុង TikTok/Reels — មិនចេញក្នុង MP4'),
        makeToggle('💡 Speaker Spotlight Halo', 'speakerSpotlight', 'បញ្ចាំងពន្លឺជុំវិញតួកំពុងនិយាយពេលមាន ២+ តួ'),
        makeToggle('❤️ Floating Reaction Burst', 'reactionBurst', 'បេះដូង/សំណើច/ទះដៃអណ្តែតខាងស្តាំ'),
        makeToggle('🎬 Scene Number Pill', 'sceneNumberPill', 'ស្លាក «ឈុត ១» ដើមឈុតថ្មី'),
        makeToggle('🔔 Smart Engagement CTA', 'engagementCta', 'រំលឹក Like/Follow ៥ វិនាទីចុងក្រោយ'),
        makeToggle('⚡ Cold-Open Teaser (2s មុន Title)', 'coldOpenTeaser', 'បង្ហាញឈុតក្តៅមុនគេ ២ វិនាទីដំបូង'),
        makeToggle('👕 Scene-Aware Wardrobe', 'sceneWardrobe', 'ប្តូរឈុតគេង/សាលា/ភ្លៀង/ការដ្ឋាន/បុណ្យស្វ័យប្រវត្តិ'),
        makeToggle('🎞️ Letterbox Scope & Light Flare', 'anamorphicScope', 'ស៊ុមភាពយន្ត + ពន្លឺ Anamorphic ឈុតរំភើប/តានតឹង'),
        makeToggle('🏷️ Viral Keyword Pop-Badges', 'keywordPop', 'ស្លាកលោតពេលនិយាយពាក្យសំខាន់ (អាថ៌កំបាំង/ប្រយ័ត្ន/លុយ/គន្លឹះ)'),
        makeToggle('🔥 Watch Momentum Spark (25/50/75%)', 'watchMomentum', 'ផ្កាភ្លើងរត់លើ progress bar & ស្លាកលើកទឹកចិត្ត'),
        makeToggle('⚡ Hook & Chapter Impact Flash', 'hookFlashFrame', 'ពន្លឺ Flash ស្រទន់ដើមរឿង & ដើមជំពូកថ្មី'),
        makeToggle('✨ Real-Life Details (តួអង្គ · ឈុត · សម្ភារៈ)', 'realDetails', 'ស្រមោលព្រះអាទិត្យ ញើស ចំហាយក្តៅ ផ្កាភ្លើង បក្សី ពន្លឺទឹក និងជម្រៅ 2.5D'),
      ),
    );

    // --- Official Cambodian & World Flags Picker (160+ Flags!) ---
    const flagSel = el('select', { className: 'kas-cg-input' });
    const activeFlag = getActiveFlagCode();
    for (const f of WORLD_FLAG_LIST) {
      flagSel.append(el('option', {
        value: f.code,
        textContent: f.km !== f.code ? `${f.code} · ${f.km} (${f.en})` : f.code,
        selected: f.code === activeFlag,
      }));
    }
    const flagCv = el('canvas', { width: 120, height: 80, style: 'border-radius:6px;border:1px solid rgba(255,255,255,.25);background:#0f172a;flex:0 0 auto' });
    const paintFlagPreview = code => {
      const ctx = flagCv.getContext('2d');
      ctx.clearRect(0, 0, 120, 80);
      drawFlag(ctx, code, 6, 4, 108, 72, { wave: 0, borderWidth: 1.5 });
    };
    paintFlagPreview(activeFlag);
    flagSel.onchange = () => {
      const code = setActiveFlagCode(flagSel.value);
      paintFlagPreview(code);
      // Clear stage background cache so schoolyard/classroom flags update immediately!
      try { window.studio?.stage?.cache?.clear?.(); } catch { /* ignore */ }
      repaint();
      $('cfxMsg').textContent = `✅ បានដាក់ទង់ជាតិ៖ ${code}`;
    };
    body.append(
      el('h4', { className: 'kas-cfx-h', textContent: `🏳️ ទង់ជាតិកម្ពុជា (ផ្លូវការ) & ទង់ជាតិពិភពលោក (${WORLD_FLAG_LIST.length} ប្រទេស)` }),
      el('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' },
        flagCv,
        el('div', { style: 'flex:1 1 220px;display:grid;gap:4px' },
          flagSel,
          el('small', { style: 'font-size:10px;color:rgba(232,226,239,.72)', textContent: 'លំនាំដើម KH = ទង់ជាតិកម្ពុជា (1:2:1 + ប្រាសាទអង្គរវត្ត ៣ កំពូលច្បាស់)។ ប្តូរទៅប្រទេសណាមួយដើម្បីដាក់លើសាលារៀន/បន្ទប់រៀន/Prop ទង់ជាតិ!' }),
        ),
      ),
    );
  }

  function openCinemaModal() {
    if (!modal) {
      modal = el('dialog', { id: 'kasCinemaBox', className: 'kas-modal kas-cfx-modal' });
      modal.innerHTML = `
        <div class="kas-slm-head">
          <h3>🎬 Cinema &amp; Viral Polish (៥៤ មុខងារ)</h3>
          <button type="button" id="cfxClose" class="plain">បិទ</button>
        </div>
        <div id="cfxBody" class="kas-cfx-body"></div>
        <p id="cfxMsg" class="kas-slm-msg"></p>
      `;
      document.body.append(modal);
      $('cfxClose').onclick = () => modal.close();
    }
    buildBody();
    modal.showModal();
  }
}
