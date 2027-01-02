// Shared configuration for all 22 Cinema & Viral Polish features.
// Stored safely in its own localStorage key (`kas-cinema-polish-v1`).
// Every feature defaults to safe, lightweight values and is individually toggleable.

const LS_KEY = 'kas-cinema-polish-v1';

export const PACE_OPTIONS = [
  { key: 'fast',   km: 'លឿន (TikTok / Reels)', gap: 0.16 },
  { key: 'normal', km: 'ធម្មតា (Balanced)',     gap: 0.42 },
  { key: 'calm',   km: 'ស្ងប់ស្ងាត់ (រឿងនិទាន)', gap: 0.78 },
];

export const SEASON_OPTIONS = [
  { key: 'none',  km: 'គ្មាន (ធម្មតា)' },
  { key: 'kny',   km: 'ចូលឆ្នាំខ្មែរ (ទង់ + ផ្កា)' },
  { key: 'pchum', km: 'ភ្ជុំបិណ្ឌ (ចង្កៀងវត្ត)' },
  { key: 'water', km: 'បុណ្យអុំទូក (ប្រទីប + កាំជ្រួច)' },
  { key: 'rainy', km: 'រដូវវស្សា (ត្រជាក់ + អ័ព្ទ)' },
  { key: 'dry',   km: 'រដូវប្រាំង (ពន្លឺក្តៅ)' },
];

export const BGM_STYLES = [
  { key: 'auto',      km: 'ស្វ័យប្រវត្តិ (Library 1,240+ តាមសាច់រឿង)' },
  { key: 'roneat',    km: 'រនាតខ្មែរ (ប្រពៃណី)' },
  { key: 'flute',     km: 'ទ្រ / ខ្លុយ (ស្រទន់)' },
  { key: 'pin',       km: 'ពិណ (រឿងព្រេង)' },
  { key: 'comedy',    km: 'កំប្លែងទំនើប (លឿន)' },
  { key: 'cinematic', km: 'កុនតានតឹង (Epic)' },
  { key: 'calm',      km: 'ស្ងប់ស្ងាត់ (Lullaby)' },
];

export const THUMB_STYLES = [
  { key: 'classic', km: 'Classic Bold' },
  { key: 'vs',      km: 'VS / Split' },
  { key: 'closeup', km: 'Close-Up + ព្រួញ' },
];

export const LUT_OPTIONS = [
  { key: 'none',    km: 'ដើម (Natural)' },
  { key: 'pastel',  km: 'Candy Pastel (កុមារ/កំប្លែង)' },
  { key: 'golden',  km: 'Golden Cinema (កក់ក្តៅ)' },
  { key: 'teal',    km: 'Mystery Teal (រន្ធត់)' },
  { key: 'vintage', km: 'Vintage Film (រឿងព្រេង)' },
];

export const WIPE_OPTIONS = [
  { key: 'auto',    km: 'Auto តាមទីតាំង' },
  { key: 'palm',    km: 'ស្លឹកត្នោតបក់' },
  { key: 'cloud',   km: 'ពពកហោះឆ្លង' },
  { key: 'doors',   km: 'ទ្វារផ្ទះបើក' },
  { key: 'vehicle', km: 'យានយន្តកាត់' },
  { key: 'off',     km: 'បិទ' },
];

export const MASCOT_OPTIONS = [
  { key: 'none',   km: 'គ្មាន' },
  { key: 'dog',    km: '🐶 កូនឆ្កែឆ្លាត' },
  { key: 'cat',    km: '🐱 កូនឆ្មាគួរស្រឡាញ់' },
  { key: 'parrot', km: '🦜 សេកនិយាយលេង' },
];

export function defaultCinemaConfig() {
  return {
    enabled: true,
    // 1. Cold-Open Fast Hook Intro
    fastHook: true,
    // 2. Living Ambient Particles & Depth Parallax
    livingParticles: true,
    // 3. Listener Reactions + Emotion Micro-Icons + speed-lines/shake
    listenerReactions: true,
    // 4. Readable Speaker Badge Pill & Big Clear Subtitle Mode
    speakerBadges: true,
    bigSubs: false,
    // 5. Mood Transition SFX + Khmer Cultural Ambience + Voice Clarity Ducking
    culturalAmbience: true,
    smartDucking: true,
    // 6. Warm Ending Moral Lesson Card + Animated Follow CTA
    moralCard: true,
    moralText: '',
    followCta: '@KhmerAnimator',
    // 7. Dynamic Weather FX (rain ripples, wet sheen, lightning) + Seasonal Outfit Tint
    weatherFx: true,
    // 8. Character Intro Card (first appearance)
    introCards: true,
    // 9. Punchline / Twist Freeze-Zoom Pop
    punchlineFx: true,
    // 10. Split-Screen (Before/After) + Thought Bubble + Sepia Flashback Tint
    splitMode: false,
    splitLeftLabel: 'មុន (Before)',
    splitRightLabel: 'ក្រោយ (After)',
    thoughtFlashback: true,
    // 11. Cinematic God Rays / Lens Bloom / Footstep Dust / Breath Sway
    godRays: true,
    // 12. Series Continuity Recap Banner & Mid-Video Interactive Question
    recapBanner: true,
    midQuestion: true,
    midQuestionText: 'បើជាអ្នក តើអ្នកជ្រើស A ឬ B? Comment ខាងក្រោម!',
    // 13. BGM Variety + Loudness Normalization
    bgmStyle: 'roneat',
    bgmBedLevel: 0.28,
    loudnessNorm: true,
    // 14. Thumbnail Styles
    thumbStyle: 'classic',
    // 15. Secondary Krama / Breeze Accent Hint
    secondaryMotion: true,
    // 16. Cambodian Season / Holiday Themes
    season: 'none',
    // 17. Depth Vignette / Foreground Framing & Speaker Focus Ring
    depthFraming: true,
    // 18. Background Crowd & Ambient City/Market Life
    crowdLife: true,
    // 19. Beat Pace Control + Click-and-Drag Actor Positioning
    pace: 'normal',
    dragActors: false,
    actorOffsets: {}, // `${sceneKey}|${role}` -> dx in stage span units (-0.8..0.8)
    // 20. Date/Time/Location Lower-Third & Floating Checklist/Counter Overlay
    dateCard: true,
    checklistText: '',
    // 21. Manual SFX cues per beat id (`beatId` -> sfxKey)
    manualSfx: {},
    sfxBoardVol: 0.85,
    // --- Next-Gen 11 Retention & All-Age Polish Features ---
    // #1 Karaoke Word-Highlight Subtitle
    karaokeSubs: true,
    // #2 Dynamic Camera Choreography (Dutch-Angle / Dolly-In / Handheld)
    cameraChoreo: true,
    // #3 Cartoon Object-Wipe Transitions
    objectWipe: 'auto',
    // #4 Living Micro-Acting (listening nod, gaze wave, subtle breath indicator)
    microActing: true,
    // #5 Khmer Comic Onomatopoeia Popups
    comicSfxText: true,
    // #6 Silence Drop Before Punchline / Twist
    silenceDrop: true,
    // #7 Adaptive Color Grading LUT
    colorLut: 'none',
    // #8 Auto B-Roll / Product Photo / Cambodia Map Cutaway
    brollCutaway: true,
    brollCustomImg: '',
    brollLabel: '',
    // #9 Top Segmented Progress Bar & Story Chapters
    storyProgressBar: true,
    // #10 Cute Pet / Mascot Companion
    mascotPet: 'none',
    // --- Ultra 10 Storytelling & Cinema Polish Features (Total: 43) ---
    // #1 Emotion-Animated Subtitle (color + shake/bounce/drift by beat emotion)
    emotionSubs: true,
    // #2 Depth-of-Field Bokeh Close-Up
    bokehCloseUp: true,
    // #3 Dynamic Weather Shift + Rainbow
    rainbowShift: true,
    // #4 Village/City Live Soundscapes & Footsteps
    liveSoundscapes: true,
    // #5 Animated Brand Logo Sting (1.3s opening bumper)
    brandSting: true,
    // #6 Phone / Video Call Split Frame
    phoneCallFrame: true,
    // #7 Animated Number / Money / Day Counter
    numberCounter: true,
    // #8 Quiz Countdown 3-2-1
    quizCountdown: true,
    // #9 "Next Episode" Montage Preview (end card)
    nextEpPreview: true,
    // #10 TikTok / Reels / Shorts Safe-Zone Guide (preview #stage ONLY!)
    safeZoneGuide: false,
    // --- Engagement Plus 4 Features (Total: 47) ---
    speakerSpotlight: true,
    reactionBurst: true,
    sceneNumberPill: true,
    engagementCta: true,
    // --- Retention & Wardrobe 2 Features (Total: 49) ---
    coldOpenTeaser: false,
    sceneWardrobe: true,
    // --- Viral Boost 4 High-Retention FX (Total: 53) ---
    anamorphicScope: true,
    keywordPop: true,
    watchMomentum: true,
    hookFlashFrame: true,
    // --- Real-Life Details (Characters · Props · Scenes — Total: 54) ---
    realDetails: true,
  };
}

function safeLoad() {
  const base = defaultCinemaConfig();
  try {
    if (typeof localStorage === 'undefined') return base;
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    if (!raw || typeof raw !== 'object') return base;
    const out = { ...base, ...raw };
    out.actorOffsets = (raw.actorOffsets && typeof raw.actorOffsets === 'object') ? { ...raw.actorOffsets } : {};
    out.manualSfx = (raw.manualSfx && typeof raw.manualSfx === 'object') ? { ...raw.manualSfx } : {};
    if (!PACE_OPTIONS.some(p => p.key === out.pace)) out.pace = 'normal';
    if (!SEASON_OPTIONS.some(s => s.key === out.season)) out.season = 'none';
    if (!BGM_STYLES.some(b => b.key === out.bgmStyle)) out.bgmStyle = 'roneat';
    if (!THUMB_STYLES.some(t => t.key === out.thumbStyle)) out.thumbStyle = 'classic';
    if (!LUT_OPTIONS.some(l => l.key === out.colorLut)) out.colorLut = 'none';
    if (!WIPE_OPTIONS.some(w => w.key === out.objectWipe)) out.objectWipe = 'auto';
    if (!MASCOT_OPTIONS.some(m => m.key === out.mascotPet)) out.mascotPet = 'none';
    return out;
  } catch {
    return base;
  }
}

export const cinemaConfig = safeLoad();

export function saveCinemaConfig() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(LS_KEY, JSON.stringify(cinemaConfig));
    }
  } catch { /* ignore quota errors */ }
  syncGlobalPace();
}

export function resetCinemaConfig() {
  const fresh = defaultCinemaConfig();
  for (const k of Object.keys(cinemaConfig)) delete cinemaConfig[k];
  Object.assign(cinemaConfig, fresh);
  saveCinemaConfig();
  return cinemaConfig;
}

export function applyCinemaPreset(preset) {
  const base = defaultCinemaConfig();
  if (preset === 'off') {
    Object.assign(cinemaConfig, {
      ...base,
      enabled: false,
      dragActors: false,
      pace: 'normal',
      thumbStyle: 'classic',
      actorOffsets: cinemaConfig.actorOffsets,
      manualSfx: cinemaConfig.manualSfx,
    });
  } else if (preset === 'tiktok') {
    Object.assign(cinemaConfig, {
      ...base,
      enabled: true,
      fastHook: true,
      livingParticles: true,
      listenerReactions: true,
      speakerBadges: true,
      bigSubs: true,
      culturalAmbience: true,
      smartDucking: true,
      moralCard: true,
      weatherFx: true,
      introCards: true,
      punchlineFx: true,
      thoughtFlashback: true,
      godRays: true,
      recapBanner: true,
      midQuestion: true,
      bgmStyle: 'comedy',
      bgmBedLevel: 0.3,
      loudnessNorm: true,
      crowdLife: true,
      depthFraming: true,
      secondaryMotion: true,
      dateCard: true,
      pace: 'fast',
      thumbStyle: 'closeup',
      karaokeSubs: true,
      cameraChoreo: true,
      objectWipe: 'auto',
      microActing: true,
      comicSfxText: true,
      silenceDrop: true,
      colorLut: 'pastel',
      brollCutaway: true,
      storyProgressBar: true,
      mascotPet: cinemaConfig.mascotPet,
      brollCustomImg: cinemaConfig.brollCustomImg,
      brollLabel: cinemaConfig.brollLabel,
      actorOffsets: cinemaConfig.actorOffsets,
      manualSfx: cinemaConfig.manualSfx,
    });
  } else if (preset === 'story') {
    Object.assign(cinemaConfig, {
      ...base,
      enabled: true,
      fastHook: true,
      livingParticles: true,
      listenerReactions: true,
      speakerBadges: true,
      bigSubs: false,
      culturalAmbience: true,
      smartDucking: true,
      moralCard: true,
      weatherFx: true,
      introCards: true,
      punchlineFx: false,
      thoughtFlashback: true,
      godRays: true,
      recapBanner: true,
      midQuestion: false,
      bgmStyle: 'pin',
      bgmBedLevel: 0.32,
      loudnessNorm: true,
      crowdLife: true,
      depthFraming: true,
      secondaryMotion: true,
      dateCard: true,
      pace: 'calm',
      thumbStyle: 'classic',
      karaokeSubs: true,
      cameraChoreo: true,
      objectWipe: 'doors',
      microActing: true,
      comicSfxText: false,
      silenceDrop: true,
      colorLut: 'golden',
      brollCutaway: true,
      storyProgressBar: true,
      mascotPet: cinemaConfig.mascotPet,
      brollCustomImg: cinemaConfig.brollCustomImg,
      brollLabel: cinemaConfig.brollLabel,
      actorOffsets: cinemaConfig.actorOffsets,
      manualSfx: cinemaConfig.manualSfx,
    });
  } else {
    Object.assign(cinemaConfig, {
      ...base,
      actorOffsets: cinemaConfig.actorOffsets,
      manualSfx: cinemaConfig.manualSfx,
    });
  }
  saveCinemaConfig();
  return cinemaConfig;
}

export function paceGapSec() {
  if (!cinemaConfig.enabled) return 0.42;
  const hit = PACE_OPTIONS.find(p => p.key === cinemaConfig.pace);
  return hit ? Math.max(0.12, Math.min(1.1, hit.gap)) : 0.42;
}

export function syncGlobalPace() {
  try {
    globalThis.__kasPaceGap = () => paceGapSec();
  } catch { /* ignore */ }
}
syncGlobalPace();

export function sceneOffsetKey(sg) {
  const s = sg?.scene;
  if (!s) return '';
  return String(s.id || `${sg.index ?? 0}:${s.title?.km || s.place || ''}`);
}

export function getActorOffset(sg, role) {
  const k = `${sceneOffsetKey(sg)}|${role}`;
  const v = Number(cinemaConfig.actorOffsets?.[k]);
  return Number.isFinite(v) ? Math.max(-0.85, Math.min(0.85, v)) : 0;
}

export function setActorOffset(sg, role, dx) {
  const key = sceneOffsetKey(sg);
  if (!key || !role) return;
  const clamped = Math.max(-0.85, Math.min(0.85, Number(dx) || 0));
  if (Math.abs(clamped) < 0.005) delete cinemaConfig.actorOffsets[`${key}|${role}`];
  else cinemaConfig.actorOffsets[`${key}|${role}`] = Math.round(clamped * 1000) / 1000;
  saveCinemaConfig();
}

export function clearSceneOffsets(sg) {
  const prefix = `${sceneOffsetKey(sg)}|`;
  for (const k of Object.keys(cinemaConfig.actorOffsets)) {
    if (k.startsWith(prefix)) delete cinemaConfig.actorOffsets[k];
  }
  saveCinemaConfig();
}

export function getManualSfx(beatId) {
  return beatId ? (cinemaConfig.manualSfx?.[beatId] || '') : '';
}

export function setManualSfx(beatId, sfxKey) {
  if (!beatId) return;
  if (!sfxKey || sfxKey === 'none') delete cinemaConfig.manualSfx[beatId];
  else cinemaConfig.manualSfx[beatId] = String(sfxKey);
  saveCinemaConfig();
}
