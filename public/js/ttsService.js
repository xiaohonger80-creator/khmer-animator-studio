// VoxCPM2-Khmer Online Cloud GPU Pool Service (Web + Python Desktop App).
// Zero Gemini TTS / Edge TTS / Hugging Face ZeroGPU Demo — 100% VoxCPM2-Khmer Cloud GPU!

export const DEFAULT_VOXCPM_MODELS = [
  { id: 'sumnim/VoxCPM2-Khmer', label: 'sumnim/VoxCPM2-Khmer (2B · 48kHz)' },
  { id: 'ravuthz/VoxCPM2-khmer', label: 'ravuthz/VoxCPM2-khmer (2B · 48kHz)' },
  { id: 'openbmb/VoxCPM2', label: 'openbmb/VoxCPM2 Official (2B · 48kHz)' },
  { id: 'nphearum/VoxCPM2-Flash', label: 'nphearum/VoxCPM2-Flash (Fast · 4 steps)' },
  { id: 'muyleanging/VoxPocket-TTS-Khmer', label: 'muyleanging/VoxPocket-TTS-Khmer (0.8B · 44.1kHz)' },
  { id: 'INGMUYLEANG/VoxPocket-v5', label: 'INGMUYLEANG/VoxPocket-v5 (0.8B · 44.1kHz)' },
];

export const DEFAULT_GEMINI_VOICES = [
  { id: '__design__', name: '✨ Voice Design (1 AI Voice · Auto-Locked)', isDesign: true },
];

export class VoxCpmTTSService {
  constructor() {
    this.engine = 'voxcpm2-khmer-cloud';
    this.voices = [...DEFAULT_GEMINI_VOICES];
    this.models = [...DEFAULT_VOXCPM_MODELS];
    this.tunes = [];
    this.status = null;
    this.config = null;

    this.state = 'idle'; // 'idle' | 'loading' | 'playing' | 'paused'
    this.lastBlob = null;
    this.lastAudioUrl = null;
    this.lastVoiceId = '__design__';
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
      try { fn({ event, state: this.state, engine: this.engine, ...payload }); } catch (e) { console.error('[voxcpm]', e); }
    }
  }

  _setState(next) {
    this.state = next;
    this._emit('state');
  }

  async checkStatus() {
    try {
      const [sr, cr, vr] = await Promise.all([
        fetch('/api/voxcpm/status', { cache: 'no-store' }),
        fetch('/api/voxcpm/config', { cache: 'no-store' }),
        fetch('/api/voxcpm/voices', { cache: 'no-store' }),
      ]);
      if (sr.ok) this.status = await sr.json();
      if (cr.ok) this.config = await cr.json();
      if (vr.ok) {
        const j = await vr.json();
        if (Array.isArray(j.voices) && j.voices.length) this.voices = j.voices;
        if (Array.isArray(j.models) && j.models.length) this.models = j.models;
        if (Array.isArray(j.tunes) && j.tunes.length) this.tunes = j.tunes;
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
    const r = await fetch('/api/voxcpm/config', {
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

  async testEndpoint(ep) {
    const r = await fetch('/api/voxcpm/pool/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ep),
    });
    return r.json();
  }

  async testAllEndpoints() {
    const r = await fetch('/api/voxcpm/pool/test-all', { method: 'POST' });
    const j = await r.json();
    if (j?.status) this.status = j.status;
    this._emit('status', { status: this.status, config: this.config });
    return j;
  }

  async uploadVoiceProfile({ name, refText, file, denoise = true }) {
    const buf = new Uint8Array(await file.arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    const r = await fetch('/api/voxcpm/voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        refText,
        filename: file.name || 'ref.wav',
        audio_b64: btoa(bin),
        denoise,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
    await this.checkStatus();
    return j.profile;
  }

  async deleteVoiceProfile(id) {
    const r = await fetch(`/api/voxcpm/voices/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!r.ok) throw new Error('Delete failed');
    await this.checkStatus();
  }

  stop() {
    if (this.abortCtrl) { this.abortCtrl.abort(); this.abortCtrl = null; }
    if (this.audioEl) { this.audioEl.pause(); this.audioEl.currentTime = 0; }
    this._setState('idle');
  }

  async speak({ text, voiceId = '__design__', cloneMode = 'reference', tune = 'normal', mastering = 'studio_clean', useStyleTag = true, cleanRefNoise = true, style = '', steps = 12, cfgValue = 2.0 }) {
    const clean = String(text || '').trim();
    if (!clean) {
      this._emit('error', { message: 'សូមវាយបញ្ចូលអត្ថបទជាមុនសិន!' });
      return;
    }
    this.stop();
    this.abortCtrl = new AbortController();
    this.lastVoiceId = voiceId;
    this._setState('loading');
    try {
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          voiceId,
          voice: voiceId,
          cloneMode,
          tune,
          mastering,
          useStyleTag,
          cleanRefNoise,
          style,
          steps,
          cfgValue,
          useCache: false,
        }),
        signal: this.abortCtrl.signal,
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j.error || `VoxCPM2-Khmer HTTP ${r.status}`);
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
      this._emit('done', { endpoint: decodeURIComponent(r.headers.get('X-VoxCPM-Endpoint') || '') });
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
    a.download = filename || `voxcpm2-khmer-${this.lastVoiceId || 'voice'}.wav`;
    a.click();
    return true;
  }
}

export { VoxCpmTTSService as GeminiTTSService };
