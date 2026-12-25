import { EnglishTrack } from '../types/phase3English';

const FILLER_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'um', regex: /\bum+\b/gi },
  { label: 'uh', regex: /\buh+\b/gi },
  { label: 'er', regex: /\ber+\b/gi },
  { label: 'like', regex: /\blike\b/gi },
  { label: 'you know', regex: /\byou know\b/gi },
  { label: 'basically', regex: /\bbasically\b/gi },
  { label: 'actually', regex: /\bactually\b/gi },
  { label: 'kind of', regex: /\bkind of\b/gi },
  { label: 'sort of', regex: /\bsort of\b/gi },
];

export function countFillerWords(text: string): {
  total: number;
  breakdown: { label: string; count: number }[];
} {
  const breakdown: { label: string; count: number }[] = [];
  let total = 0;
  for (const p of FILLER_PATTERNS) {
    const matches = text.match(p.regex);
    if (matches && matches.length > 0) {
      breakdown.push({ label: p.label, count: matches.length });
      total += matches.length;
    }
  }
  return { total, breakdown };
}

export function calculateWordsPerMinute(text: string, durationSeconds: number): number | null {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words < 3 || durationSeconds < 2) return null;
  return Math.round((words / durationSeconds) * 60);
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined');
}

export function isMediaRecorderSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined'
  );
}

export function speakTrackText(
  text: string,
  track: EnglishTrack,
  rate = 0.96
): { ok: boolean; error?: string } {
  if (!isSpeechSynthesisSupported()) {
    return {
      ok: false,
      error: 'Browser audio playback (speechSynthesis) is not supported on this device.',
    };
  }
  try {
    const targetLang = track === 'american' ? 'en-US' : 'en-GB';
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const matched =
      voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase().slice(0, 5))) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (matched) utterance.voice = matched;

    window.speechSynthesis.speak(utterance);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not play audio example right now.' };
  }
}
