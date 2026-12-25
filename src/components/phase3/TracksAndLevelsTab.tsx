import React, { useState } from 'react';
import { CheckCircle2, Globe2, GraduationCap, Volume2 } from 'lucide-react';
import { ENGLISH_LEVELS } from '../../data/englishLevelsData';
import { AMERICAN_TRACK_MODULES, BRITISH_TRACK_MODULES } from '../../data/englishTracksData';
import { EnglishLevel, EnglishTrack } from '../../types/phase3English';
import { speakTrackText } from '../../utils/speechHelpers';
import { GlassCard } from '../ui';

interface TracksAndLevelsTabProps {
  track: EnglishTrack;
  level: EnglishLevel;
  completedBritish: string[];
  completedAmerican: string[];
  completedLevels: number[];
  onToggleTrackModule: (track: EnglishTrack, moduleId: string) => void;
  onSelectLevel: (level: EnglishLevel) => void;
  onToggleLevelDone: (level: EnglishLevel) => void;
}

export const TracksAndLevelsTab: React.FC<TracksAndLevelsTabProps> = ({
  track,
  level,
  completedBritish,
  completedAmerican,
  completedLevels,
  onToggleTrackModule,
  onSelectLevel,
  onToggleLevelDone,
}) => {
  const [section, setSection] = useState<'tracks' | 'levels'>('tracks');
  const [audioMsg, setAudioMsg] = useState<string | null>(null);

  const modules = track === 'american' ? AMERICAN_TRACK_MODULES : BRITISH_TRACK_MODULES;
  const doneIds = track === 'american' ? completedAmerican : completedBritish;

  const playExample = (phrase: string) => {
    const res = speakTrackText(phrase, track);
    if (!res.ok) setAudioMsg(res.error || 'Audio playback unavailable.');
    else setAudioMsg(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSection('tracks')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              section === 'tracks'
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            {track === 'american' ? 'American' : 'British'} Track ({doneIds.length}/10)
          </button>
          <button
            type="button"
            onClick={() => setSection('levels')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              section === 'levels'
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-white/75 text-[#475569] border-slate-200/80 hover:text-[#0F172A]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />6 Learning Levels ({completedLevels.length}/6)
          </button>
        </div>

        {audioMsg ? (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
            {audioMsg}
          </p>
        ) : null}
      </div>

      {section === 'tracks' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {modules.map((mod) => {
            const done = doneIds.includes(mod.id);
            return (
              <GlassCard key={mod.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-[#64748B] tabular-nums">
                        {String(mod.order).padStart(2, '0')} ·{' '}
                        {track === 'american' ? 'en-US' : 'en-GB'}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        {mod.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleTrackModule(track, mod.id)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 cursor-pointer ${
                        done ? 'text-emerald-700' : 'text-[#64748B] hover:text-[#2563EB]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {done ? 'Done' : 'Complete'}
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {mod.summary}
                  </p>

                  <ul className="space-y-1.5 text-xs text-[#334155]">
                    {mod.focusPoints.map((pt, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#2563EB] font-bold">·</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2 pt-1">
                    {mod.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/65 p-3 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            &ldquo;{ex.phrase}&rdquo;
                          </p>
                          <p className="text-[11px] text-[#475569]">{ex.note}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => playExample(ex.phrase)}
                          aria-label="Play audio example"
                          className="p-2 rounded-lg bg-white/85 border border-slate-200/80 text-[#2563EB] hover:bg-[#2563EB] hover:text-white transition-colors shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-[#64748B] border-t border-slate-200/70 pt-2.5">
                  <span className="font-semibold text-[#334155]">Practice tip:</span>{' '}
                  {mod.practiceTip}
                </p>
              </GlassCard>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
          {ENGLISH_LEVELS.map((lvl) => {
            const isSelected = lvl.level === level;
            const done = completedLevels.includes(lvl.level);
            return (
              <GlassCard
                key={lvl.level}
                className={`p-5 flex flex-col justify-between gap-4 ${
                  isSelected ? 'ring-2 ring-[#2563EB]/40 border-[#93C5FD]' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#2563EB]">
                        Level {lvl.level} · {lvl.cefr}
                      </span>
                      <h3 className="font-display text-base font-bold text-[#0F172A]">
                        {lvl.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectLevel(lvl.level)}
                        className={`text-xs font-semibold cursor-pointer ${
                          isSelected ? 'text-[#2563EB]' : 'text-[#64748B] hover:text-[#0F172A]'
                        }`}
                      >
                        {isSelected ? 'Active level' : 'Set active'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleLevelDone(lvl.level)}
                        className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                          done ? 'text-emerald-700' : 'text-[#64748B] hover:text-[#2563EB]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {done ? 'Done' : 'Complete'}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{lvl.summary}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {lvl.topics.map((topic) => (
                      <span
                        key={topic}
                        className="text-[11px] font-medium text-[#334155] bg-white/80 border border-slate-200/80 rounded-md px-2 py-0.5"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-1 text-xs text-[#334155]">
                    <p>
                      <span className="font-semibold text-[#0F172A]">Grammar:</span>{' '}
                      {lvl.grammarFocus}
                    </p>
                    <p>
                      <span className="font-semibold text-[#0F172A]">Speaking goal:</span>{' '}
                      {lvl.speakingGoal}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-[#BFDBFE]/80 bg-[#EFF6FF]/65 p-3 flex items-center justify-between gap-3">
                  <p className="text-xs italic text-[#0F172A]">&ldquo;{lvl.sampleLine}&rdquo;</p>
                  <button
                    type="button"
                    onClick={() => playExample(lvl.sampleLine)}
                    aria-label="Play level example"
                    className="p-2 rounded-lg bg-white/85 border border-slate-200/80 text-[#2563EB] hover:bg-[#2563EB] hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
