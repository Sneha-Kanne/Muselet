import type { AmbientTrack, AmbientTrackId } from '@/src/types/muselet';

export const AMBIENT_TRACKS: readonly AmbientTrack[] = [
  {
    id: 'window-rain',
    title: 'Window Rain',
    subtitle: 'Soft evening rainfall against leaded glass',
    durationLabel: 'Seamless loop',
  },
  {
    id: 'felt-piano',
    title: 'Felt Piano',
    subtitle: 'Warm muted upright chords in slow resonance',
    durationLabel: 'Seamless loop',
  },
  {
    id: 'hearth-crackles',
    title: 'Hearth Crackles',
    subtitle: 'Low ember warmth with gentle timber pops',
    durationLabel: 'Seamless loop',
  },
  {
    id: 'distant-tide',
    title: 'Distant Tide',
    subtitle: 'Slow coastal swells beneath a quiet sky',
    durationLabel: 'Seamless loop',
  },
  {
    id: 'forest',
    title: 'Forest Canopy',
    subtitle: 'Soft cedar wind with distant morning chimes',
    durationLabel: 'Seamless loop',
  },
];

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function encodeStereoWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number
): Blob {
  const numSamples = left.length;
  const numChannels = 2;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, Math.round(l * 32767), true);
    view.setInt16(offset + 2, Math.round(r * 32767), true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function applySeamlessCrossfade(
  left: Float32Array,
  right: Float32Array,
  fadeSamples: number
) {
  const n = left.length;
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const blendIn = Math.sin((t * Math.PI) / 2);
    const blendOut = Math.cos((t * Math.PI) / 2);
    const tailIdx = n - fadeSamples + i;
    const lStart = left[i];
    const rStart = right[i];
    const lEnd = left[tailIdx];
    const rEnd = right[tailIdx];

    left[i] = lStart * blendIn + lEnd * blendOut;
    right[i] = rStart * blendIn + rEnd * blendOut;
    left[tailIdx] = lEnd * blendIn + lStart * blendOut;
    right[tailIdx] = rEnd * blendIn + rStart * blendOut;
  }
}

export function createAmbientTrackUrl(trackId: AmbientTrackId): string {
  const sampleRate = 22050;
  const durationSec = 8;
  const totalSamples = sampleRate * durationSec;
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  if (trackId === 'window-rain') {
    const rand = createSeededRandom(4211);
    let lpL = 0;
    let lpR = 0;
    let dropEnvL = 0;
    let dropEnvR = 0;
    let dropFreq = 900;

    for (let i = 0; i < totalSamples; i++) {
      const whiteL = rand() * 2 - 1;
      const whiteR = rand() * 2 - 1;
      lpL = lpL * 0.91 + whiteL * 0.09;
      lpR = lpR * 0.91 + whiteR * 0.09;

      if (rand() < 0.0007) {
        dropEnvL = 0.07;
        dropFreq = 720 + rand() * 650;
      }
      if (rand() < 0.0007) {
        dropEnvR = 0.07;
      }

      const t = i / sampleRate;
      const droplet = Math.sin(2 * Math.PI * dropFreq * t);
      dropEnvL *= 0.994;
      dropEnvR *= 0.994;

      left[i] = lpL * 0.55 + droplet * dropEnvL;
      right[i] = lpR * 0.55 + droplet * dropEnvR;
    }
  } else if (trackId === 'felt-piano') {
    // Warm Fmaj7 -> Dm7 -> Bbmaj7 -> C6 progression across 8 seconds
    const chords: ReadonlyArray<readonly number[]> = [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 220.0, 261.63],
    ];
    const chordSamples = totalSamples / chords.length;

    for (let c = 0; c < chords.length; c++) {
      const freqs = chords[c];
      const start = Math.floor(c * chordSamples);
      for (let local = 0; local < chordSamples; local++) {
        const idx = start + local;
        if (idx >= totalSamples) break;
        const sec = local / sampleRate;
        const attack = Math.min(1, sec / 0.08);
        const decay = Math.exp(-sec * 1.15);
        const env = attack * decay * 0.11;

        let sampleL = 0;
        let sampleR = 0;
        for (let f = 0; f < freqs.length; f++) {
          const freq = freqs[f];
          const fundamental = Math.sin(2 * Math.PI * freq * sec);
          const warmHarmonic = 0.28 * Math.sin(2 * Math.PI * freq * 2 * sec);
          const stereoOffset = f % 2 === 0 ? 1.0 : 0.88;
          sampleL += (fundamental + warmHarmonic) * stereoOffset;
          sampleR += (fundamental + warmHarmonic) * (1.88 - stereoOffset);
        }
        left[idx] += sampleL * env;
        right[idx] += sampleR * env;
      }
    }
  } else if (trackId === 'hearth-crackles') {
    const rand = createSeededRandom(8893);
    let rumbleL = 0;
    let rumbleR = 0;
    let crackleL = 0;
    let crackleR = 0;

    for (let i = 0; i < totalSamples; i++) {
      const nL = rand() * 2 - 1;
      const nR = rand() * 2 - 1;
      rumbleL = rumbleL * 0.975 + nL * 0.025;
      rumbleR = rumbleR * 0.975 + nR * 0.025;

      if (rand() < 0.0012) {
        crackleL = (rand() * 2 - 1) * 0.35;
      }
      if (rand() < 0.0012) {
        crackleR = (rand() * 2 - 1) * 0.35;
      }
      crackleL *= 0.92;
      crackleR *= 0.92;

      left[i] = rumbleL * 0.9 + crackleL;
      right[i] = rumbleR * 0.9 + crackleR;
    }
  } else if (trackId === 'forest') {
    // Woodland canopy: gentle filtered wind + soft pentatonic glass-bell breeze
    const rand = createSeededRandom(6197);
    let canopyL = 0;
    let canopyR = 0;
    const notes = [329.63, 392.0, 440.0, 523.25];

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const breeze = 0.35 + 0.18 * Math.sin(2 * Math.PI * 0.125 * t);
      const nL = rand() * 2 - 1;
      const nR = rand() * 2 - 1;
      canopyL = canopyL * 0.92 + nL * 0.08;
      canopyR = canopyR * 0.92 + nR * 0.08;

      let chime = 0;
      const noteIdx = Math.floor(t / 2) % notes.length;
      const localSec = t % 2;
      const env = Math.min(1, localSec / 0.12) * Math.exp(-localSec * 1.9) * 0.035;
      chime = Math.sin(2 * Math.PI * notes[noteIdx] * localSec) * env;

      left[i] = canopyL * breeze + chime;
      right[i] = canopyR * breeze + chime * 0.9;
    }
  } else {
    // Distant tide: slow 0.25 Hz surf swell modulating soft coastal air
    const rand = createSeededRandom(3107);
    let surfL = 0;
    let surfR = 0;

    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const swell = 0.28 + 0.24 * Math.sin(2 * Math.PI * 0.25 * t - Math.PI / 2);
      const nL = rand() * 2 - 1;
      const nR = rand() * 2 - 1;
      surfL = surfL * 0.94 + nL * 0.06;
      surfR = surfR * 0.94 + nR * 0.06;

      left[i] = surfL * swell * 1.4;
      right[i] = surfR * swell * 1.4;
    }
  }

  applySeamlessCrossfade(left, right, Math.floor(sampleRate * 0.35));
  const blob = encodeStereoWav(left, right, sampleRate);
  return URL.createObjectURL(blob);
}
