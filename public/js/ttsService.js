// Google Gemini AI Studio TTS Service.
// 30 prebuilt natural voices, inline story emotions, ultra-fast Flash-Lite/Flash models (~2-7s), 24kHz WAV!

export const DEFAULT_GEMINI_VOICES = [
  { id: 'Aoede',        name: '✨ Aoede — ស្រីនិទានកក់ក្តៅ (Warm Storyteller)',    gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Kore',         name: '✨ Kore — ស្រីច្បាស់លាស់/រឹងមាំ (Clear Female)',      gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Charon',       name: '✨ Charon — ប្រុសនិទានស្ងប់ស្ងាត់ (Calm Narrator)',   gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Puck',         name: '✨ Puck — ប្រុសរស់រវើក/កំប្លែង (Upbeat Male)',       gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Leda',         name: '👧 Leda — ក្មេងស្រី/យុវតី (Youthful Female)',         gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Zephyr',       name: '🌟 Zephyr — ស្រីស្រស់ថ្លា (Bright Female)',           gender: 'Female', lang: 'km-KH', featured: 'true' },
  { id: 'Fenrir',       name: '🔥 Fenrir — ប្រុសរំភើប/ខ្លាំងក្លា (Energetic Male)', gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Orus',         name: '🎙️ Orus — ប្រុសម៉ឺងម៉ាត់ (Firm Male)',              gender: 'Male',   lang: 'km-KH', featured: 'true' },
  { id: 'Vindemiatrix', name: '👵 Vindemiatrix — យាយ/ស្រទន់ (Gentle Elder F)',      gender: 'Female', lang: 'km-KH' },
  { id: 'Algenib',      name: '👴 Algenib — តា/សំឡេងចាស់ទុំ (Mature Gravelly M)',   gender: 'Male',   lang: 'km-KH' },
  { id: 'Gacrux',       name: '👩 Gacrux — ស្ត្រីចាស់ទុំ (Mature Female)',           gender: 'Female', lang: 'km-KH' },
  { id: 'Enceladus',    name: '👴 Enceladus — សំឡេងខ្សឹប/ចាស់ (Breathy Male)',      gender: 'Male',   lang: 'km-KH' },
  { id: 'Autonoe',      name: '👩 Autonoe — នារីរីករាយ (Bright Young Woman)',        gender: 'Female', lang: 'km-KH' },
  { id: 'Callirrhoe',   name: '👩 Callirrhoe — នារីស្និទ្ធស្នាល (Easy-going F)',     gender: 'Female', lang: 'km-KH' },
  { id: 'Despina',      name: '👩 Despina — ស្រីរលូនផ្អែម (Smooth Female)',          gender: 'Female', lang: 'km-KH' },
  { id: 'Erinome',      name: '👩‍🏫 Erinome — គ្រូ/វេជ្ជបណ្ឌិតស្រី (Clear F)',     gender: 'Female', lang: 'km-KH' },
  { id: 'Laomedeia',    name: '🎉 Laomedeia — នារីកំប្លែង/រហ័ស (Upbeat F)',          gender: 'Female', lang: 'km-KH' },
  { id: 'Achernar',     name: '🌸 Achernar — ស្រីទន់ភ្លន់ (Soft Female)',             gender: 'Female', lang: 'km-KH' },
  { id: 'Sulafat',      name: '💛 Sulafat — ស្រីកក់ក្តៅ (Warm Female)',              gender: 'Female', lang: 'km-KH' },
  { id: 'Achird',       name: '👦 Achird — ប្រុសរាក់ទាក់ (Friendly Male)',           gender: 'Male',   lang: 'km-KH' },
  { id: 'Sadachbia',    name: '😄 Sadachbia — ប្រុសសប្បាយ (Lively Male)',            gender: 'Male',   lang: 'km-KH' },
  { id: 'Algieba',      name: '😎 Algieba — ប្រុសរលូន (Smooth Male)',                gender: 'Male',   lang: 'km-KH' },
  { id: 'Iapetus',      name: '👨‍🏫 Iapetus — ប្រុសច្បាស់ (Clear Male)',           gender: 'Male',   lang: 'km-KH' },
  { id: 'Umbriel',      name: '🙂 Umbriel — ប្រុសធម្មជាតិ (Easy-going Male)',         gender: 'Male',   lang: 'km-KH' },
  { id: 'Rasalgethi',   name: '📖 Rasalgethi — អ្នកនិទានព័ត៌មាន (Informative M)',    gender: 'Male',   lang: 'km-KH' },
  { id: 'Alnilam',      name: '👹 Alnilam — យក្ស/ស្តេច (Deep Firm Male)',            gender: 'Male',   lang: 'km-KH' },
  { id: 'Schedar',      name: '🧘 Schedar — ព្រះសង្ឃ/ស្មើ (Even Calm Male)',          gender: 'Male',   lang: 'km-KH' },
  { id: 'Sadaltager',   name: '🦉 Sadaltager — ចំណេះដឹង/វៃឆ្លាត (Knowledgeable)',    gender: 'Male',   lang: 'km-KH' },
  { id: 'Pulcherrima',  name: '🎭 Pulcherrima — សំឡេងម៉ឺងម៉ាត់ (Forward)',           gender: 'Female', lang: 'km-KH' },
  { id: 'Zubenelgenubi', name: '🧢 Zubenelgenubi — ធម្មជាតិប្រចាំថ្ងៃ (Casual)',     gender: 'Male',   lang: 'km-KH' },
];

export class GeminiTTSService {
  constructor() {
    this.engine = 'gemini-ai-studio';
    this.voices = [...DEFAULT_GEMINI_VOICES];
    this.models = [];
    this.status = null;
    this.config = null;

    this.state = 'idle'; // 'idle' | 'loading' | 'playing' | 'paused'
    this.lastBlob = null;
    this.lastAudioUrl = null;
    this.lastAudioExt = 'wav';
    this.lastVoiceId = 'Aoede';
    this.audioEl = typeof Audio !== 'undefined' ? new Audio() : null;
    this.abortCtrl = null;
    this.listeners = new Set();

    if (this.audioEl) {
      this.audioEl.addEventListener('play', () => this._setState('playing'));
      this.audioEl.addEventListener('pause', () => {
        if (this.audioEl.currentTime > 0 && !this.audioEl.ended && this.state === 'playing') {
          this._setState('paused');
        }
      });
      this.audioEl.addEventListener('ended', () => this._setState('idle'));
      this.audioEl.addEventListener('error', () => this._setState('idle'));
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit(event, payload = {}) {
    for (const fn of this.listeners) {
      try { fn({ event, state: this.state, engine: this.engine, ...payload }); } catch (e) { console.error('[geminiTts]', e); }
    }
  }

  _setState(next) {
    this.state = next;
    this._emit('state');
  }

  async checkStatus() {
    try {
      const [sr, cr, vr] = await Promise.all([
        fetch('/api/gemini-tts/status'),
        fetch('/api/gemini-tts/config'),
        fetch('/api/gemini-tts/voices'),
      ]);
      if (sr.ok) this.status = await sr.json();
      if (cr.ok) this.config = await cr.json();
      if (vr.ok) {
        const j = await vr.json();
        if (Array.isArray(j.voices) && j.voices.length) this.voices = j.voices;
        if (Array.isArray(j.models) && j.models.length) this.models = j.models;
      }
      this._emit('status', { status: this.status, config: this.config });
      return this.status;
    } catch (e) {
      this.status = { online: false, ready: false, detail: e.message || 'Server unreachable' };
      this._emit('status', { status: this.status });
      return this.status;
    }
  }

  async saveConfig(patch = {}) {
    const r = await fetch('/api/gemini-tts/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    this.config = j.config;
    this.status = j.status;
    this._emit('status', { status: this.status, config: this.config });
    return j;
  }

  stop() {
    if (this.abortCtrl) { this.abortCtrl.abort(); this.abortCtrl = null; }
    if (this.audioEl) { this.audioEl.pause(); this.audioEl.currentTime = 0; }
    this._setState('idle');
  }

  async speak({ text, voice = 'Aoede', stylePrompt = '', model = 'auto', provider = '' }) {
    const clean = String(text || '').trim();
    if (!clean) {
      this._emit('error', { message: 'សូមវាយបញ្ចូលអត្ថបទជាមុនសិន!' });
      return;
    }
    this.stop();
    this.abortCtrl = new AbortController();
    this.lastVoiceId = voice;
    this._setState('loading');
    try {
      const payload = {
        text: clean,
        voice,
        stylePrompt,
        model,
        languageCode: /[\u1780-\u17FF]/.test(clean) ? 'km-KH' : 'en-US',
      };
      if (['auto', 'unlimited', 'gemini', 'voxcpm'].includes(provider)) payload.provider = provider;
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: this.abortCtrl.signal,
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || `Gemini TTS HTTP ${r.status}`);
      }
      const blob = await r.blob();
      if (this.lastAudioUrl) URL.revokeObjectURL(this.lastAudioUrl);
      this.lastBlob = blob;
      this.lastAudioUrl = URL.createObjectURL(blob);
      if (this.audioEl) {
        this.audioEl.src = this.lastAudioUrl;
        await this.audioEl.play();
      } else {
        this._setState('idle');
      }
    } catch (e) {
      if (e?.name !== 'AbortError') {
        this._emit('error', { message: e.message || String(e) });
      }
      this._setState('idle');
    } finally {
      this.abortCtrl = null;
    }
  }

  downloadLast(filename = '') {
    if (!this.lastBlob) return false;
    const a = document.createElement('a');
    a.href = this.lastAudioUrl || URL.createObjectURL(this.lastBlob);
    a.download = filename || `gemini-khmer-${this.lastVoiceId || 'voice'}.wav`;
    a.click();
    return true;
  }
}

