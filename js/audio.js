import { migrateBgmId, safeVibrate } from './config.js';

/* ==================== AUDIO: SFX + 4-TRACK PARLOUR BGM ==================== */
export class SoundEngine {
  constructor() { this.ctx = null; this.muted = false; }
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {}
  }
  tone(freq, type, dur, vol = 0.1, slide = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch {}
  }
  click() { this.tone(680, 'triangle', 0.04, 0.06, 860); }
  react() { this.tone(520, 'sine', 0.06, 0.07, 740); this.tone(780, 'triangle', 0.08, 0.06, 980, 0.045); }
  card() { this.tone(240, 'triangle', 0.055, 0.09, 110); safeVibrate(14); }
  pass() { this.tone(175, 'sine', 0.1, 0.08, 120); }
  stop8() { this.tone(440, 'sawtooth', 0.15, 0.08, 660); this.tone(554, 'triangle', 0.18, 0.08, 880, 0.05); safeVibrate(28); }
  rev() { this.tone(140, 'sawtooth', 0.34, 0.1, 520); this.tone(210, 'square', 0.32, 0.06, 720, 0.05); safeVibrate([25,30,45]); }
  snipe() { this.tone(880, 'square', 0.1, 0.08, 1760); this.tone(1174, 'triangle', 0.18, 0.09, 1760, 0.05); safeVibrate(30); }
  bankrupt() { this.tone(160, 'sawtooth', 0.32, 0.11, 60); safeVibrate([25,30,45]); }
  levelUp() {
    [587.33, 739.99, 880, 1174.66].forEach((n, i) => this.tone(n, 'triangle', 0.24, 0.11, null, i * 0.07));
    safeVibrate([20,25,40]);
  }
  championFanfare() {
    [523.25,659.25,783.99,1046.5].forEach((n, i) => this.tone(n, 'triangle', 0.32, 0.11, null, i * 0.08));
    this.tone(1046.5, 'sine', 0.55, 0.09, null, 0.38);
    safeVibrate([30,40,60]);
  }
}

export const sfx = new SoundEngine();

/* ==================== SNES / SPC700-STYLE 16-BIT MUSIC ENGINE ==================== */
export class ParlourMusicEngine {
  constructor() {
    this.ctx = null; this.master = null; this.comp = null; this.warmLp = null;
    this.echoSend = null; this.echoDelay = null; this.echoLp = null; this.echoFb = null; this.echoWet = null;
    this.noiseBuf = null; this.waves = {};
    this.enabled = true; this.running = false; this.timerId = null;
    this.step = 0; this.track = 'saloon'; this.volume = 0.6;

    // Helper: MIDI note number -> Hz
    const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
    this.m2f = m2f;

    // 4 Relaxed, Spacious 8-Bar (64 eighth-note steps) SNES Compositions
    // Bars 0-3 = A section, Bars 4-7 = B section
    this.songs = {
      // 1. OLD SALOON — 92 BPM Laid-Back Late-Night Saloon Parlor Stroll in C Major
      saloon: {
        bpm: 92, swing: 0.60,
        // C - A7 - D7 - G7 | C - F - C/G - G7
        chords: [
          { root:48, fifth:55, triad:[60,64,67] },       // C
          { root:45, fifth:52, triad:[57,61,64,67] },    // A7
          { root:50, fifth:57, triad:[62,66,69,72] },    // D7
          { root:43, fifth:50, triad:[59,62,65,67] },    // G7
          { root:48, fifth:55, triad:[60,64,67,72] },    // C
          { root:41, fifth:48, triad:[57,60,65,69] },    // F
          { root:43, fifth:48, triad:[60,64,67] },       // C/G
          { root:43, fifth:50, triad:[59,62,65,67] }     // G7
        ],
        // 64 steps (8 steps per bar): [midi, durSteps] or 0 — lyrical with generous breathing room
        melody: [
          // Bar 0 (C)
          [72,2],0,[76,2],[79,2],0,[76,1],
          // Bar 1 (A7)
          [73,3],0,0,[69,2],0,[73,1],
          // Bar 2 (D7)
          [74,2],0,[78,2],[81,2],0,[78,1],
          // Bar 3 (G7)
          [79,3],0,0,[74,2],0,0,
          // Bar 4 (C — gentle B section lift)
          [84,2],0,[79,2],[76,2],0,[79,1],
          // Bar 5 (F)
          [81,3],0,0,[77,2],0,[72,1],
          // Bar 6 (C/G)
          [76,2],0,[79,2],[76,3],0,0,
          // Bar 7 (G7 turnaround)
          [74,2],0,[71,2],[74,2],0,0
        ],
        // Delicate sparse banjo plucks in bars 4-7
        banjo: [
          0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0, 0,0,0,0,0,0,0,0,
          0,0,[72,1],0,0,0,[76,1],0,
          0,0,[69,1],0,0,0,[72,1],0,
          0,0,[67,1],0,0,0,[72,1],0,
          0,0,[67,1],0,0,0,[71,1],0
        ]
      },

      // 2. VELVET LOUNGE — 78 BPM Silky Midnight Cocktail Jazz in F Major / D Minor
      lounge: {
        bpm: 78, swing: 0.63,
        // Gm9 - C13 - Fmaj9 - Dm9 | Gm9 - C7b9 - Am7 - D7alt
        chords: [
          { walk:[43,46,50,49], pad:[58,62,65,69] },     // Gm9
          { walk:[48,52,55,54], pad:[58,62,64,69] },     // C13
          { walk:[41,45,48,50], pad:[57,60,64,67] },     // Fmaj9
          { walk:[50,48,45,44], pad:[57,60,64,69] },     // Dm9
          { walk:[43,46,50,53], pad:[58,62,65,69] },     // Gm9
          { walk:[48,52,55,58], pad:[58,61,64,67] },     // C7b9
          { walk:[45,48,52,51], pad:[55,60,64,67] },     // Am7
          { walk:[50,54,57,56], pad:[60,63,66,69] }      // D7alt
        ],
        melody: [
          // Bar 0 (Gm9)
          0,0,[70,2],[74,3],0,0,0,
          // Bar 1 (C13)
          0,[69,3],0,0,[64,2],0,0,0,
          // Bar 2 (Fmaj9)
          0,0,[67,2],[69,3],0,0,[72,1],
          // Bar 3 (Dm9)
          [72,3],0,0,[69,2],0,0,0,0,
          // Bar 4 (Gm9 — B section)
          0,[74,2],0,[77,3],0,0,0,
          // Bar 5 (C7b9)
          0,[73,2],0,[70,2],[67,2],0,0,0,
          // Bar 6 (Am7)
          0,0,[72,2],[76,3],0,0,0,
          // Bar 7 (D7alt)
          0,[69,2],0,[72,2],[74,3],0,0,0
        ]
      },

      // 3. NEON PARLOUR — 94 BPM Smooth Persona-Style Acid-Jazz Lounge Funk in E Minor
      funk: {
        bpm: 94, swing: 0.55,
        // Em9 - A13 - Cmaj7 - B7#9
        chords: [
          { bass:[40,0,0,52, 43,0,45,0], stab:[62,66,67,71] }, // Em9
          { bass:[45,0,0,57, 48,0,50,0], stab:[64,67,69,73] }, // A13
          { bass:[48,0,0,60, 52,0,55,0], stab:[64,67,71,74] }, // Cmaj7
          { bass:[47,0,0,59, 50,0,54,0], stab:[63,66,69,74] }, // B7#9
          { bass:[40,0,0,52, 43,0,47,0], stab:[62,66,67,71] }, // Em9
          { bass:[45,0,0,57, 52,0,50,0], stab:[64,67,69,73] }, // A13
          { bass:[48,0,0,55, 57,0,55,0], stab:[64,67,71,74] }, // Cmaj7
          { bass:[47,0,0,54, 57,0,50,0], stab:[63,66,69,74] }  // B7#9
        ],
        melody: [
          // Bar 0 (Em9)
          [76,2],0,[74,1],[71,2],0,[74,2],0,
          // Bar 1 (A13)
          [79,3],0,0,[76,2],0,[73,2],0,
          // Bar 2 (Cmaj7)
          [76,2],0,[79,2],[83,2],0,0,0,
          // Bar 3 (B7#9)
          0,[75,2],[78,3],0,0,[71,2],0,
          // Bar 4 (Em9 — smooth B hook)
          [83,2],0,[79,2],[76,2],0,0,0,
          // Bar 5 (A13)
          [81,2],0,[79,2],[76,3],0,0,0,
          // Bar 6 (Cmaj7)
          0,[79,2],[83,2],[79,2],0,[76,1],0,
          // Bar 7 (B7#9)
          [78,3],0,0,[75,2],0,[74,2],0
        ]
      },

      // 4. GRAND SHOWDOWN — 98 BPM Dignified Aristocratic Parlor Duel in D Minor
      showdown: {
        bpm: 98, swing: 0.50,
        // Dm - C - Bb - A7 | Gm - Dm - E7 - A7
        chords: [
          { root:38, arp:[62,65,69,74,69,65,62,65], pad:[50,57,62,65] }, // Dm
          { root:36, arp:[60,64,67,72,67,64,60,64], pad:[48,55,60,64] }, // C
          { root:34, arp:[58,62,65,70,65,62,58,62], pad:[46,53,58,62] }, // Bb
          { root:33, arp:[57,61,64,69,64,61,57,61], pad:[45,52,57,61] }, // A7
          { root:43, arp:[67,70,74,79,74,70,67,70], pad:[55,58,62,67] }, // Gm
          { root:38, arp:[62,65,69,74,69,65,62,65], pad:[50,57,62,65] }, // Dm
          { root:40, arp:[64,68,71,76,71,68,64,68], pad:[52,56,59,64] }, // E7
          { root:33, arp:[57,61,64,69,73,69,64,61], pad:[45,52,57,61] }  // A7
        ],
        melody: [
          // Bar 0 (Dm)
          [74,4],0,0,0,[76,2],[77,2],0,
          // Bar 1 (C)
          [72,4],0,0,0,[74,2],[76,2],0,
          // Bar 2 (Bb)
          [70,4],0,0,0,[72,2],[74,2],0,
          // Bar 3 (A7)
          [69,3],0,0,[73,3],0,0,0,0,
          // Bar 4 (Gm — B section)
          [79,4],0,0,0,[77,2],[74,2],0,
          // Bar 5 (Dm)
          [77,4],0,0,0,[76,2],[74,2],0,
          // Bar 6 (E7)
          [76,3],0,0,[80,3],0,0,0,0,
          // Bar 7 (A7)
          [81,3],0,0,[76,3],0,0,0,0
        ]
      },

      // 5. MIDNIGHT CHIPTUNE NOIR (Founder Exclusive) — 96 BPM Moody Detective Lounge in A Minor
      noir_detective: {
        bpm: 96, swing: 0.56,
        // Am9 - Am(maj7) - Fmaj7 - E7b9 | Dm9 - Bm7b5 - E7#9 - Am9
        chords: [
          { walk:[45,48,50,51], pad:[57,60,64,71] }, // Am9
          { walk:[52,50,48,47], pad:[57,60,63,68] }, // Am(maj7) / chromatic noir tension
          { walk:[41,45,48,47], pad:[57,60,64,65] }, // Fmaj7
          { walk:[40,44,47,52], pad:[56,59,62,65] }, // E7b9
          { walk:[50,53,57,55], pad:[60,64,65,69] }, // Dm9
          { walk:[47,50,53,52], pad:[57,59,62,65] }, // Bm7b5
          { walk:[40,44,47,46], pad:[56,59,62,67] }, // E7#9
          { walk:[45,48,52,47], pad:[57,60,64,71] }  // Am9 turnaround
        ],
        melody: [
          // Bar 0 (Am9 — iconic noir motif)
          [69,3],0,0,[72,1],[76,2],0,[75,2],0,
          // Bar 1 (Am(maj7))
          [72,3],0,0,[69,1],[68,3],0,0,0,
          // Bar 2 (Fmaj7)
          [69,2],0,[72,1],[77,2],0,[76,2],[72,1],0,
          // Bar 3 (E7b9)
          [71,3],0,0,[68,1],[76,3],0,0,0,
          // Bar 4 (Dm9 — smoky B-section climb)
          [77,2],0,[76,1],[74,2],0,[72,2],[69,1],0,
          // Bar 5 (Bm7b5)
          [74,3],0,0,[71,1],[69,3],0,0,0,
          // Bar 6 (E7#9)
          0,[71,2],[74,1],[75,2],0,[76,2],[79,1],0,
          // Bar 7 (Am9 resolve)
          [76,4],0,0,0,[72,2],[71,2],0,0
        ]
      }
    };
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v)));
    if (this.master && this.ctx) {
      try { this.master.gain.setTargetAtTime(this.volume * 0.28, this.ctx.currentTime, 0.03); }
      catch { this.master.gain.value = this.volume * 0.28; }
    }
  }

  setTrack(id) {
    const next = migrateBgmId(id);
    const wasRunning = this.running;
    this.stop();
    this.track = next;
    this.step = 0;
    if (wasRunning && this.enabled) this.start();
  }

  initAudio() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.ctx = new AC();

        // SPC700 Warm Lowpass (3200 Hz silky warmth) -> DynamicsCompressor -> MasterGain
        this.warmLp = this.ctx.createBiquadFilter();
        this.warmLp.type = 'lowpass';
        this.warmLp.frequency.value = 3200;
        this.warmLp.Q.value = 0.5;

        this.comp = this.ctx.createDynamicsCompressor();
        this.comp.threshold.value = -14;
        this.comp.ratio.value = 4;
        this.comp.knee.value = 12;
        this.comp.attack.value = 0.004;
        this.comp.release.value = 0.15;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.volume * 0.28;

        this.warmLp.connect(this.comp);
        this.comp.connect(this.master);
        this.master.connect(this.ctx.destination);

        // Parallel SNES Echo Bus: echoSend -> Delay(0.24s) -> LP(1750Hz) -> fb(0.28) + echoWet(0.24) -> comp
        this.echoSend = this.ctx.createGain();
        this.echoSend.gain.value = 1.0;
        this.echoDelay = this.ctx.createDelay(0.5);
        this.echoDelay.delayTime.value = 0.24;
        this.echoLp = this.ctx.createBiquadFilter();
        this.echoLp.type = 'lowpass';
        this.echoLp.frequency.value = 1750;
        this.echoFb = this.ctx.createGain();
        this.echoFb.gain.value = 0.28;
        this.echoWet = this.ctx.createGain();
        this.echoWet.gain.value = 0.24;

        this.echoSend.connect(this.echoDelay);
        this.echoDelay.connect(this.echoLp);
        this.echoLp.connect(this.echoFb);
        this.echoFb.connect(this.echoDelay);
        this.echoLp.connect(this.echoWet);
        this.echoWet.connect(this.comp);

        // Noise buffer for 16-bit percussion
        const len = Math.floor(this.ctx.sampleRate * 0.25);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

        // Custom PeriodicWave harmonic tables (smooth studio-sampled SPC700 rolloff)
        const mkWave = (harms) => {
          const real = new Float32Array(harms.length + 1);
          const imag = new Float32Array(harms.length + 1);
          for (let i = 0; i < harms.length; i++) imag[i + 1] = harms[i];
          return this.ctx.createPeriodicWave(real, imag, { disableNormalization: false });
        };
        this.waves = {
          piano:  mkWave([1.0, 0.48, 0.24, 0.14, 0.08, 0.04, 0.02]),
          rhodes: mkWave([1.0, 0.20, 0.09, 0.03, 0.05, 0.015]),
          brass:  mkWave([1.0, 0.72, 0.50, 0.34, 0.22, 0.12, 0.06]),
          sax:    mkWave([1.0, 0.54, 0.34, 0.12, 0.14, 0.04, 0.02]),
          violin: mkWave([1.0, 0.64, 0.38, 0.24, 0.15, 0.09, 0.04]),
          harpsi: mkWave([0.90, 0.58, 0.42, 0.30, 0.20, 0.12, 0.06])
        };
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    } catch { return false; }
  }

  // 1. Honky-Tonk Tack Piano (dual detuned ±5 cents, warm soft attack)
  tackPiano(freq, t, dur, vel = 0.16) {
    if (!this.ctx || !this.warmLp) return;
    try {
      const g = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(3000, freq * 6), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(750, freq * 2.0), t + dur);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.014);
      g.gain.exponentialRampToValueAtTime(vel * 0.45, t + Math.min(0.18, dur * 0.5));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);

      lp.connect(g);
      g.connect(this.warmLp);
      g.connect(this.echoSend);

      [-5, 5].forEach(cents => {
        const o = this.ctx.createOscillator();
        o.setPeriodicWave(this.waves.piano);
        o.frequency.setValueAtTime(freq, t);
        o.detune.setValueAtTime(cents, t);
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.08);
      });
    } catch {}
  }

  // 2. Warm SNES Rhodes Electric Piano
  snesRhodes(freq, t, dur, vel = 0.12) {
    if (!this.ctx || !this.warmLp) return;
    try {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.022);
      g.gain.exponentialRampToValueAtTime(vel * 0.58, t + Math.min(0.26, dur * 0.55));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);

      g.connect(this.warmLp);
      g.connect(this.echoSend);

      const o = this.ctx.createOscillator();
      o.setPeriodicWave(this.waves.rhodes);
      o.frequency.setValueAtTime(freq, t);
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.12);

      // Delicate low-level tine bell overtone on attack
      const tine = this.ctx.createOscillator(), tg = this.ctx.createGain();
      tine.type = 'sine';
      tine.frequency.setValueAtTime(freq * 4, t);
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(vel * 0.14, t + 0.008);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      tine.connect(tg);
      tg.connect(this.warmLp);
      tine.start(t);
      tine.stop(t + 0.1);
    } catch {}
  }

  // 3. Expressive 16-Bit Lead (sax / brass / violin / banjo + delayed 5.5Hz vibrato)
  snesLead(freq, t, dur, vel = 0.16, timbre = 'sax') {
    if (!this.ctx || !this.warmLp) return;
    try {
      const g = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      const o = this.ctx.createOscillator();

      if (timbre === 'brass') {
        o.setPeriodicWave(this.waves.brass);
        lp.frequency.setValueAtTime(freq * 1.9, t);
        lp.frequency.linearRampToValueAtTime(Math.min(2800, freq * 4.5), t + 0.06);
        lp.frequency.exponentialRampToValueAtTime(Math.max(950, freq * 2.5), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vel, t + 0.042);
        g.gain.setValueAtTime(vel * 0.84, t + Math.max(0.06, dur - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.07);
      } else if (timbre === 'violin') {
        o.setPeriodicWave(this.waves.violin);
        lp.frequency.setValueAtTime(Math.min(3000, freq * 4.2), t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vel, t + 0.07);
        g.gain.setValueAtTime(vel * 0.88, t + Math.max(0.09, dur - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.09);
      } else if (timbre === 'banjo') {
        o.setPeriodicWave(this.waves.harpsi);
        lp.frequency.setValueAtTime(Math.min(2800, freq * 5.2), t);
        lp.frequency.exponentialRampToValueAtTime(Math.max(750, freq * 1.8), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vel, t + 0.009);
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(dur, 0.24));
      } else {
        // Warm Breathy SNES Sax
        o.setPeriodicWave(this.waves.sax);
        lp.frequency.setValueAtTime(freq * 2.0, t);
        lp.frequency.linearRampToValueAtTime(Math.min(2600, freq * 3.8), t + 0.075);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vel, t + 0.045);
        g.gain.setValueAtTime(vel * 0.84, t + Math.max(0.065, dur - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.09);
      }

      o.frequency.setValueAtTime(freq, t);

      // Delayed 5.5 Hz vibrato on sustained notes
      if (timbre !== 'banjo' && dur >= 0.26) {
        const lfo = this.ctx.createOscillator(), lfoG = this.ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(5.5, t);
        lfoG.gain.setValueAtTime(0.0001, t);
        lfoG.gain.setValueAtTime(0.0001, t + 0.16);
        lfoG.gain.linearRampToValueAtTime(freq * 0.009, t + 0.32);
        lfo.connect(lfoG);
        lfoG.connect(o.frequency);
        lfo.start(t);
        lfo.stop(t + dur + 0.09);
      }

      o.connect(lp);
      lp.connect(g);
      g.connect(this.warmLp);
      g.connect(this.echoSend);
      o.start(t);
      o.stop(t + dur + 0.11);
    } catch {}
  }

  // 4. Deep, Round 16-Bit Bass (stride / upright / fingered funk slap / orchestral)
  snesBass(freq, t, dur, vel = 0.25, style = 'upright') {
    if (!this.ctx || !this.warmLp) return;
    try {
      const o = this.ctx.createOscillator(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      lp.type = 'lowpass';
      if (style === 'slap') {
        // Smooth fingered funk bass (warm, no harsh sawtooth buzz)
        o.setPeriodicWave(this.waves.piano);
        lp.frequency.setValueAtTime(1150, t);
        lp.frequency.exponentialRampToValueAtTime(280, t + Math.min(0.18, dur));
        lp.Q.value = 1.6;
      } else if (style === 'orchestral') {
        o.setPeriodicWave(this.waves.violin);
        lp.frequency.setValueAtTime(760, t);
        lp.frequency.exponentialRampToValueAtTime(300, t + dur);
      } else if (style === 'stride') {
        o.setPeriodicWave(this.waves.piano);
        lp.frequency.setValueAtTime(980, t);
        lp.frequency.exponentialRampToValueAtTime(340, t + dur);
      } else {
        // Upright walking bass
        o.type = 'triangle';
        lp.frequency.setValueAtTime(860, t);
        lp.frequency.exponentialRampToValueAtTime(280, t + Math.min(0.2, dur));
      }

      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.014);
      g.gain.exponentialRampToValueAtTime(vel * 0.48, t + Math.min(0.2, dur * 0.55));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);

      o.connect(lp);
      lp.connect(g);
      g.connect(this.warmLp);
      o.start(t);
      o.stop(t + dur + 0.07);
    } catch {}
  }

  // 5. Lush Detuned SNES String / Pad Ensemble
  snesStrings(freqs, t, dur, vel = 0.085) {
    if (!this.ctx || !this.warmLp) return;
    try {
      const g = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1900, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + Math.min(0.32, dur * 0.36));
      g.gain.setValueAtTime(vel * 0.85, t + Math.max(0.34, dur - 0.16));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.16);

      lp.connect(g);
      g.connect(this.warmLp);
      g.connect(this.echoSend);

      freqs.forEach((fr, idx) => {
        const o = this.ctx.createOscillator();
        o.setPeriodicWave(this.waves.violin);
        o.frequency.setValueAtTime(fr, t);
        o.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, t);
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.18);
      });
    } catch {}
  }

  // 6. Mellow Harp-Harpsichord Hybrid / Subtle Clavinet Pluck
  snesHarpsi(freq, t, dur, vel = 0.08) {
    if (!this.ctx || !this.warmLp) return;
    try {
      const o = this.ctx.createOscillator(), lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      o.setPeriodicWave(this.waves.harpsi);
      o.frequency.setValueAtTime(freq, t);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.min(2700, freq * 5.2), t);
      lp.frequency.exponentialRampToValueAtTime(Math.max(800, freq * 2.0), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vel, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);

      o.connect(lp);
      lp.connect(g);
      g.connect(this.warmLp);
      g.connect(this.echoSend);
      o.start(t);
      o.stop(t + dur + 0.07);
    } catch {}
  }

  // 7. Pillowy, Low-Key 16-Bit Percussion (kick, snare, hat, openHat, brush, wood, timpani)
  snesDrum(type, t, vel = 0.16) {
    if (!this.ctx || !this.warmLp) return;
    try {
      if (type === 'kick') {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(115, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
        g.gain.setValueAtTime(vel, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        o.connect(g); g.connect(this.warmLp);
        o.start(t); o.stop(t + 0.16);
      } else if (type === 'snare') {
        const o = this.ctx.createOscillator(), og = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(165, t);
        o.frequency.exponentialRampToValueAtTime(88, t + 0.07);
        og.gain.setValueAtTime(vel * 0.35, t);
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        o.connect(og); og.connect(this.warmLp);
        o.start(t); o.stop(t + 0.11);

        if (this.noiseBuf) {
          const ns = this.ctx.createBufferSource(), bp = this.ctx.createBiquadFilter(), ng = this.ctx.createGain();
          ns.buffer = this.noiseBuf;
          bp.type = 'bandpass'; bp.frequency.value = 1350; bp.Q.value = 0.8;
          ng.gain.setValueAtTime(vel * 0.52, t);
          ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
          ns.connect(bp); bp.connect(ng); ng.connect(this.warmLp);
          ns.start(t); ns.stop(t + 0.13);
        }
      } else if (type === 'hat' || type === 'openHat' || type === 'brush') {
        if (!this.noiseBuf) return;
        const ns = this.ctx.createBufferSource(), hp = this.ctx.createBiquadFilter(), lp = this.ctx.createBiquadFilter(), ng = this.ctx.createGain();
        ns.buffer = this.noiseBuf;
        hp.type = 'highpass';
        hp.frequency.value = type === 'brush' ? 2400 : 3800;
        lp.type = 'lowpass';
        lp.frequency.value = 6200;
        const dur = type === 'openHat' ? 0.15 : (type === 'brush' ? 0.10 : 0.04);
        ng.gain.setValueAtTime(vel * (type === 'brush' ? 0.28 : 0.30), t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        ns.connect(hp); hp.connect(lp); lp.connect(ng); ng.connect(this.warmLp);
        ns.start(t); ns.stop(t + dur + 0.02);
      } else if (type === 'wood') {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(680, t);
        o.frequency.exponentialRampToValueAtTime(480, t + 0.045);
        g.gain.setValueAtTime(vel * 0.42, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        o.connect(g); g.connect(this.warmLp);
        o.start(t); o.stop(t + 0.07);
      } else if (type === 'timpani') {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(98, t);
        o.frequency.exponentialRampToValueAtTime(62, t + 0.32);
        g.gain.setValueAtTime(vel * 0.72, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        o.connect(g); g.connect(this.warmLp); g.connect(this.echoSend);
        o.start(t); o.stop(t + 0.4);
      }
    } catch {}
  }

  tick() {
    if (!this.running || !this.enabled || !this.ctx) return;
    const song = this.songs[this.track] || this.songs.saloon;
    const now = this.ctx.currentTime + 0.035;
    const beat = 60 / song.bpm;
    const eighth = beat * 0.5;
    const s = this.step % 64;
    const barIdx = Math.floor(s / 8);
    const sub = s % 8;
    const chord = song.chords[barIdx];

    if (this.track === 'saloon') {
      // Gentle oom-pah stride bass on beats 1 & 3, soft offbeat chords on beats 2 & 4
      if (sub === 0) this.snesBass(this.m2f(chord.root), now, beat * 0.88, 0.24, 'stride');
      if (sub === 4) this.snesBass(this.m2f(chord.fifth), now, beat * 0.88, 0.21, 'stride');
      if (sub === 2 || sub === 6) {
        chord.triad.forEach(n => this.tackPiano(this.m2f(n), now, beat * 0.48, 0.065));
      }
      // Lyrical ragtime tack-piano lead
      const mel = song.melody[s];
      if (mel) this.tackPiano(this.m2f(mel[0]), now, eighth * mel[1] * 0.94, 0.15);
      // Delicate sparse banjo plucks in bars 4-7
      const bj = song.banjo[s];
      if (bj) this.snesLead(this.m2f(bj[0]), now, eighth * 0.85, 0.08, 'banjo');
      // Understated brush & soft-woodblock pulse on beats 2 & 4
      if (sub === 2 || sub === 6) {
        this.snesDrum('brush', now, 0.12);
        this.snesDrum('wood', now, 0.09);
      }
    } else if (this.track === 'lounge') {
      // Walking upright bass on every quarter beat
      if (sub % 2 === 0) this.snesBass(this.m2f(chord.walk[sub / 2]), now, beat * 0.94, 0.25, 'upright');
      // Warm Rhodes jazz-9th voicings on beat 1 and syncopated "and" of 2
      if (sub === 0 || sub === 3) {
        chord.pad.forEach(n => this.snesRhodes(this.m2f(n), now, beat * (sub === 0 ? 1.6 : 2.2), 0.08));
      }
      // Sparse breathy vibrato sax phrases
      const mel = song.melody[s];
      if (mel) this.snesLead(this.m2f(mel[0]), now, eighth * mel[1] * 0.96, 0.14, 'sax');
      // Whisper-soft jazz brushes
      if (sub === 0 || sub === 2 || sub === 4 || sub === 6) this.snesDrum('brush', now, sub % 4 === 0 ? 0.13 : 0.10);
    } else if (this.track === 'funk') {
      // Warm fingered funk bassline
      const bn = chord.bass[sub];
      if (bn) this.snesBass(this.m2f(bn), now, eighth * 0.9, 0.24, 'slap');
      // Mellow muted-brass / Rhodes stabs
      if (sub === 0 || sub === 3) {
        chord.stab.forEach(n => this.snesRhodes(this.m2f(n), now, eighth * 1.4, 0.06));
      }
      // Subtle clavinet touches
      if (sub === 2 || sub === 6) {
        this.snesHarpsi(this.m2f(chord.stab[sub % chord.stab.length]), now, eighth * 0.72, 0.07);
      }
      // Relaxed melodic hook with rests
      const mel = song.melody[s];
      if (mel) this.snesLead(this.m2f(mel[0]), now, eighth * mel[1] * 0.92, 0.13, 'brass');
      // Soft, tight pocket groove
      if (sub === 0 || sub === 4) this.snesDrum('kick', now, 0.17);
      if (sub === 2 || sub === 6) this.snesDrum('snare', now, 0.11);
      if (sub % 2 === 0) this.snesDrum('hat', now, 0.09);
    } else if (this.track === 'noir_detective') {
      // MIDNIGHT CHIPTUNE NOIR — Smoky SNES detective lounge with echo & walking bass
      if (sub % 2 === 0) this.snesBass(this.m2f(chord.walk[sub / 2]), now, beat * 0.92, 0.25, 'upright');
      // Rainy noir Rhodes chord swells on beat 1 and beat 3
      if (sub === 0 || sub === 4) {
        chord.pad.forEach(n => this.snesRhodes(this.m2f(n), now, beat * (sub === 0 ? 1.85 : 1.65), 0.072));
      }
      // Delicate chiptune harpsichord pulse on offbeats of bars 4-7
      if (barIdx >= 4 && (sub === 2 || sub === 6)) {
        this.snesHarpsi(this.m2f(chord.pad[sub === 2 ? 1 : 2] + 12), now, eighth * 0.75, 0.045);
      }
      // Smoky muted brass in A-section (bars 0-3), breathy sax in B-section (bars 4-7)
      const mel = song.melody[s];
      if (mel) this.snesLead(this.m2f(mel[0]), now, eighth * mel[1] * 0.96, 0.145, barIdx < 4 ? 'brass' : 'sax');
      // Subtle detective groove: soft kick on 1, brushed ride pulse, crisp rim click on 4
      if (sub === 0) this.snesDrum('kick', now, 0.13);
      if (sub === 2 || sub === 6) this.snesDrum('brush', now, 0.11);
      if (sub === 6) this.snesDrum('wood', now, 0.07);
      if (sub === 4) this.snesDrum('hat', now, 0.065);
    } else {
      // GRAND SHOWDOWN — Dignified aristocratic parlor duel
      const arpNote = chord.arp[sub];
      if (arpNote) this.snesHarpsi(this.m2f(arpNote), now, eighth * 0.9, 0.075);
      // Sweeping velvet string pad on bar downbeat
      if (sub === 0) this.snesStrings(chord.pad.map(this.m2f), now, beat * 3.9, 0.085);
      // Resonant cello / bass
      if (sub === 0 || sub === 4) {
        this.snesBass(this.m2f(chord.root + (sub === 4 ? 7 : 0)), now, beat * 1.6, 0.24, 'orchestral');
      }
      // Soft distant timpani on bar downbeats only (no noisy snare)
      if (sub === 0) this.snesDrum('timpani', now, 0.15);
      // Graceful violin lead, switching to warm mellow brass in bars 4-7
      const mel = song.melody[s];
      if (mel) this.snesLead(this.m2f(mel[0]), now, eighth * mel[1] * 0.96, 0.15, barIdx >= 4 ? 'brass' : 'violin');
    }

    const ratio = sub % 2 === 0 ? song.swing : (1 - song.swing);
    this.step = (this.step + 1) % 64;
    this.timerId = setTimeout(() => this.tick(), Math.round(beat * ratio * 1000));
  }

  start() {
    if (!this.enabled || this.running) return;
    if (!this.initAudio()) return;
    this.setVolume(this.volume);
    this.running = true;
    this.tick();
  }
  stop() {
    this.running = false;
    if (this.timerId) { clearTimeout(this.timerId); this.timerId = null; }
  }
  setEnabled(on) { this.enabled = !!on; if (this.enabled) this.start(); else this.stop(); }
  pauseForBackground() {
    this.running = false;
    if (this.timerId) { clearTimeout(this.timerId); this.timerId = null; }
    try { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); } catch {}
    try { if (sfx && sfx.ctx && sfx.ctx.state === 'running') sfx.ctx.suspend().catch(() => {}); } catch {}
  }
  resumeFromBackground() {
    if (!this.enabled || document.hidden) return;
    try { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); } catch {}
    try { if (sfx && sfx.ctx && sfx.ctx.state === 'suspended') sfx.ctx.resume().catch(() => {}); } catch {}
    if (!this.running && this.ctx) { this.running = true; this.tick(); }
  }
}

export const music = new ParlourMusicEngine();
