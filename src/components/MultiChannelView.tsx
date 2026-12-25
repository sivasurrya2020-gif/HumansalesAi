import React, { useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { MultiChannelThread, MultiChannelType } from '../types';
import { MULTI_CHANNEL_LIST } from '../data/enterpriseConstants';
import { sendMultiChannelTurn } from '../utils/api';
import { GlassButton, GlassCard, GlassInput, GlassModuleHero, GlassProgressRing } from './ui/glass';

interface MultiChannelViewProps {
  threads: MultiChannelThread[];
  onSaveThread: (thread: MultiChannelThread) => Promise<void>;
}

export const MultiChannelView: React.FC<MultiChannelViewProps> = ({ threads, onSaveThread }) => {
  const [activeId, setActiveId] = useState<string>(threads[0]?.id || '');
  const [newName, setNewName] = useState('Jordan Ellis');
  const [newIndustry, setNewIndustry] = useState('Business Coaching');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const active = threads.find((t) => t.id === activeId) || threads[0] || null;

  const createThread = async () => {
    if (!newName.trim()) return;
    const th: MultiChannelThread = {
      id: `mc-${Date.now()}`,
      prospectName: newName.trim(),
      company: `${newIndustry} Prospect (Simulated)`,
      industry: newIndustry,
      personality: 'Skeptical yet curious founder',
      offerValue: 3500,
      currency: 'GBP',
      activeChannel: 'Instagram DM',
      stage: 'Initial Outreach',
      trustScore: 42,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    await onSaveThread(th);
    setActiveId(th.id);
  };

  const switchChannel = async (ch: MultiChannelType) => {
    if (!active) return;
    await onSaveThread({ ...active, activeChannel: ch });
  };

  const send = async () => {
    if (!active || !input.trim() || isSending) return;
    const text = input.trim();
    setInput('');
    const userMsg = {
      id: `mcu-${Date.now()}`,
      sender: 'user' as const,
      channel: active.activeChannel,
      text,
      timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    };
    setIsSending(true);
    setError(null);
    try {
      const res = await sendMultiChannelTurn({
        prospectName: active.prospectName,
        company: active.company,
        industry: active.industry,
        personality: active.personality,
        channel: active.activeChannel,
        stage: active.stage,
        trustScore: active.trustScore,
        history: active.messages,
        userMessage: text,
      });
      await onSaveThread({
        ...active,
        stage: res.nextStage || active.stage,
        trustScore: Math.max(0, Math.min(100, Math.round(res.trustScore))),
        messages: [
          ...active.messages,
          userMsg,
          {
            id: `mcp-${Date.now()}`,
            sender: 'prospect',
            channel: active.activeChannel,
            text: res.reply,
            timestamp: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
          },
        ],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Channel reply failed.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Elite Sales Training · Simulated unified channels (no live Instagram/WhatsApp/LinkedIn APIs connected)"
        title="Multi-Channel Sales Simulator"
        description="Switch effortlessly across DM, LinkedIn, Email, Cold Call, and Video Meeting while the prospect remembers the entire thread."
      />

      <GlassCard elevated className="p-4 flex flex-wrap gap-2.5 items-center text-xs">
        <GlassInput
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Prospect name"
          className="sm:w-52"
        />
        <GlassInput
          value={newIndustry}
          onChange={(e) => setNewIndustry(e.target.value)}
          placeholder="Industry"
          className="sm:w-56"
        />
        <GlassButton variant="primary" size="sm" onClick={createThread}>
          New Prospect Journey
        </GlassButton>
      </GlassCard>

      {active ? (
        <div className="grid lg:grid-cols-[260px_1fr] gap-5 items-start">
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saved Journeys</p>
            {threads.map((t) => {
              const selected = active.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveId(t.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border text-xs cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    selected
                      ? 'bg-blue-600/12 dark:bg-blue-500/20 border-blue-500/50 shadow-sm'
                      : 'hs-glass border-transparent hover:border-slate-300/60 dark:hover:border-white/[0.12]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white truncate">{t.prospectName}</p>
                    <p className="text-slate-500 dark:text-slate-400 truncate">{t.stage}</p>
                  </div>
                  <GlassProgressRing value={t.trustScore} size={42} strokeWidth={4} color="blue" label={`${t.trustScore}`} />
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {MULTI_CHANNEL_LIST.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => switchChannel(ch)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer border transition-all ${
                    active.activeChannel === ch
                      ? 'bg-blue-600/15 dark:bg-blue-500/25 border-blue-500/50 text-slate-900 dark:text-white shadow-sm'
                      : 'hs-neu-control border-transparent text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            <GlassCard elevated className="p-5 space-y-3 min-h-[260px] max-h-[400px] overflow-y-auto">
              {active.messages.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Start on {active.activeChannel}, then switch seamlessly to LinkedIn DM, Email, Cold Call, or Video Meeting — {active.prospectName} remembers the full thread.
                </p>
              ) : (
                active.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-2xl text-xs max-w-[82%] ${
                      m.sender === 'user'
                        ? 'ml-auto bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm'
                        : 'hs-glass text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <p className={`text-[10px] mb-1 ${m.sender === 'user' ? 'text-blue-100' : 'text-blue-600 dark:text-blue-400'}`}>
                      {m.channel} · {m.sender === 'user' ? 'You' : active.prospectName} · {m.timestamp}
                    </p>
                    <p className="leading-relaxed">{m.text}</p>
                  </div>
                ))
              )}
              {isSending && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Waiting for simulated reply…
                </div>
              )}
            </GlassCard>
            {error && <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>}
            <div className="flex gap-2">
              <GlassInput
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && send()}
                placeholder={`Send a simulated ${active.activeChannel} message to ${active.prospectName}...`}
                className="flex-1"
              />
              <GlassButton variant="primary" size="md" disabled={isSending || !input.trim()} onClick={send}>
                <Send className="w-3.5 h-3.5" /> Send
              </GlassButton>
            </div>
          </div>
        </div>
      ) : (
        <GlassCard className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Create a prospect journey above to start messaging across simulated channels.
        </GlassCard>
      )}
    </div>
  );
};
