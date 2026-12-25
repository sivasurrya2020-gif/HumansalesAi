import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { DealRoomRecord } from '../types';
import { DEAL_ROOM_SCENARIOS } from '../data/enterpriseConstants';
import { evaluateDealRoom, sendDealRoomTurn } from '../utils/api';
import { formatMoney } from '../data/constants';
import { ComparisonBars, GlassButton, GlassCard, GlassChartContainer, GlassInput, GlassModuleHero, LiquidGlassPanel } from './ui';

interface DealRoomViewProps {
  savedRooms: DealRoomRecord[];
  onSaveRoom: (room: DealRoomRecord) => Promise<void>;
}

export const DealRoomView: React.FC<DealRoomViewProps> = ({ savedRooms, onSaveRoom }) => {
  const [activeRoom, setActiveRoom] = useState<DealRoomRecord | null>(null);
  const [selectedRole, setSelectedRole] = useState('CFO');
  const [input, setInput] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [evalResult, setEvalResult] = useState<{ score: number; summary: string; strengths: string[]; gaps: string[] } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const launchScenario = async (scenarioId: string) => {
    const sc = DEAL_ROOM_SCENARIOS.find((s) => s.id === scenarioId) || DEAL_ROOM_SCENARIOS[0];
    const room: DealRoomRecord = {
      id: `dr-${Date.now()}`,
      scenarioId: sc.id,
      title: sc.title,
      companyName: sc.companyName,
      dealValue: sc.dealValue,
      currency: sc.currency,
      stage: 'Discovery',
      stakeholders: sc.stakeholders.map((s) => ({ ...s })),
      messages: [
        {
          id: `drm-0-${Date.now()}`,
          sender: 'prospect',
          stakeholderRole: 'CEO',
          text: `Thanks for pulling our buying committee together for ${sc.title}. Before we consider any contract, address our biggest concerns — especially budget, rollout risk, and adoption.`,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        },
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setActiveRoom(room);
    setEvalResult(null);
    setInternalNote('');
    setSelectedRole('CFO');
    await onSaveRoom(room);
  };

  const send = async () => {
    if (!activeRoom || !input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    const activeStakeholder = activeRoom.stakeholders.find((s) => s.role === selectedRole) || activeRoom.stakeholders[0];
    const userMsg = {
      id: `dru-${Date.now()}`,
      sender: 'user' as const,
      text: `[To ${activeStakeholder.role}] ${text}`,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    setIsSending(true);
    setError(null);
    try {
      const res = await sendDealRoomTurn({
        title: activeRoom.title,
        companyName: activeRoom.companyName,
        dealValue: activeRoom.dealValue,
        currency: activeRoom.currency,
        stage: activeRoom.stage,
        activeStakeholder,
        stakeholders: activeRoom.stakeholders,
        history: activeRoom.messages,
        userMessage: text,
      });
      const updatedStakeholders = activeRoom.stakeholders.map((s) =>
        s.role === activeStakeholder.role
          ? { ...s, sentiment: Math.max(0, Math.min(100, s.sentiment + Math.round(res.sentimentDelta || 0))) }
          : s
      );
      const nextRoom: DealRoomRecord = {
        ...activeRoom,
        stage: res.nextStage || activeRoom.stage,
        stakeholders: updatedStakeholders,
        messages: [
          ...activeRoom.messages,
          userMsg,
          {
            id: `drp-${Date.now()}`,
            sender: 'prospect',
            stakeholderRole: res.speakerRole || activeStakeholder.role,
            text: res.reply,
            timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
          },
        ],
        updatedAt: new Date().toISOString(),
      };
      setActiveRoom(nextRoom);
      setInternalNote(res.internalNote);
      await onSaveRoom(nextRoom);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deal room reply failed.');
    } finally {
      setIsSending(false);
    }
  };

  const evaluate = async () => {
    if (!activeRoom) return;
    setIsEvaluating(true);
    setError(null);
    try {
      const res = await evaluateDealRoom({
        title: activeRoom.title,
        dealValue: activeRoom.dealValue,
        currency: activeRoom.currency,
        stage: activeRoom.stage,
        stakeholders: activeRoom.stakeholders,
        messages: activeRoom.messages,
      });
      setEvalResult(res);
      await onSaveRoom({ ...activeRoom, score: res.score, summary: res.summary });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation failed.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Elite Sales Training · 6-Stakeholder B2B Buying Committee Simulator"
        title="Enterprise Deal Room"
        description="Navigate competing executive priorities across Finance, Operations, Security, and Leadership to win multi-stakeholder consensus."
      />

      {!activeRoom ? (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-4">
            {DEAL_ROOM_SCENARIOS.map((sc) => (
              <GlassCard key={sc.id} lift className="p-6 space-y-3">
                <div>
                  <p className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400">
                    {formatMoney(sc.dealValue, sc.currency)} · {sc.industry}
                  </p>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">{sc.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{sc.companyName}</p>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{sc.summary}</p>
                <GlassButton variant="primary" size="sm" onClick={() => launchScenario(sc.id)}>
                  Enter Deal Room
                </GlassButton>
              </GlassCard>
            ))}
          </div>
          {savedRooms.length > 0 && (
            <GlassCard className="p-5 space-y-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Saved Deal Rooms</h2>
              <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                {savedRooms.map((r) => (
                  <div key={r.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{r.title} · {r.stage}</p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {r.companyName} {r.score !== undefined ? `· Score ${r.score}/100` : ''}
                      </p>
                    </div>
                    <GlassButton variant="glass" size="sm" onClick={() => { setActiveRoom(r); setEvalResult(null); }}>
                      Resume
                    </GlassButton>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Buying Committee Visual Map + Sentiment Bars */}
          <div className="grid lg:grid-cols-2 gap-4">
            <GlassChartContainer title="Stakeholder Relationship Map" subtitle={`Stage: ${activeRoom.stage} · Click a role below to address`}>
              <svg viewBox="0 0 360 190" className="w-full h-44" role="img" aria-label="Buying committee relationship map">
                {activeRoom.stakeholders.map((s, idx) => {
                  const angle = (Math.PI * 2 * idx) / activeRoom.stakeholders.length - Math.PI / 2;
                  const x = 180 + Math.cos(angle) * 116;
                  const y = 95 + Math.sin(angle) * 62;
                  const active = selectedRole === s.role;
                  const strokeCol = s.sentiment >= 65 ? '#10b981' : s.sentiment >= 45 ? '#3b82f6' : '#f59e0b';
                  return (
                    <g key={s.id} onClick={() => setSelectedRole(s.role)} className="cursor-pointer">
                      <line x1={180} y1={95} x2={x} y2={y} stroke={strokeCol} strokeOpacity={active ? 0.9 : 0.35} strokeWidth={active ? 2.5 : 1.5} />
                      <circle cx={x} cy={y} r={active ? 21 : 17} fill={active ? strokeCol : 'currentColor'} className={active ? '' : 'text-white dark:text-[#151e30]'} stroke={strokeCol} strokeWidth={2} />
                      <text x={x} y={y - 1} textAnchor="middle" dominantBaseline="middle" className={`text-[9px] font-bold ${active ? 'fill-white' : 'fill-slate-800 dark:fill-slate-100'}`}>
                        {s.role}
                      </text>
                      <text x={x} y={y + 9} textAnchor="middle" dominantBaseline="middle" className={`text-[8px] font-mono ${active ? 'fill-white/90' : 'fill-slate-500 dark:fill-slate-400'}`}>
                        {s.sentiment}
                      </text>
                    </g>
                  );
                })}
                <circle cx={180} cy={95} r={24} fill="#1e293b" stroke="#3b82f6" strokeWidth={2} />
                <text x={180} y={95} textAnchor="middle" dominantBaseline="middle" className="fill-white text-[9px] font-semibold">DEAL</text>
              </svg>
            </GlassChartContainer>

            <GlassChartContainer title="Committee Sentiment" subtitle="Live alignment scores updated from your replies">
              <ComparisonBars
                items={activeRoom.stakeholders.map((s) => ({
                  label: `${s.role} · ${s.name}`,
                  value: s.sentiment,
                  color: s.sentiment >= 65 ? '#10b981' : s.sentiment >= 45 ? '#3b82f6' : '#f59e0b',
                }))}
              />
            </GlassChartContainer>
          </div>

          <div className="grid lg:grid-cols-[290px_1fr] gap-5 items-start">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs pb-1">
                <span className="font-semibold text-slate-900 dark:text-white">Buying Committee</span>
                <span className="text-blue-600 dark:text-blue-400">{activeRoom.stage}</span>
              </div>
              {activeRoom.stakeholders.map((s) => {
                const isSelected = selectedRole === s.role;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedRole(s.role)}
                    className={`w-full text-left p-3.5 rounded-2xl border cursor-pointer space-y-1 transition-all ${
                      isSelected
                        ? 'hs-liquid-panel hs-module-hero-blue border-blue-500/45'
                        : 'hs-glass hover:border-blue-500/30'
                    }`}
                  >
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">{s.role}</span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">{s.sentiment}/100</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{s.name}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">{s.objection}</p>
                  </button>
                );
              })}
            </div>

            <div className="space-y-4">
              <LiquidGlassPanel accent="blue" className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">{activeRoom.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Speaking with: {selectedRole} · {formatMoney(activeRoom.dealValue, activeRoom.currency)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <GlassButton variant="glass" size="sm" onClick={() => setActiveRoom(null)}>
                    All Deals
                  </GlassButton>
                  <GlassButton
                    variant="primary"
                    size="sm"
                    disabled={isEvaluating || activeRoom.messages.length < 3}
                    onClick={evaluate}
                  >
                    {isEvaluating && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Evaluate Deal
                  </GlassButton>
                </div>
              </LiquidGlassPanel>
              {internalNote && (
                <GlassCard className="px-4 py-2.5 text-xs text-blue-700 dark:text-blue-300 border-blue-500/25">
                  Committee note: {internalNote}
                </GlassCard>
              )}
              <GlassCard elevated className="p-5 space-y-3 max-h-[380px] overflow-y-auto">
                {activeRoom.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                      m.sender === 'user'
                        ? 'ml-auto bg-gradient-to-br from-blue-600 to-indigo-600 text-white'
                        : 'hs-neu-inset text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <p
                      className={`text-[10px] mb-1 ${
                        m.sender === 'user' ? 'text-blue-100/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {m.sender === 'user' ? 'You' : m.stakeholderRole || 'Stakeholder'} · {m.timestamp}
                    </p>
                    <p>{m.text}</p>
                  </div>
                ))}
              </GlassCard>
              {error && <p className="text-xs text-rose-500 dark:text-rose-400">{error}</p>}
              <div className="flex gap-2.5">
                <GlassInput
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder={`Address the ${selectedRole}'s concern calmly...`}
                  className="flex-1"
                />
                <GlassButton variant="primary" disabled={isSending || !input.trim()} onClick={send}>
                  <Send className="w-3.5 h-3.5" /> Send
                </GlassButton>
              </div>
              {evalResult && (
                <LiquidGlassPanel accent="emerald" className="p-5 text-xs space-y-2.5">
                  <p className="text-sm font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                    Committee Review Score: {evalResult.score}/100
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">{evalResult.summary}</p>
                  <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                    <div>
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Strengths</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                        {evalResult.strengths.map((x, i) => <li key={i}>{x}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">Gaps</p>
                      <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                        {evalResult.gaps.map((x, i) => <li key={i}>{x}</li>)}
                      </ul>
                    </div>
                  </div>
                </LiquidGlassPanel>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
