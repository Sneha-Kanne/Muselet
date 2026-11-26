// Pure Web Audio API ambient soundscape generator so preview audio works
// offline/sandboxed with zero broken external streams or copyrighted tracks.

export type AmbientPresetId = 'rain' | 'piano' | 'fireplace' | 'ocean';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private intervalId: number | null = null;
  private currentPreset: AmbientPresetId | null = null;

  public start(preset: AmbientPresetId): void {
    this.stop();

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.6);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.currentPreset = preset;

    if (preset === 'rain' || preset === 'ocean' || preset === 'fireplace') {
      this.createFilteredNoise(ctx, masterGain, preset);
    } else if (preset === 'piano') {
      this.createWarmFeltChordLoop(ctx, masterGain);
    }
  }

  private createFilteredNoise(
    ctx: AudioContext,
    destination: GainNode,
    preset: 'rain' | 'ocean' | 'fireplace'
  ): void {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (preset === 'rain') {
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.2;
      } else if (preset === 'ocean') {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.0;
      } else {
        // fireplace warm crackle base
        const crackle = Math.random() > 0.9985 ? (Math.random() * 2 - 1) * 0.65 : 0;
        data[i] = ((lastOut + 0.03 * white) / 1.03) * 1.8 + crackle;
        lastOut = data[i] * 0.5;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = preset === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.value = preset === 'rain' ? 950 : preset === 'ocean' ? 380 : 520;
    filter.Q.value = preset === 'rain' ? 0.65 : 0.8;

    if (preset === 'ocean') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.activeNodes.push(lfo, lfoGain);
    }

    noise.connect(filter);
    filter.connect(destination);
    noise.start();
    this.activeNodes.push(noise, filter);
  }

  private createWarmFeltChordLoop(ctx: AudioContext, destination: GainNode): void {
    const chords = [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 293.66], // Em7
    ];
    let step = 0;

    const playChord = () => {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const freqs = chords[step % chords.length];
      step += 1;

      freqs.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const noteGain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.09);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now);

        noteGain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        noteGain.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.09 + 0.12);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 3.4);

        osc.connect(filter);
        filter.connect(noteGain);
        noteGain.connect(this.masterGain);

        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 3.5);
      });
    };

    playChord();
    this.intervalId = window.setInterval(playChord, 3600);
  }

  public stop(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped audio nodes
      }
    });
    this.activeNodes = [];

    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.currentPreset = null;
  }

  public getCurrentPreset(): AmbientPresetId | null {
    return this.currentPreset;
  }
}

export const ambientEngine = new AmbientSoundEngine();
