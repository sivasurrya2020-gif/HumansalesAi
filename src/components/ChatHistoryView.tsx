import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SavedProspectMemory, SavedSession, TrainingMode } from '../types';
import { formatMoney, getModeLabel } from '../data/constants';
import { Avatar } from './Avatar';
import { GlassButton, GlassCard, GlassModal, GlassModuleHero, GlassTabs } from './ui/glass';

interface ChatHistoryViewProps {
  sessions: SavedSession[];
  prospects: SavedProspectMemory[];
  onOpenReport: (session: SavedSession) => void;
  onContinueSession: (session: SavedSession) => void;
  onReopenProspect: (prospect: SavedProspectMemory) => void;
  onDeleteProspect: (id: string) => void;
  onRenameSession: (id: string, title: string) => void;
  onDeleteSession: (id: string) => void;
  onClearAll: () => void;
  onStartMode: (mode: TrainingMode) => void;
}

type DateFilter = 'all' | 'today' | '7d' | '30d';

const selectCls =
  'px-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500/45';
const optionCls = 'bg-white dark:bg-[#0c0d12] text-slate-900 dark:text-white';

export const ChatHistoryView: React.FC<ChatHistoryViewProps> = ({
  sessions,
  prospects,
  onOpenReport,
  onContinueSession,
  onReopenProspect,
  onDeleteProspect,
  onRenameSession,
  onDeleteSession,
  onClearAll,
  onStartMode,
}) => {
  const [activeTab, setActiveTab] = useState<'sessions' | 'prospects'>('sessions');
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | TrainingMode>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [replaySession, setReplaySession] = useState<SavedSession | null>(null);
  const [replayIdx, setReplayIdx] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);

  useEffect(() => {
    if (!replaySession || !replayPlaying) return;
    if (replayIdx >= replaySession.messages.length) {
      setReplayPlaying(false);
      return;
    }
    const id = window.setTimeout(() => {
      setReplayIdx((i) => i + 1);
    }, 1100);
    return () => window.clearTimeout(id);
  }, [replaySession, replayPlaying, replayIdx]);

  const filtered = useMemo(() => {
    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    return sessions.filter((s) => {
      if (modeFilter !== 'all' && s.mode !== modeFilter) return false;
      const ts = new Date(s.createdAt).getTime();
      if (dateFilter === 'today' && ts < todayStart.getTime()) return false;
      if (dateFilter === '7d' && now - ts > 7 * 86400_000) return false;
      if (dateFilter === '30d' && now - ts > 30 * 86400_000) return false;

      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        (s.title || '').toLowerCase().includes(q) ||
        s.prospect.fullName.toLowerCase().includes(q) ||
        s.industry.toLowerCase().includes(q) ||
        s.personality.toLowerCase().includes(q) ||
        s.difficulty.toLowerCase().includes(q) ||
        s.report.outcomeVerdict.toLowerCase().includes(q) ||
        s.messages.some((m) => m.text.toLowerCase().includes(q))
      );
    });
  }, [sessions, modeFilter, dateFilter, query]);

  const downloadTranscript = (s: SavedSession) => {
    const lines = [
      `HumanSales AI — Conversation Transcript`,
      `Title: ${s.title || `${s.prospect.fullName} — ${s.industry}`}`,
      `Mode: ${s.mode === 'dm_setter' ? 'DM Setter' : s.mode === 'live_call' ? 'Live Voice Call' : 'Text Closer'}`,
      `Prospect: ${s.prospect.fullName} (${s.personality})`,
      `Offer: ${s.industry} (${formatMoney(s.offerPrice, s.currency)}) | Difficulty: ${s.difficulty}`,
      `Score: ${s.report.totalScore}/100 (${s.report.outcomeVerdict})`,
      `Date: ${new Date(s.createdAt).toLocaleString('en-GB')}`,
      '',
      ...s.messages.map((m) => `[${m.timestamp}] ${m.sender === 'user' ? 'You' : s.prospect.fullName}: ${m.text}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `humansales-${s.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const modeLabel = (mode: TrainingMode) => getModeLabel(mode);

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Saved Archive · Persistent IndexedDB & Account Memory"
        title="Chat History & Prospect Memory"
        description="Replay, search, rename, export, or continue every saved DM, consultation call, and live voice session."
        rightSlot={
          sessions.length > 0 ? (
            <div className="flex items-center gap-2">
              {!confirmClearAll ? (
                <GlassButton variant="danger" size="sm" onClick={() => setConfirmClearAll(true)}>
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear history
                </GlassButton>
              ) : (
                <>
                  <GlassButton
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      onClearAll();
                      setConfirmClearAll(false);
                    }}
                  >
                    Confirm clear all
                  </GlassButton>
                  <GlassButton variant="glass" size="sm" onClick={() => setConfirmClearAll(false)}>
                    Cancel
                  </GlassButton>
                </>
              )}
            </div>
          ) : undefined
        }
      />

      {/* Tabs + Filters & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <GlassTabs<'sessions' | 'prospects'>
            active={activeTab}
            onChange={setActiveTab}
            items={[
              { id: 'sessions', label: 'Conversations', count: sessions.length },
              { id: 'prospects', label: 'Prospect Memory', count: prospects.length },
            ]}
          />

          {activeTab === 'sessions' && (
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as 'all' | TrainingMode)}
              aria-label="Filter by module"
              className={selectCls}
            >
              <option value="all" className={optionCls}>All modules</option>
              <option value="dm_setter" className={optionCls}>DM Setter</option>
              <option value="closer" className={optionCls}>High Ticket Closer</option>
              <option value="live_call" className={optionCls}>Live Voice Call</option>
              <option value="cold_calling" className={optionCls}>Cold Calling</option>
              <option value="no_mercy" className={optionCls}>No Mercy Mode</option>
              <option value="competitor" className={optionCls}>Competitor Mode</option>
              <option value="tonality" className={optionCls}>Tonality Trainer</option>
              <option value="audition" className={optionCls}>Setter Audition</option>
              <option value="negotiation" className={optionCls}>Negotiation Lab</option>
              <option value="follow_up" className={optionCls}>Follow-up Mastery</option>
              <option value="english" className={optionCls}>English Fluency</option>
              <option value="discovery_lab" className={optionCls}>Discovery Lab</option>
              <option value="deal_rescue" className={optionCls}>Deal Rescue</option>
              <option value="salary_negotiation" className={optionCls}>Salary Negotiation</option>
              <option value="interview" className={optionCls}>Interview Simulator</option>
            </select>
          )}

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as DateFilter)}
            aria-label="Filter by date"
            className={selectCls}
          >
            <option value="all" className={optionCls}>All dates</option>
            <option value="today" className={optionCls}>Today</option>
            <option value="7d" className={optionCls}>Last 7 days</option>
            <option value="30d" className={optionCls}>Last 30 days</option>
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, niche, message..."
            className="w-full pl-9 pr-3 py-2 rounded-xl hs-neu-inset bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/45"
          />
        </div>
      </div>

      {/* Saved Prospect Memory Tab */}
      {activeTab === 'prospects' ? (
        prospects.length === 0 ? (
          <GlassCard className="px-6 py-16 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">No saved prospect profiles yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Every unique prospect you speak with is stored permanently here with their background, objections, trust level, and conversation memory so you can reopen them anytime.
            </p>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prospects
              .filter(
                (p) =>
                  !query.trim() ||
                  `${p.name} ${p.industry} ${p.country} ${p.occupation}`.toLowerCase().includes(query.toLowerCase())
              )
              .map((p) => (
                <GlassCard key={p.id} elevated lift className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={p.avatarUrl} name={p.name} size="md" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">{p.name}</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {p.occupation} · {p.location}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {p.industry} · Trust {p.trustLevel}/100 · {p.conversationCount} session(s)
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {p.background || p.lastSummary}
                  </p>
                  {p.hiddenObjections.length > 0 && (
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 hs-neu-inset rounded-xl p-3">
                      <span className="text-slate-900 dark:text-white font-semibold">Known objections: </span>
                      {p.hiddenObjections.join(' · ')}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                    <GlassButton variant="primary" size="sm" onClick={() => onReopenProspect(p)}>
                      Speak again with memory
                    </GlassButton>
                    <button
                      type="button"
                      onClick={() => onDeleteProspect(p.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/15 text-slate-400 hover:text-red-500 cursor-pointer transition-colors"
                      aria-label={`Delete prospect ${p.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </GlassCard>
              ))}
          </div>
        )
      ) : filtered.length === 0 ? (
        <GlassCard className="px-6 py-16 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {sessions.length === 0 ? 'No saved conversations yet' : 'No conversations match your filters'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {sessions.length === 0
              ? 'Every completed DM Setter chat, Closer call, and Live Voice Call is saved here automatically so you can replay, rename, or continue anytime.'
              : 'Try clearing the search query or switching your date and mode filters.'}
          </p>
          {sessions.length === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <GlassButton variant="primary" size="sm" onClick={() => onStartMode('dm_setter')}>
                Start DM Setter
              </GlassButton>
              <GlassButton variant="glass" size="sm" onClick={() => onStartMode('live_call')}>
                Start Live Voice Call
              </GlassButton>
            </div>
          )}
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const displayTitle = s.title || `${s.prospect.fullName} — ${s.industry}`;
            const isEditing = editingId === s.id;
            const isConfirmDel = confirmDeleteId === s.id;

            return (
              <GlassCard key={s.id} elevated lift className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <Avatar src={s.prospect.avatarUrl} name={s.prospect.fullName} size="md" />
                    <div className="min-w-0 flex-1 space-y-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2 max-w-md">
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                onRenameSession(s.id, editDraft);
                                setEditingId(null);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="flex-1 px-2.5 py-1 rounded-lg hs-neu-inset bg-transparent border border-blue-500 text-sm text-slate-900 dark:text-white focus:outline-none"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onRenameSession(s.id, editDraft);
                              setEditingId(null);
                            }}
                            className="p-1.5 rounded-lg bg-blue-600 text-white cursor-pointer"
                            aria-label="Save name"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-300 cursor-pointer"
                            aria-label="Cancel rename"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <h2 className="text-[15px] font-semibold text-slate-900 dark:text-white truncate">
                          {displayTitle}
                        </h2>
                      )}

                      <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                        {modeLabel(s.mode)} · {formatMoney(s.offerPrice, s.currency)} · {s.market || 'UK'} · {s.difficulty} · {s.personality}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {new Date(s.createdAt).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {s.messages.length} messages · {s.report.outcomeVerdict}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                      {s.report.totalScore}
                      <span className="text-xs font-normal text-slate-400 dark:text-slate-500">/100</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{s.report.outcomeVerdict}</p>
                  </div>
                </div>

                {/* Action Controls */}
                <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <GlassButton variant="primary" size="sm" onClick={() => onOpenReport(s)}>
                      View report
                    </GlassButton>
                    <GlassButton
                      variant="glass"
                      size="sm"
                      onClick={() => {
                        setReplaySession(s);
                        setReplayIdx(1);
                        setReplayPlaying(true);
                      }}
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      Replay
                    </GlassButton>
                    {(s.mode === 'dm_setter' || s.mode === 'closer') && (
                      <GlassButton variant="glass" size="sm" onClick={() => onContinueSession(s)}>
                        Continue chat
                      </GlassButton>
                    )}
                    <GlassButton variant="ghost" size="sm" onClick={() => downloadTranscript(s)}>
                      <Download className="w-3.5 h-3.5" />
                      Transcript
                    </GlassButton>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(s.id);
                        setEditDraft(displayTitle);
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      title="Rename conversation"
                      aria-label="Rename conversation"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {!isConfirmDel ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/15 text-slate-500 dark:text-slate-400 hover:text-red-500 cursor-pointer"
                        title="Delete conversation"
                        aria-label="Delete conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <GlassButton
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            onDeleteSession(s.id);
                            setConfirmDeleteId(null);
                          }}
                        >
                          Delete
                        </GlassButton>
                        <GlassButton variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </GlassButton>
                      </div>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Liquid Glass Replay Modal */}
      <GlassModal
        open={Boolean(replaySession)}
        onClose={() => {
          setReplayPlaying(false);
          setReplaySession(null);
        }}
        title={replaySession ? `Replay · ${replaySession.title || replaySession.prospect.fullName}` : ''}
        subtitle={
          replaySession
            ? `Message ${Math.min(replayIdx, replaySession.messages.length)} of ${replaySession.messages.length}`
            : ''
        }
      >
        {replaySession && (
          <div className="flex flex-col h-[62vh]">
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {replaySession.messages.slice(0, replayIdx).map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'} gap-0.5 animate-fade-up`}
                >
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 px-1 tabular-nums">
                    {m.sender === 'user' ? 'You' : replaySession.prospect.fullName} · {m.timestamp}
                  </span>
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm'
                        : 'hs-glass text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200/70 dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GlassButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    if (replayIdx >= replaySession.messages.length) {
                      setReplayIdx(1);
                      setReplayPlaying(true);
                    } else {
                      setReplayPlaying((p) => !p);
                    }
                  }}
                >
                  {replayPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {replayPlaying ? 'Pause' : replayIdx >= replaySession.messages.length ? 'Restart' : 'Play'}
                </GlassButton>
                <GlassButton
                  variant="glass"
                  size="sm"
                  onClick={() => {
                    setReplayPlaying(false);
                    setReplayIdx(0);
                  }}
                  aria-label="Reset replay"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </GlassButton>
              </div>
              <button
                type="button"
                onClick={() => setReplayIdx(replaySession.messages.length)}
                className="text-xs text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
              >
                Show all
              </button>
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
