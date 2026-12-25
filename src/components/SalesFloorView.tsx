import React, { useMemo, useState } from 'react';
import { Calendar, MessageCircle, PhoneCall, Trophy } from 'lucide-react';
import { ActivityRecord, CrmLead, LeadPriority, NavRoute, ProgressStats, TrainingMode } from '../types';
import { SIMULATED_LEADERBOARD_PEERS } from '../data/ultimateConstants';
import { formatMoney } from '../data/constants';
import { GlassButton, GlassCard, GlassKPI, GlassModuleHero, GlassTabs, LiquidGlassPanel } from './ui';

interface SalesFloorViewProps {
  displayName: string;
  leads: CrmLead[];
  activities: ActivityRecord[];
  stats: ProgressStats;
  onUpdateLead: (lead: CrmLead) => Promise<void>;
  onLaunchRoleplay: (lead: CrmLead, mode: TrainingMode) => void;
  onNavigate: (route: NavRoute) => void;
}

export const SalesFloorView: React.FC<SalesFloorViewProps> = ({
  displayName,
  leads,
  activities,
  stats,
  onUpdateLead,
  onLaunchRoleplay,
  onNavigate,
}) => {
  const [queueTab, setQueueTab] = useState<'incoming' | 'follow_up' | 'calendar'>('incoming');

  const todayKey = new Date().toISOString().slice(0, 10);

  const incomingQueue = useMemo(
    () =>
      [...leads]
        .filter((l) => l.dealOutcome === 'Open' && ['New Lead', 'Responded', 'Contacted', 'Qualified'].includes(l.stage))
        .sort((a, b) => {
          const weight: Record<LeadPriority, number> = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
          return weight[b.priority] - weight[a.priority];
        }),
    [leads]
  );

  const followUpQueue = useMemo(
    () =>
      leads
        .filter((l) => l.stage === 'Follow-up Required' || (l.nextFollowUpDate && l.nextFollowUpDate <= todayKey && l.dealOutcome === 'Open'))
        .sort((a, b) => (a.nextFollowUpDate || '').localeCompare(b.nextFollowUpDate || '')),
    [leads, todayKey]
  );

  const appointments = useMemo(
    () => leads.filter((l) => l.appointmentStatus === 'Booked' || l.stage === 'Appointment Booked' || l.stage === 'Call Completed'),
    [leads]
  );

  const leaderboard = useMemo(() => {
    const userRow = {
      name: `${displayName || 'You'} (Your real stats)`,
      role: 'Trainee',
      sessions: stats.totalSessions,
      avgScore: stats.averageScore,
      booked: stats.successfulAppointments,
      isUser: true,
    };
    return [...SIMULATED_LEADERBOARD_PEERS.map((p) => ({ ...p, isUser: false })), userRow].sort(
      (a, b) => b.avgScore - a.avgScore || b.booked - a.booked
    );
  }, [displayName, stats]);

  const liveSituations = [
    { label: 'Two leads replied together', action: 'Prioritise highest urgency in queue', lead: incomingQueue[0] },
    { label: 'Follow-up due today', action: 'Send calm non-pushy message', lead: followUpQueue[0] },
    { label: 'Qualified buyer ready to talk', action: 'Run Closer simulation', lead: appointments[0] },
  ];

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      <GlassModuleHero
        accent="blue"
        kicker="Simulated Sales Floor · Uses Your Real CRM Leads & Saved Activities"
        title="Sales Floor"
        description="Manage incoming leads, urgent follow-ups, and booked calls directly from your saved pipeline with zero background bots."
        rightSlot={
          <GlassButton variant="glass" size="sm" onClick={() => onNavigate('crm')}>
            Open Full CRM
          </GlassButton>
        }
      />

      {/* Live Queue Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassKPI label="Incoming Queue" value={incomingQueue.length} tone="blue" sublabel="Open leads awaiting reply" />
        <GlassKPI label="Follow-ups Due" value={followUpQueue.length} tone="amber" sublabel="Scheduled today or overdue" />
        <GlassKPI label="Appointments" value={appointments.length} tone="emerald" sublabel="Booked or completed" />
        <GlassKPI label="Logged Activities" value={activities.length} tone="violet" sublabel="Saved session actions" />
      </div>

      {/* Priority situations */}
      <div className="grid md:grid-cols-3 gap-4">
        {liveSituations.map((sit) => (
          <GlassCard key={sit.label} lift className="p-5 space-y-2">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{sit.label}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{sit.action}</p>
            {sit.lead ? (
              <button
                type="button"
                onClick={() => onLaunchRoleplay(sit.lead!, sit.label.includes('Follow') ? 'dm_setter' : 'closer')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Handle {sit.lead.name} →
              </button>
            ) : (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Queue currently clear</p>
            )}
          </GlassCard>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Queue & Calendar (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <GlassTabs
            items={[
              { id: 'incoming', label: 'Incoming Queue', count: incomingQueue.length },
              { id: 'follow_up', label: 'Follow-up Queue', count: followUpQueue.length },
              { id: 'calendar', label: 'Appointments', count: appointments.length },
            ]}
            active={queueTab}
            onChange={(id) => setQueueTab(id)}
          />

          <GlassCard elevated className="divide-y divide-slate-200/70 dark:divide-white/[0.06] overflow-hidden">
            {queueTab === 'incoming' && (
              incomingQueue.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  All open leads are handled. Add new leads in the CRM.
                </p>
              ) : (
                incomingQueue.map((lead) => (
                  <div key={lead.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-100/50 dark:hover:bg-white/[0.03] transition-colors">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{lead.name} · {lead.stage}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {lead.industry} · {lead.country} · {formatMoney(lead.estimatedValue, lead.currency)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={lead.priority}
                        onChange={(e) => onUpdateLead({ ...lead, priority: e.target.value as LeadPriority, updatedAt: new Date().toISOString() })}
                        className="px-2.5 py-1.5 rounded-lg hs-neu-inset text-[11px] text-slate-800 dark:text-slate-200 bg-transparent"
                      >
                        {(['Low', 'Medium', 'High', 'Urgent'] as LeadPriority[]).map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                      <GlassButton variant="primary" size="sm" onClick={() => onLaunchRoleplay(lead, 'dm_setter')}>
                        <MessageCircle className="w-3.5 h-3.5" /> Reply
                      </GlassButton>
                      <GlassButton variant="glass" size="sm" onClick={() => onLaunchRoleplay(lead, 'closer')}>
                        <PhoneCall className="w-3.5 h-3.5" /> Call
                      </GlassButton>
                    </div>
                  </div>
                ))
              )
            )}

            {queueTab === 'follow_up' && (
              followUpQueue.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">No urgent follow-ups right now.</p>
              ) : (
                followUpQueue.map((lead) => (
                  <div key={lead.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{lead.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Due: <span className="font-mono">{lead.nextFollowUpDate || 'Today'}</span> · {lead.stage}
                      </p>
                    </div>
                    <GlassButton variant="glass" size="sm" onClick={() => onNavigate('follow_up')}>
                      Practise Follow-up
                    </GlassButton>
                  </div>
                ))
              )
            )}

            {queueTab === 'calendar' && (
              appointments.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No appointments booked yet. Complete a DM Setter session to book one.
                </p>
              ) : (
                appointments.map((lead) => (
                  <div key={lead.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Calendar className="w-4 h-4 text-blue-500 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-white">{lead.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {lead.appointmentStatus} · {lead.nextFollowUpDate || 'Flexible slot'} · {formatMoney(lead.estimatedValue, lead.currency)}
                        </p>
                      </div>
                    </div>
                    <GlassButton variant="primary" size="sm" onClick={() => onLaunchRoleplay(lead, 'closer')}>
                      Run Call
                    </GlassButton>
                  </div>
                ))
              )
            )}
          </GlassCard>
        </div>

        {/* Right rail: Leaderboard + Activity Feed */}
        <div className="space-y-4">
          <LiquidGlassPanel accent="amber" className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Practice Leaderboard</h2>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Benchmarked against fictional AI peers. Your row uses your real saved scores.
            </p>
            <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
              {leaderboard.map((row, i) => (
                <div
                  key={row.name}
                  className={`py-2 flex items-center justify-between gap-2 text-xs ${
                    row.isUser
                      ? 'text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="truncate">{i + 1}. {row.name}</span>
                  <span className="font-mono tabular-nums shrink-0">{row.avgScore}/100</span>
                </div>
              ))}
            </div>
          </LiquidGlassPanel>

          <GlassCard className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Sales Activity Feed</h2>
            {activities.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No saved activities yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {activities.slice(0, 12).map((act) => (
                  <div key={act.id} className="text-xs pb-2 border-b border-slate-200/70 dark:border-white/[0.06] last:border-b-0">
                    <p className="text-slate-800 dark:text-slate-100 font-medium">{act.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{act.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
