import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, Square, Volume2 } from 'lucide-react';
import { ACCENT_COMPARISONS } from '../../data/englishPracticeData';
import {
  isMediaRecorderSupported,
  speakTrackText,
} from '../../utils/speechHelpers';
import { GlassButton, GlassCard } from '../ui';

interface AccentComparisonTabProps {
  practicedIds: string[];
  onMarkPracticed: (id: string) => void;
}

export const AccentComparisonTab: React.FC<AccentComparisonTabProps> = ({
  practicedIds,
  onMarkPracticed,
}) => {
  const [selectedId, setSelectedId] = useState(ACCENT_COMPARISONS[0].id);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const item =
    ACCENT_COMPARISONS.find((c) => c.id === selectedId) || ACCENT_COMPARISONS[0];

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      mediaRef.current?.stream?.getTracks().forEach((t) => t.stop());
    };
  }, [audioUrl]);

  const stopRecording = () => {
    try {
      mediaRef.current?.stop();
    } catch {
      // ignore
    }
    setRecording(false);
  };

  const toggleRecord = async () => {
    if (recording) {
      stopRecording();
      return;
    }
    if (!isMediaRecorderSupported()) {
      setError('Audio recording (MediaRecorder API) is not supported in this browser.');
      return;
    }
    setError(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        onMarkPracticed(item.id);
      };
      mediaRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setError('Microphone permission was denied or no microphone was detected.');
      setRecording(false);
    }
  };

  const handlePlay = (text: string, track: 'british' | 'american') => {
    const res = speakTrackText(text, track, 0.92);
    if (!res.ok) setError(res.error || 'Audio playback unavailable.');
    else setError(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
      <GlassCard className="p-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#64748B] px-1">
          10 Side-by-Side Sentences
        </p>
        <div className="space-y-1.5">
          {ACCENT_COMPARISONS.map((c, idx) => {
            const active = c.id === item.id;
            const done = practicedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  stopRecording();
                  setSelectedId(c.id);
                  setError(null);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                    : 'bg-white/65 border-slate-200/75 text-[#334155] hover:bg-white'
                }`}
              >
                <span className="font-semibold truncate">
                  {idx + 1}. {c.context}
                </span>
                {done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      </GlassCard>

      <div className="lg:col-span-2 space-y-5">
        <GlassCard className="p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
              Accent Comparison Lab
            </p>
            <h3 className="font-display text-xl font-bold text-[#0F172A]">{item.context}</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF]/65 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#1E3A8A]">British English (en-GB)</span>
                <button
                  type="button"
                  onClick={() => handlePlay(item.britishSentence, 'british')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Play UK
                </button>
              </div>
              <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                &ldquo;{item.britishSentence}&rdquo;
              </p>
            </div>

            <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/65 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#312E81]">American English (en-US)</span>
                <button
                  type="button"
                  onClick={() => handlePlay(item.americanSentence, 'american')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Play US
                </button>
              </div>
              <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                &ldquo;{item.americanSentence}&rdquo;
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1">
              <p className="font-semibold text-[#0F172A]">Pronunciation differences</p>
              <p className="text-[#475569] leading-relaxed">{item.pronunciationDiff}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1">
              <p className="font-semibold text-[#0F172A]">Vocabulary differences</p>
              <p className="text-[#475569] leading-relaxed">{item.vocabularyDiff}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white/75 p-3.5 space-y-1">
              <p className="font-semibold text-[#0F172A]">Stress pattern</p>
              <p className="text-[#475569] leading-relaxed">{item.stressPattern}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/85 bg-white/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-[#0F172A]">Repeat-and-record self-check</p>
                <p className="text-[11px] text-[#64748B]">
                  Recorded locally in your browser for playback — audio is never uploaded.
                </p>
              </div>
              <GlassButton
                type="button"
                variant={recording ? 'danger' : 'glass'}
                onClick={toggleRecord}
              >
                {recording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-4 h-4" />}
                <span>{recording ? 'Stop recording' : 'Record your voice'}</span>
              </GlassButton>
            </div>

            {audioUrl ? (
              <div className="pt-1">
                <audio controls src={audioUrl} className="w-full h-9" />
              </div>
            ) : null}

            {error ? (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {error}
              </p>
            ) : null}
          </div>
        </GlassCard>
      </div>
    </div>
  );
};
