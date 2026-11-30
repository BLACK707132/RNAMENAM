interface MotorAcousticProfile {
  statorType: OscillatorType;
  statorMinHz: number;
  statorMaxHz: number;
  lpMinHz: number;
  lpMaxHz: number;
  whineType: OscillatorType;
  whineMinHz: number;
  whineMaxHz: number;
  statorGain: number;
  whineGain: number;
  chainGain: number;
  chainHz: number;
  stockDual: boolean;
  isMidDrive?: boolean;
}

const MOTOR_PROFILES: Record<string, MotorAcousticProfile> = {
  // Light Urban Hub (clean, smooth sinusoidal brushless purr)
  c3: {
    statorType: 'sine',
    statorMinHz: 62,
    statorMaxHz: 215,
    lpMinHz: 210,
    lpMaxHz: 640,
    whineType: 'triangle',
    whineMinHz: 185,
    whineMaxHz: 520,
    statorGain: 0.36,
    whineGain: 0.14,
    chainGain: 0.03,
    chainHz: 720,
    stockDual: false,
  },
  xiaomi: {
    statorType: 'sine',
    statorMinHz: 64,
    statorMaxHz: 222,
    lpMinHz: 215,
    lpMaxHz: 660,
    whineType: 'triangle',
    whineMinHz: 190,
    whineMaxHz: 535,
    statorGain: 0.35,
    whineGain: 0.15,
    chainGain: 0.03,
    chainHz: 740,
    stockDual: false,
  },
  m2: {
    statorType: 'triangle',
    statorMinHz: 58,
    statorMaxHz: 205,
    lpMinHz: 195,
    lpMaxHz: 620,
    whineType: 'sine',
    whineMinHz: 170,
    whineMaxHz: 495,
    statorGain: 0.4,
    whineGain: 0.16,
    chainGain: 0.04,
    chainHz: 680,
    stockDual: false,
  },
  ec02: {
    statorType: 'triangle',
    statorMinHz: 55,
    statorMaxHz: 218,
    lpMinHz: 200,
    lpMaxHz: 690,
    whineType: 'sine',
    whineMinHz: 175,
    whineMaxHz: 540,
    statorGain: 0.41,
    whineGain: 0.18,
    chainGain: 0.04,
    chainHz: 710,
    stockDual: false,
  },
  g77: {
    statorType: 'triangle',
    statorMinHz: 56,
    statorMaxHz: 200,
    lpMinHz: 200,
    lpMaxHz: 660,
    whineType: 'sine',
    whineMinHz: 165,
    whineMaxHz: 510,
    statorGain: 0.42,
    whineGain: 0.17,
    chainGain: 0.05,
    chainHz: 660,
    stockDual: false,
  },
  // Sport BLDC Hub (Kugoo G-series, Teverun — meaty low-mid torque rumble + FOC sing)
  g2: {
    statorType: 'sawtooth',
    statorMinHz: 54,
    statorMaxHz: 235,
    lpMinHz: 210,
    lpMaxHz: 840,
    whineType: 'triangle',
    whineMinHz: 195,
    whineMaxHz: 660,
    statorGain: 0.38,
    whineGain: 0.2,
    chainGain: 0.05,
    chainHz: 780,
    stockDual: false,
  },
  gm: {
    statorType: 'sawtooth',
    statorMinHz: 56,
    statorMaxHz: 265,
    lpMinHz: 230,
    lpMaxHz: 940,
    whineType: 'triangle',
    whineMinHz: 210,
    whineMaxHz: 760,
    statorGain: 0.41,
    whineGain: 0.23,
    chainGain: 0.06,
    chainHz: 860,
    stockDual: true,
  },
  g2max: {
    statorType: 'sawtooth',
    statorMinHz: 52,
    statorMaxHz: 250,
    lpMinHz: 205,
    lpMaxHz: 880,
    whineType: 'sine',
    whineMinHz: 225,
    whineMaxHz: 790,
    statorGain: 0.4,
    whineGain: 0.22,
    chainGain: 0.06,
    chainHz: 790,
    stockDual: false,
  },
  f3: {
    statorType: 'sawtooth',
    statorMinHz: 58,
    statorMaxHz: 285,
    lpMinHz: 245,
    lpMaxHz: 1020,
    whineType: 'sine',
    whineMinHz: 240,
    whineMaxHz: 880,
    statorGain: 0.4,
    whineGain: 0.25,
    chainGain: 0.06,
    chainHz: 920,
    stockDual: true,
  },
  teverun: {
    statorType: 'sawtooth',
    statorMinHz: 57,
    statorMaxHz: 280,
    lpMinHz: 240,
    lpMaxHz: 1000,
    whineType: 'sine',
    whineMinHz: 250,
    whineMaxHz: 910,
    statorGain: 0.39,
    whineGain: 0.26,
    chainGain: 0.06,
    chainHz: 960,
    stockDual: true,
  },
  g2ultra: {
    statorType: 'sawtooth',
    statorMinHz: 55,
    statorMaxHz: 275,
    lpMinHz: 230,
    lpMaxHz: 980,
    whineType: 'triangle',
    whineMinHz: 220,
    whineMaxHz: 830,
    statorGain: 0.41,
    whineGain: 0.24,
    chainGain: 0.06,
    chainHz: 890,
    stockDual: true,
  },
  nerpa: {
    statorType: 'sawtooth',
    statorMinHz: 56,
    statorMaxHz: 290,
    lpMinHz: 235,
    lpMaxHz: 1050,
    whineType: 'triangle',
    whineMinHz: 240,
    whineMaxHz: 890,
    statorGain: 0.42,
    whineGain: 0.25,
    chainGain: 0.06,
    chainHz: 910,
    stockDual: true,
  },
  g5: {
    statorType: 'sawtooth',
    statorMinHz: 60,
    statorMaxHz: 332,
    lpMinHz: 265,
    lpMaxHz: 1180,
    whineType: 'triangle',
    whineMinHz: 265,
    whineMaxHz: 1020,
    statorGain: 0.44,
    whineGain: 0.27,
    chainGain: 0.07,
    chainHz: 1010,
    stockDual: true,
  },
  g2pro: {
    statorType: 'sawtooth',
    statorMinHz: 62,
    statorMaxHz: 325,
    lpMinHz: 260,
    lpMaxHz: 1140,
    whineType: 'triangle',
    whineMinHz: 265,
    whineMaxHz: 980,
    statorGain: 0.43,
    whineGain: 0.26,
    chainGain: 0.07,
    chainHz: 980,
    stockDual: false,
  },
  g4custom: {
    statorType: 'sawtooth',
    statorMinHz: 58,
    statorMaxHz: 305,
    lpMinHz: 240,
    lpMaxHz: 1080,
    whineType: 'triangle',
    whineMinHz: 255,
    whineMaxHz: 950,
    statorGain: 0.42,
    whineGain: 0.25,
    chainGain: 0.07,
    chainHz: 940,
    stockDual: false,
  },
  // Dual High-Amp Hyper-Scooters (deep chesty twin-hub + futuristic VESC spool)
  g4max: {
    statorType: 'sawtooth',
    statorMinHz: 48,
    statorMaxHz: 260,
    lpMinHz: 210,
    lpMaxHz: 1060,
    whineType: 'sine',
    whineMinHz: 280,
    whineMaxHz: 1080,
    statorGain: 0.48,
    whineGain: 0.29,
    chainGain: 0.08,
    chainHz: 980,
    stockDual: true,
  },
  thunder1: {
    statorType: 'sawtooth',
    statorMinHz: 50,
    statorMaxHz: 270,
    lpMinHz: 220,
    lpMaxHz: 1120,
    whineType: 'sine',
    whineMinHz: 265,
    whineMaxHz: 1020,
    statorGain: 0.45,
    whineGain: 0.28,
    chainGain: 0.08,
    chainHz: 960,
    stockDual: true,
  },
  lx11: {
    statorType: 'sawtooth',
    statorMinHz: 52,
    statorMaxHz: 300,
    lpMinHz: 240,
    lpMaxHz: 1260,
    whineType: 'triangle',
    whineMinHz: 280,
    whineMaxHz: 1160,
    statorGain: 0.48,
    whineGain: 0.30,
    chainGain: 0.09,
    chainHz: 1050,
    stockDual: true,
  },
  thunder3: {
    statorType: 'sawtooth',
    statorMinHz: 48,
    statorMaxHz: 315,
    lpMinHz: 245,
    lpMaxHz: 1480,
    whineType: 'sine',
    whineMinHz: 330,
    whineMaxHz: 1460,
    statorGain: 0.5,
    whineGain: 0.34,
    chainGain: 0.11,
    chainHz: 1160,
    stockDual: true,
  },
  // Mid-Drive Belt + Chain Electric Pitbikes (throaty gearbox + chain bite)
  wish01: {
    statorType: 'sawtooth',
    statorMinHz: 72,
    statorMaxHz: 340,
    lpMinHz: 280,
    lpMaxHz: 1220,
    whineType: 'triangle',
    whineMinHz: 285,
    whineMaxHz: 1040,
    statorGain: 0.39,
    whineGain: 0.24,
    chainGain: 0.22,
    chainHz: 1180,
    stockDual: false,
    isMidDrive: true,
  },
  wish02pro: {
    statorType: 'sawtooth',
    statorMinHz: 78,
    statorMaxHz: 390,
    lpMinHz: 310,
    lpMaxHz: 1420,
    whineType: 'triangle',
    whineMinHz: 320,
    whineMaxHz: 1220,
    statorGain: 0.41,
    whineGain: 0.27,
    chainGain: 0.26,
    chainHz: 1340,
    stockDual: false,
    isMidDrive: true,
  },
  surron: {
    statorType: 'sawtooth',
    statorMinHz: 84,
    statorMaxHz: 435,
    lpMinHz: 340,
    lpMaxHz: 1620,
    whineType: 'triangle',
    whineMinHz: 365,
    whineMaxHz: 1480,
    statorGain: 0.42,
    whineGain: 0.3,
    chainGain: 0.3,
    chainHz: 1520,
    stockDual: false,
    isMidDrive: true,
  },
  // 80 HP Liquid-Cooled PMSM Race Cross
  starkvarg: {
    statorType: 'sawtooth',
    statorMinHz: 52,
    statorMaxHz: 345,
    lpMinHz: 270,
    lpMaxHz: 1580,
    whineType: 'sine',
    whineMinHz: 410,
    whineMaxHz: 1760,
    statorGain: 0.47,
    whineGain: 0.34,
    chainGain: 0.28,
    chainHz: 1680,
    stockDual: false,
    isMidDrive: true,
  },
};

function makeSoftDriveCurve(amount = 2.4): Float32Array<ArrayBuffer> {
  const samples = 256;
  const buf = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buf);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return curve;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private driveCurve: Float32Array<ArrayBuffer> | null = null;
  private muted = false;

  // Persistent continuous motor synthesizer nodes (zero per-frame allocations)
  private motorMaster: GainNode | null = null;
  private motorDrive: WaveShaperNode | null = null;
  private statorOsc: OscillatorNode | null = null;
  private statorLp: BiquadFilterNode | null = null;
  private statorGainNode: GainNode | null = null;
  private subOsc: OscillatorNode | null = null;
  private subGainNode: GainNode | null = null;
  private whineOsc: OscillatorNode | null = null;
  private whineLp: BiquadFilterNode | null = null;
  private whineGainNode: GainNode | null = null;
  private focOsc: OscillatorNode | null = null;
  private focGainNode: GainNode | null = null;
  private dualOsc: OscillatorNode | null = null;
  private dualLp: BiquadFilterNode | null = null;
  private dualGainNode: GainNode | null = null;
  private chainNoise: AudioBufferSourceNode | null = null;
  private chainBp: BiquadFilterNode | null = null;
  private chainGainNode: GainNode | null = null;
  private motorProfileId = '';

  // Holdable scooter / moto dual-tone horn nodes
  private hornActive = false;
  private hornGain: GainNode | null = null;
  private hornOscA: OscillatorNode | null = null;
  private hornOscB: OscillatorNode | null = null;

  public setMuted(m: boolean) {
    this.muted = m;
    if (m) {
      this.stopMotor();
      this.stopHorn();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Call on first user touch/click to reliably unlock iOS Safari / mobile WebAudio */
  public unlock() {
    if (this.muted) return;
    if (this.ctx && this.ctx.state === 'running') return;
    this.ensureCtx();
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  /** Reusable 1-second white noise buffer (zero per-frame allocations during burnout/scrapes) */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    try {
      if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) {
        return this.noiseBuf;
      }
      const len = Math.max(1024, Math.floor(ctx.sampleRate * 1.0));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuf = buf;
      return buf;
    } catch {
      return null;
    }
  }

  public playCoinBank(amount: number) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = amount >= 250 ? [587.33, 880, 1174.66] : [587.33, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.065);
        gain.gain.setValueAtTime(0.001, now + idx * 0.065);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.065 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.065);
        osc.stop(now + idx * 0.065 + 0.24);
      });
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  public playBuy() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.linearRampToValueAtTime(0.12, now + idx * 0.055 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.22);
      });
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  private lastImpactTime = 0;

  public playCrash() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.28);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  public playImpact(intensity = 0.6, metallic = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (now - this.lastImpactTime < 0.085) return;
      this.lastImpactTime = now;
      const vol = Math.max(0.03, Math.min(0.16, intensity * 0.14));

      // Muffled asphalt impact thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = metallic ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(metallic ? 240 + Math.random() * 90 : 105, now);
      osc.frequency.exponentialRampToValueAtTime(metallic ? 68 : 34, now + 0.13);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);

      // Brief gritty asphalt scrape burst using reusable noise buffer
      const buf = this.getNoiseBuffer(ctx);
      if (buf) {
        const dur = 0.09;
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(metallic ? 1850 : 620, now);
        filter.Q.setValueAtTime(1.1, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(vol * 0.7, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now, Math.random() * 0.7, dur);
      }
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  private lastScrapeTime = 0;

  /** Metallic stunt-bugel scrape (чирк) against asphalt */
  public playScrape(intensity = 0.8) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (now - this.lastScrapeTime < 0.068) return;
      this.lastScrapeTime = now;

      const vol = Math.max(0.035, Math.min(0.14, intensity * 0.11));
      const dur = 0.085;
      const buf = this.getNoiseBuffer(ctx);
      if (buf) {
        const noise = ctx.createBufferSource();
        noise.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2400 + Math.random() * 900, now);
        bp.Q.setValueAtTime(3.2, now);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(vol, now + 0.014);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now, Math.random() * 0.75, dur);
      }

      // Subtle high metallic ring overtone
      const ring = ctx.createOscillator();
      const rGain = ctx.createGain();
      ring.type = 'sawtooth';
      ring.frequency.setValueAtTime(1680 + Math.random() * 480, now);
      rGain.gain.setValueAtTime(vol * 0.18, now);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.9);
      ring.connect(rGain);
      rGain.connect(ctx.destination);
      ring.start(now);
      ring.stop(now + dur);
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  private lastBurnoutTime = 0;

  /** Hot rubber tire screech & high-RPM electric motor whine during stationary burnout */
  public playBurnout(intensity = 0.85) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (now - this.lastBurnoutTime < 0.075) return;
      this.lastBurnoutTime = now;

      const vol = Math.max(0.03, Math.min(0.11, intensity * 0.095));
      const dur = 0.095;
      const buf = this.getNoiseBuffer(ctx);

      if (buf) {
        // Filtered tire-rubber screech
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1180 + Math.random() * 260, now);
        bp.Q.setValueAtTime(4.8, now);

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(vol, now + 0.016);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        noise.connect(bp);
        bp.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now, Math.random() * 0.75, dur);
      }

      // Subtle high-RPM hub/chain drive whine
      const whine = ctx.createOscillator();
      const wGain = ctx.createGain();
      whine.type = 'triangle';
      whine.frequency.setValueAtTime(420 + Math.random() * 45, now);
      wGain.gain.setValueAtTime(vol * 0.24, now);
      wGain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.92);
      whine.connect(wGain);
      wGain.connect(ctx.destination);
      whine.start(now);
      whine.stop(now + dur);
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  public playTick() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.028);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  public playWin(legendary = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = legendary
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [440, 554.37, 659.25, 880];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(0.001, now + idx * 0.07);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.07 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.35);
      });
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  public playFever() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Hype rising synth fanfare when entering FIRE x2 Fever Mode
      [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now + idx * 0.045);
        osc.frequency.setValueAtTime(freq, now + idx * 0.045);
        gain.gain.setValueAtTime(0.001, now + idx * 0.045);
        gain.gain.linearRampToValueAtTime(0.09, now + idx * 0.045 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.28);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 0.3);
      });
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  public playPromo() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Golden jackpot chime for promo activation
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.055);
        gain.gain.setValueAtTime(0.001, now + idx * 0.055);
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.055 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.36);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.055);
        osc.stop(now + idx * 0.055 + 0.38);
      });
    } catch {
      // Ignore mobile WebAudio errors
    }
  }

  private ensureMotorNodes(ctx: AudioContext, scooterId: string): boolean {
    const profile = MOTOR_PROFILES[scooterId] ?? MOTOR_PROFILES.g2;
    if (
      this.motorMaster &&
      this.statorOsc &&
      this.subOsc &&
      this.whineOsc &&
      this.focOsc &&
      this.dualOsc
    ) {
      if (this.motorProfileId !== scooterId) {
        this.motorProfileId = scooterId;
        try {
          this.statorOsc.type = profile.statorType;
          this.whineOsc.type = profile.whineType;
        } catch {
          // Ignore oscillator type errors
        }
      }
      return true;
    }

    try {
      const master = ctx.createGain();
      master.gain.setValueAtTime(0, ctx.currentTime);
      master.connect(ctx.destination);

      const drive = ctx.createWaveShaper();
      if (!this.driveCurve) {
        this.driveCurve = makeSoftDriveCurve(2.2);
      }
      drive.curve = this.driveCurve;
      drive.oversample = 'none';
      drive.connect(master);

      const statorOsc = ctx.createOscillator();
      statorOsc.type = profile.statorType;
      const statorLp = ctx.createBiquadFilter();
      statorLp.type = 'lowpass';
      statorLp.Q.setValueAtTime(1.85, ctx.currentTime);
      const statorGainNode = ctx.createGain();
      statorOsc.connect(statorLp);
      statorLp.connect(statorGainNode);
      statorGainNode.connect(drive);
      statorOsc.start();

      // Low-end stator torque body (0.5x fundamental sine warmth)
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      const subGainNode = ctx.createGain();
      subOsc.connect(subGainNode);
      subGainNode.connect(drive);
      subOsc.start();

      // Primary BLDC controller tone smoothed through a warm lowpass filter (removes harsh buzz)
      const whineOsc = ctx.createOscillator();
      whineOsc.type = profile.whineType;
      const whineLp = ctx.createBiquadFilter();
      whineLp.type = 'lowpass';
      whineLp.Q.setValueAtTime(1.4, ctx.currentTime);
      whineLp.frequency.setValueAtTime(950, ctx.currentTime);
      const whineGainNode = ctx.createGain();
      whineOsc.connect(whineLp);
      whineLp.connect(whineGainNode);
      whineGainNode.connect(master);
      whineOsc.start();

      // High-amp FOC / VESC inverter harmonic sweep
      const focOsc = ctx.createOscillator();
      focOsc.type = 'sine';
      const focGainNode = ctx.createGain();
      focOsc.connect(focGainNode);
      focGainNode.connect(master);
      focOsc.start();

      // Secondary hub motor oscillator (detuned twin-stator growl & beat pulse)
      const dualOsc = ctx.createOscillator();
      dualOsc.type = 'triangle';
      const dualLp = ctx.createBiquadFilter();
      dualLp.type = 'lowpass';
      dualLp.Q.setValueAtTime(1.9, ctx.currentTime);
      const dualGainNode = ctx.createGain();
      dualOsc.connect(dualLp);
      dualLp.connect(dualGainNode);
      dualGainNode.connect(drive);
      dualOsc.start();

      const noiseBuf = this.getNoiseBuffer(ctx);
      let chainNoise: AudioBufferSourceNode | null = null;
      let chainBp: BiquadFilterNode | null = null;
      let chainGainNode: GainNode | null = null;
      if (noiseBuf) {
        chainNoise = ctx.createBufferSource();
        chainNoise.buffer = noiseBuf;
        chainNoise.loop = true;
        chainBp = ctx.createBiquadFilter();
        chainBp.type = 'bandpass';
        chainBp.Q.setValueAtTime(2.6, ctx.currentTime);
        chainGainNode = ctx.createGain();
        chainNoise.connect(chainBp);
        chainBp.connect(chainGainNode);
        chainGainNode.connect(master);
        chainNoise.start();
      }

      this.motorMaster = master;
      this.motorDrive = drive;
      this.statorOsc = statorOsc;
      this.statorLp = statorLp;
      this.statorGainNode = statorGainNode;
      this.subOsc = subOsc;
      this.subGainNode = subGainNode;
      this.whineOsc = whineOsc;
      this.whineLp = whineLp;
      this.whineGainNode = whineGainNode;
      this.focOsc = focOsc;
      this.focGainNode = focGainNode;
      this.dualOsc = dualOsc;
      this.dualLp = dualLp;
      this.dualGainNode = dualGainNode;
      this.chainNoise = chainNoise;
      this.chainBp = chainBp;
      this.chainGainNode = chainGainNode;
      this.motorProfileId = scooterId;
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Smoothly drives continuous BLDC / PMSM / belt-chain motor audio for the current frame.
   * When 2nd motor is equipped, activates the dual-hub acoustic layer.
   * Safe to call every rAF frame (zero node allocations).
   */
  public updateMotor(params: {
    active: boolean;
    scooterId: string;
    kmh: number;
    maxKmh: number;
    throttleOn: boolean;
    brakeOn: boolean;
    burnout: number;
    hasVesc: boolean;
    hasSecondMotor: boolean;
    launchSurge?: number;
  }) {
    if (this.muted || !params.active) {
      this.stopMotor();
      return;
    }
    let ctx = this.ctx;
    if (!ctx && params.throttleOn) {
      ctx = this.ensureCtx();
    }
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      if (params.throttleOn) {
        ctx.resume().catch(() => {});
      }
      return;
    }
    if (ctx.state !== 'running') {
      return;
    }
    if (!this.ensureMotorNodes(ctx, params.scooterId)) return;

    try {
      const now = ctx.currentTime;
      const baseP = MOTOR_PROFILES[params.scooterId] ?? MOTOR_PROFILES.g2;
      const t3 = MOTOR_PROFILES.thunder3;
      const dualMod = params.hasSecondMotor;
      const isThunder = params.scooterId === 'thunder3' || dualMod;

      const speedNorm = Math.max(
        0,
        Math.min(1.3, params.kmh / Math.max(25, params.maxKmh))
      );
      const burnoutRev = Math.min(1, Math.max(0, params.burnout));
      const surge = Math.max(0, Math.min(1.5, params.launchSurge ?? 0));
      const throttleSlipSpin = params.throttleOn ? 0.16 + 0.18 * speedNorm + surge * 0.24 : 0;
      const rawRpm = Math.max(speedNorm + throttleSlipSpin * 0.45, burnoutRev * 0.96, surge * 0.48);
      const rpmNorm = Math.min(1.42, Math.pow(Math.max(0.001, rawRpm), 0.82));

      const loadBoost = params.throttleOn
        ? 1.08 + surge * 0.32 + speedNorm * 0.14
        : params.brakeOn
          ? 0.48
          : 0.22;
      const vescPitch = params.hasVesc ? 1.14 : 1.0;

      const statorMin = dualMod ? baseP.statorMinHz * 0.58 + t3.statorMinHz * 0.42 : baseP.statorMinHz;
      const statorMax = dualMod
        ? Math.max(baseP.statorMaxHz, t3.statorMaxHz) * 1.12
        : baseP.statorMaxHz * 1.06;
      const lpMin = dualMod ? t3.lpMinHz : baseP.lpMinHz;
      const lpMax = dualMod ? Math.max(baseP.lpMaxHz, t3.lpMaxHz) * 1.12 : baseP.lpMaxHz * 1.08;
      const whineMin = dualMod ? t3.whineMinHz : baseP.whineMinHz;
      const whineMax = dualMod ? Math.max(baseP.whineMaxHz, t3.whineMaxHz) * 1.12 : baseP.whineMaxHz * 1.08;

      const statorHz =
        (statorMin + (statorMax - statorMin) * rpmNorm) *
        (params.throttleOn ? 1.07 + surge * 0.13 : params.brakeOn ? 0.92 : 0.96);
      const lpHz = lpMin + (lpMax - lpMin) * Math.min(1.3, rpmNorm * 1.06 + surge * 0.2);
      const whineHz =
        (whineMin + (whineMax - whineMin) * rpmNorm) *
        vescPitch *
        (params.brakeOn ? 0.86 : 1 + surge * 0.08);

      const dualFreq = isThunder
        ? statorHz * 1.016 + 3.8 + (params.hasVesc ? 12 * rpmNorm : 0)
        : params.hasVesc
          ? statorHz * 1.498
          : statorHz * 1.012;
      const focFreq = baseP.isMidDrive
        ? whineHz * 1.334 + 55 * rpmNorm
        : isThunder
          ? whineHz * 1.498 + 60 * rpmNorm
          : whineHz * 1.38;

      this.statorOsc!.frequency.setTargetAtTime(Math.max(36, statorHz), now, 0.022);
      this.statorLp!.frequency.setTargetAtTime(Math.max(120, lpHz), now, 0.028);
      this.subOsc!.frequency.setTargetAtTime(Math.max(28, statorHz * 0.5), now, 0.025);
      this.whineOsc!.frequency.setTargetAtTime(Math.max(85, whineHz), now, 0.022);
      if (this.whineLp) {
        this.whineLp.frequency.setTargetAtTime(
          Math.max(260, whineHz * (baseP.isMidDrive ? 2.4 : 1.95)),
          now,
          0.03
        );
      }
      this.focOsc!.frequency.setTargetAtTime(Math.max(120, focFreq), now, 0.025);
      this.dualOsc!.frequency.setTargetAtTime(Math.max(40, dualFreq), now, 0.022);
      if (this.dualLp) {
        this.dualLp.frequency.setTargetAtTime(Math.max(160, lpHz * 1.12), now, 0.028);
      }

      const throttlePresence = params.throttleOn
        ? 0.68 + 0.42 * Math.min(1.2, rpmNorm) + surge * 0.24
        : params.brakeOn
          ? 0.3 + 0.26 * speedNorm
          : 0.14 + 0.2 * speedNorm;
      const masterLevel = Math.min(0.14, (isThunder ? 0.088 : 0.078) * throttlePresence);

      const statorGain = (dualMod ? Math.max(baseP.statorGain, t3.statorGain) : baseP.statorGain) * loadBoost;
      this.statorGainNode!.gain.setTargetAtTime(statorGain, now, 0.028);
      this.subGainNode!.gain.setTargetAtTime(
        (isThunder || baseP.isMidDrive ? 0.28 : 0.19) * (params.throttleOn ? 1.1 + surge * 0.22 : 0.38),
        now,
        0.028
      );

      const baseWhineGain = dualMod ? Math.max(baseP.whineGain, t3.whineGain) : baseP.whineGain;
      this.whineGainNode!.gain.setTargetAtTime(
        baseWhineGain *
          (params.throttleOn ? 0.82 + 0.42 * Math.min(1.2, rpmNorm) + surge * 0.16 : params.brakeOn ? 0.72 : 0.32) *
          (params.hasVesc ? 1.15 : 1.0),
        now,
        0.028
      );

      this.focGainNode!.gain.setTargetAtTime(
        (isThunder ? 0.12 : params.hasVesc ? 0.085 : 0.04) *
          (0.25 + 0.8 * Math.min(1.2, rpmNorm)) *
          (params.throttleOn ? 1.0 + surge * 0.18 : params.brakeOn ? 0.55 : 0.24),
        now,
        0.028
      );

      const dualActive = baseP.stockDual || params.hasSecondMotor || params.hasVesc;
      const dualAmt = dualActive
        ? (isThunder ? 0.38 : params.hasVesc ? 0.22 : 0.25) *
          (params.throttleOn ? 1.05 + surge * 0.2 : 0.34)
        : 0;
      this.dualGainNode!.gain.setTargetAtTime(dualAmt, now, 0.028);

      if (this.chainBp && this.chainGainNode) {
        const chainFreqBase = dualMod ? Math.max(baseP.chainHz, t3.chainHz) : baseP.chainHz;
        const chainGainBase = dualMod ? Math.max(baseP.chainGain, t3.chainGain * 1.15) : baseP.chainGain;
        this.chainBp.frequency.setTargetAtTime(
          chainFreqBase * (0.58 + 0.78 * rpmNorm),
          now,
          0.03
        );
        this.chainGainNode.gain.setTargetAtTime(
          chainGainBase * (0.24 + 0.9 * Math.min(1.25, rpmNorm)) * (params.throttleOn ? 1.08 + surge * 0.26 : 0.4),
          now,
          0.03
        );
      }

      this.motorMaster!.gain.setTargetAtTime(masterLevel, now, 0.028);
    } catch {
      // Ignore WebAudio transient errors
    }
  }

  public stopMotor() {
    if (!this.ctx || !this.motorMaster) return;
    try {
      this.motorMaster.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03);
    } catch {
      // Ignore WebAudio errors
    }
  }

  public startHorn() {
    if (this.muted || this.hornActive) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.115, now + 0.014);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.Q.setValueAtTime(1.15, now);

      const oscA = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(418, now);

      const oscB = ctx.createOscillator();
      oscB.type = 'square';
      oscB.frequency.setValueAtTime(524, now);

      const bMix = ctx.createGain();
      bMix.gain.setValueAtTime(0.45, now);

      oscA.connect(filter);
      oscB.connect(bMix);
      bMix.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      oscA.start(now);
      oscB.start(now);

      this.hornGain = gain;
      this.hornOscA = oscA;
      this.hornOscB = oscB;
      this.hornActive = true;
    } catch {
      this.hornActive = false;
    }
  }

  public stopHorn() {
    if (!this.hornActive && !this.hornGain) return;
    this.hornActive = false;
    const ctx = this.ctx;
    const gain = this.hornGain;
    const oscA = this.hornOscA;
    const oscB = this.hornOscB;
    this.hornGain = null;
    this.hornOscA = null;
    this.hornOscB = null;
    try {
      if (ctx && gain) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
      }
      const stopAt = ctx ? ctx.currentTime + 0.04 : undefined;
      window.setTimeout(() => {
        try {
          oscA?.stop(stopAt);
          oscB?.stop(stopAt);
          oscA?.disconnect();
          oscB?.disconnect();
          gain?.disconnect();
        } catch {
          // Ignore already stopped oscillators
        }
      }, 55);
    } catch {
      // Ignore WebAudio errors
    }
  }

  public playBoltTurn() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(860, now + 0.055);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore WebAudio errors
    }
  }

  public playPlugSnap() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.075);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // Ignore WebAudio errors
    }
  }

  public playElectricShock() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(135 + (i % 2) * 95, t);
        osc.frequency.linearRampToValueAtTime(420 + i * 80, t + 0.045);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.055);
      }
    } catch {
      // Ignore WebAudio errors
    }
  }

  public playJump() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(430, now + 0.16);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // Ignore WebAudio errors
    }
  }

  public playJumpLand() {
    if (this.muted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    } catch {
      // Ignore WebAudio errors
    }
  }
}

export const sound = new SoundEngine();
