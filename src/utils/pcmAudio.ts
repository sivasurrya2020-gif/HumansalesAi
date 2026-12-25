/**
 * Pure browser-native PCM audio helpers for Gemini Live API streaming.
 * Input: 16kHz 16-bit little-endian PCM (base64).
 * Output: 24kHz 16-bit little-endian PCM (base64).
 */

export function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const newLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

export function float32ToPcm16Base64(float32: Float32Array): string {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function pcm24Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const samples = Math.floor(bytes.byteLength / 2);
  const int16 = new Int16Array(bytes.buffer, 0, samples);
  const float32 = new Float32Array(samples);
  for (let i = 0; i < samples; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function computeRmsEnergy(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  return Math.sqrt(sumSq / samples.length);
}

/**
 * Compute normalized speech envelope (0..1) directly from an AnalyserNode's
 * time-domain waveform buffer without allocating memory per frame.
 */
export function computeAnalyserSpeechLevel(
  analyser: AnalyserNode | null | undefined,
  timeDomainBuf: Uint8Array<ArrayBuffer>
): number {
  if (!analyser) return 0;
  try {
    analyser.getByteTimeDomainData(timeDomainBuf);
  } catch {
    return 0;
  }
  let sumSq = 0;
  for (let i = 0; i < timeDomainBuf.length; i++) {
    const centered = (timeDomainBuf[i] - 128) / 128;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / timeDomainBuf.length);
  // Boost speech RMS naturally with soft noise floor gate
  if (rms < 0.012) return 0;
  return Math.min(1, (rms - 0.012) * 5.2);
}

/**
 * Create an AudioContext requesting a target sample rate when supported,
 * gracefully falling back to the device default sample rate if rejected.
 */
export function createSafeAudioContext(preferredSampleRate?: number): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('Web Audio API is not supported in this browser.');
  }
  if (preferredSampleRate) {
    try {
      return new AudioCtx({ sampleRate: preferredSampleRate });
    } catch {
      return new AudioCtx();
    }
  }
  return new AudioCtx();
}
