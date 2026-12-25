import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  Info,
  Link2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  Shield,
  XCircle,
} from 'lucide-react';
import {
  APPOINTMENT_SCENARIOS,
  APPOINTMENT_SEQUENCE_STEPS,
  COMMON_TIMEZONES,
} from '../../data/phase5Data';
import {
  AppointmentBookingRecord,
  AppointmentEvaluation,
  AppointmentSequenceStage,
  AppointmentTurn,
  CalendlyAvailableSlot,
  CalendlyEventType,
  CalendlyScheduledEvent,
  CalendlyStatus,
  Phase5AppointmentsProgress,
} from '../../types/phase5';
import {
  cancelCalendlyEvent,
  createCalendlySchedulingLink,
  evaluatePhase5Appointment,
  fetchCalendlyAvailability,
  fetchCalendlyEvents,
  fetchCalendlyEventTypes,
  fetchCalendlyStatus,
  sendPhase5AppointmentTurn,
} from '../../utils/api';
import { GlassButton, GlassCard } from '../ui';

interface AppointmentBookingStudioViewProps {
  progress: Phase5AppointmentsProgress;
  onSaveProgress: (next: Phase5AppointmentsProgress) => void;
}

function nowHHMM(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function formatInTimezone(iso: string, tz: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const AppointmentBookingStudioView: React.FC<AppointmentBookingStudioViewProps> = ({
  progress,
  onSaveProgress,
}) => {
  const [tab, setTab] = useState<'simulator' | 'calendly' | 'history'>('simulator');

  // Timezone options including local browser timezone
  const localTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }, []);
  const timezoneOptions = useMemo(() => {
    const set = new Set([localTz, ...COMMON_TIMEZONES]);
    return Array.from(set);
  }, [localTz]);

  // ── Practice Simulator State ──
  const [scenarioId, setScenarioId] = useState(APPOINTMENT_SCENARIOS[0].id);
  const scenario = useMemo(
    () => APPOINTMENT_SCENARIOS.find((s) => s.id === scenarioId) || APPOINTMENT_SCENARIOS[0],
    [scenarioId]
  );
  const [simActive, setSimActive] = useState(false);
  const [turns, setTurns] = useState<AppointmentTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [currentStage, setCurrentStage] = useState<AppointmentSequenceStage>('opening');
  const [coachNote, setCoachNote] = useState<string>('');
  const [setterTz, setSetterTz] = useState(localTz);
  const [practiceSlotDate, setPracticeSlotDate] = useState(() => {
    const d = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    return `${d.toISOString().slice(0, 10)}T14:00`;
  });
  const [sending, setSending] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<AppointmentEvaluation | null>(null);

  // ── Calendly Real Integration State ──
  const [calStatus, setCalStatus] = useState<
    (CalendlyStatus & { recentWebhooks?: { receivedAt: string; event: string; eventUri?: string; status?: string }[] }) | null
  >(null);
  const [calLoading, setCalLoading] = useState(false);
  const [calError, setCalError] = useState<string | null>(null);
  const [eventTypes, setEventTypes] = useState<CalendlyEventType[]>([]);
  const [selectedEventTypeUri, setSelectedEventTypeUri] = useState('');
  const [slots, setSlots] = useState<CalendlyAvailableSlot[]>([]);
  const [calEvents, setCalEvents] = useState<CalendlyScheduledEvent[]>([]);
  const [calTz, setCalTz] = useState(localTz);
  const [inviteeAgreed, setInviteeAgreed] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [calActionMsg, setCalActionMsg] = useState<string | null>(null);
  const [showCalendlySetup, setShowCalendlySetup] = useState(false);

  const loadCalendly = async () => {
    setCalLoading(true);
    setCalError(null);
    setCalActionMsg(null);
    try {
      const status = await fetchCalendlyStatus();
      setCalStatus(status);
      if (status.configured && !status.error) {
        const [etRes, evRes] = await Promise.all([fetchCalendlyEventTypes(), fetchCalendlyEvents()]);
        setEventTypes(etRes.eventTypes || []);
        setCalEvents(evRes.events || []);
        if (!selectedEventTypeUri && etRes.eventTypes?.length) {
          setSelectedEventTypeUri(etRes.eventTypes[0].uri);
        }
      } else {
        setEventTypes([]);
        setCalEvents([]);
        setSlots([]);
        setGeneratedLink(null);
      }
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Unable to check Calendly status.');
    } finally {
      setCalLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'calendly' && !calStatus && !calLoading) {
      void loadCalendly();
    }
  }, [tab]);

  const startPractice = () => {
    setSimError(null);
    setEvaluation(null);
    setCoachNote('Open warmly, respect their context, and explore their situation before offering a call.');
    setCurrentStage('opening');
    setDraft('');
    setTurns([
      {
        id: `apt-open-${Date.now()}`,
        sender: 'prospect',
        text: scenario.openingMessage,
        timestamp: nowHHMM(),
        stage: 'opening',
      },
    ]);
    setSimActive(true);
  };

  const sendPracticeMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    const userTurn: AppointmentTurn = {
      id: `apt-u-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: nowHHMM(),
    };
    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setDraft('');
    setSending(true);
    setSimError(null);
    try {
      const res = await sendPhase5AppointmentTurn({
        scenario,
        history: turns,
        userMessage: text,
        currentStage,
        selectedTimezone: setterTz,
      });
      setCurrentStage(res.stage);
      setCoachNote(res.coachNote || '');
      setTurns((prev) => [
        ...prev,
        {
          id: `apt-p-${Date.now()}`,
          sender: 'prospect',
          text: res.reply,
          timestamp: nowHHMM(),
          stage: res.stage,
          reactionType: res.reactionType,
        },
      ]);
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Could not reach prospect simulator.');
    } finally {
      setSending(false);
    }
  };

  const savePracticeBooking = (status: AppointmentBookingRecord['status']) => {
    const iso = practiceSlotDate ? new Date(practiceSlotDate).toISOString() : undefined;
    const rec: AppointmentBookingRecord = {
      id: `prac-${Date.now()}`,
      kind: 'practice',
      status,
      prospectName: scenario.prospectName,
      scenarioTitle: scenario.title,
      timezone: setterTz,
      scheduledIso: status === 'confirmed' ? iso : undefined,
      notes: `Simulated ${scenario.channel} booking (${scenario.prospectTimezone} prospect timezone).`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSaveProgress({
      ...progress,
      bookings: [rec, ...progress.bookings].slice(0, 60),
      lastUpdatedAt: new Date().toISOString(),
    });
    setCoachNote(`Practice record saved as "${status}" (this is a simulated booking, not a real calendar invite).`);
  };

  const handleEvaluatePractice = async () => {
    if (turns.filter((t) => t.sender === 'user').length === 0) return;
    setEvaluating(true);
    setSimError(null);
    try {
      const result = await evaluatePhase5Appointment({
        scenario,
        turns,
        bookingSummary: `Current stage: ${currentStage}; Setter timezone: ${setterTz}; Slot draft: ${practiceSlotDate}`,
      });
      setEvaluation(result);
      onSaveProgress({
        ...progress,
        practices: [
          {
            id: `ap-${Date.now()}`,
            scenarioId: scenario.id,
            scenarioTitle: scenario.title,
            prospectName: scenario.prospectName,
            outcome: result.outcome,
            overallScore: Math.round(result.overallScore),
            evaluation: result,
            createdAt: new Date().toISOString(),
          },
          ...progress.practices,
        ].slice(0, 40),
        lastUpdatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setSimError(err instanceof Error ? err.message : 'Unable to evaluate appointment conversation.');
    } finally {
      setEvaluating(false);
    }
  };

  const loadAvailability = async () => {
    if (!selectedEventTypeUri) return;
    setCalLoading(true);
    setCalError(null);
    try {
      const start = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const end = new Date(Date.now() + 6 * 24 * 60 * 60 * 1000).toISOString();
      const res = await fetchCalendlyAvailability({
        eventTypeUri: selectedEventTypeUri,
        startTime: start,
        endTime: end,
      });
      setSlots(res.slots || []);
      setCalActionMsg(`Loaded ${res.slots?.length || 0} open Calendly slots (shown in ${calTz}).`);
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not fetch availability.');
    } finally {
      setCalLoading(false);
    }
  };

  const handleGenerateRealLink = async () => {
    if (!selectedEventTypeUri || !inviteeAgreed) return;
    setCalLoading(true);
    setCalError(null);
    setGeneratedLink(null);
    try {
      const res = await createCalendlySchedulingLink({
        eventTypeUri: selectedEventTypeUri,
        inviteeAgreed: true,
      });
      setGeneratedLink(res.bookingUrl);
      const et = eventTypes.find((x) => x.uri === selectedEventTypeUri);
      const rec: AppointmentBookingRecord = {
        id: `cal-link-${Date.now()}`,
        kind: 'calendly',
        status: 'pending_link',
        prospectName: 'Invitee (pending confirmation)',
        scenarioTitle: et?.name || 'Calendly Event',
        eventTypeName: et?.name,
        timezone: calTz,
        schedulingUrl: res.bookingUrl,
        notes: 'Single-use official Calendly scheduling link created. Real booking confirms only once invitee completes it.',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      onSaveProgress({
        ...progress,
        bookings: [rec, ...progress.bookings].slice(0, 60),
        lastUpdatedAt: new Date().toISOString(),
      });
      setCalActionMsg('Single-use Calendly link created. The appointment is only confirmed after the invitee books it.');
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not create Calendly scheduling link.');
    } finally {
      setCalLoading(false);
    }
  };

  const handleCancelRealEvent = async (ev: CalendlyScheduledEvent) => {
    setCalLoading(true);
    setCalError(null);
    try {
      await cancelCalendlyEvent(ev.uuid, 'Cancelled via HumanSales AI');
      setCalActionMsg(`Cancelled "${ev.name}" via Calendly API.`);
      const evRes = await fetchCalendlyEvents();
      setCalEvents(evRes.events || []);
    } catch (err) {
      setCalError(err instanceof Error ? err.message : 'Could not cancel Calendly event.');
    } finally {
      setCalLoading(false);
    }
  };

  const stageIndex = APPOINTMENT_SEQUENCE_STEPS.findIndex((s) => s.id === currentStage);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <GlassCard className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            <CalendarCheck className="w-4 h-4" />
            <span>Phase 5 · Appointment Setting &amp; Calendly</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Appointment Booking Studio
          </h1>
          <p className="text-sm text-[#475569]">
            Practise the 13-step DM appointment-setting flow with realistic prospects who may hesitate,
            ask questions, or decline — or connect optional server-side Calendly APIs for real scheduling.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'simulator', label: 'Practice Simulator' },
            { id: 'calendly', label: 'Real Calendly' },
            { id: 'history', label: `Bookings (${progress.bookings.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                tab === item.id
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white/80 text-[#334155] border-slate-200 hover:bg-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {tab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Scenario selector & 13-step sequence */}
          <div className="lg:col-span-4 space-y-4">
            <GlassCard className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-[#0F172A]">Practice Scenario</h2>
                <span className="text-[11px] font-semibold text-[#D97706] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                  Practice Booking
                </span>
              </div>
              <div className="space-y-1.5">
                {APPOINTMENT_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setScenarioId(sc.id);
                      setSimActive(false);
                      setEvaluation(null);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                      sc.id === scenarioId
                        ? 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
                        : 'bg-white/75 border-slate-200/80 text-[#334155] hover:bg-white'
                    }`}
                  >
                    <p className="font-bold">{sc.title}</p>
                    <p className="text-[11px] text-[#64748B]">
                      {sc.channel} · {sc.prospectTimezone} · {sc.difficulty}
                    </p>
                  </button>
                ))}
              </div>
              <GlassButton type="button" onClick={startPractice} className="w-full">
                <MessageCircle className="w-4 h-4" />
                {simActive ? 'Restart Practice Thread' : 'Start Practice Conversation'}
              </GlassButton>
            </GlassCard>

            <GlassCard className="p-5 space-y-2.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-wide text-[#64748B]">
                13-Step Setting Sequence
              </h3>
              <ol className="space-y-1 text-xs">
                {APPOINTMENT_SEQUENCE_STEPS.map((st, idx) => {
                  const done = stageIndex > idx || (currentStage === 'completed' && idx <= 12);
                  const active = currentStage === st.id;
                  return (
                    <li
                      key={st.id}
                      className={`flex items-center gap-2 px-2.5 py-1 rounded-lg ${
                        active
                          ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                          : done
                          ? 'text-emerald-700'
                          : 'text-[#64748B]'
                      }`}
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${done || active ? 'opacity-100' : 'opacity-30'}`} />
                      <span>{st.label}</span>
                    </li>
                  );
                })}
              </ol>
            </GlassCard>
          </div>

          {/* Chat & Evaluation column */}
          <div className="lg:col-span-8 space-y-4">
            {!simActive ? (
              <GlassCard className="p-8 space-y-3 text-center">
                <CalendarClock className="w-8 h-8 text-[#2563EB] mx-auto" />
                <h2 className="font-display text-lg font-bold text-[#0F172A]">{scenario.title}</h2>
                <p className="text-sm text-[#475569] max-w-xl mx-auto">{scenario.context}</p>
                <p className="text-xs text-[#64748B]">
                  Offer: <strong>{scenario.offerName}</strong> · Prospect TZ: <strong>{scenario.prospectTimezone}</strong>
                </p>
                <div className="pt-2">
                  <GlassButton onClick={startPractice}>Start DM Practice</GlassButton>
                </div>
              </GlassCard>
            ) : (
              <>
                <GlassCard className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                    <div>
                      <p className="font-bold text-sm text-[#0F172A]">
                        {scenario.prospectName} · {scenario.prospectRole}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {scenario.channel} · Prospect timezone: {scenario.prospectTimezone} · Stage:{' '}
                        <strong className="text-[#2563EB]">{currentStage.replace(/_/g, ' ')}</strong>
                      </p>
                    </div>
                    <GlassButton variant="glass" size="sm" onClick={handleEvaluatePractice} disabled={evaluating}>
                      {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      Evaluate Conversation
                    </GlassButton>
                  </div>

                  {coachNote && (
                    <div className="rounded-xl bg-[#EFF6FF]/75 border border-[#BFDBFE] px-3.5 py-2 text-xs text-[#1E3A8A] flex items-start gap-2">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#2563EB]" />
                      <span>{coachNote}</span>
                    </div>
                  )}

                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {turns.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-2xl p-3.5 border text-xs max-w-[88%] ${
                          t.sender === 'user'
                            ? 'ml-auto bg-[#2563EB] text-white border-[#2563EB]'
                            : 'bg-white/90 text-[#0F172A] border-slate-200'
                        }`}
                      >
                        <div className={`flex items-center justify-between gap-3 text-[10px] mb-1 ${t.sender === 'user' ? 'text-blue-100' : 'text-[#64748B]'}`}>
                          <span className="font-semibold">{t.sender === 'user' ? 'You (DM Setter)' : scenario.prospectName}</span>
                          <span>{t.timestamp}</span>
                        </div>
                        <p className="leading-relaxed">{t.text}</p>
                        {t.reactionType && t.sender === 'prospect' && (
                          <p className="text-[10px] text-[#64748B] mt-1">Signal: {t.reactionType.replace(/_/g, ' ')}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {simError && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">{simError}</p>
                  )}

                  <form onSubmit={sendPracticeMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={sending}
                      placeholder="Write your natural DM reply..."
                      className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/25"
                    />
                    <GlassButton type="submit" disabled={!draft.trim() || sending}>
                      {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      Send
                    </GlassButton>
                  </form>

                  {/* Practice Slot & Timezone Confirmation Bar */}
                  <div className="pt-3 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs items-end">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                        Setter Timezone
                      </label>
                      <select
                        value={setterTz}
                        onChange={(e) => setSetterTz(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A]"
                      >
                        {timezoneOptions.map((tz) => (
                          <option key={tz} value={tz}>
                            {tz}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#64748B] mb-1">
                        Proposed Date/Time (Practice)
                      </label>
                      <input
                        type="datetime-local"
                        value={practiceSlotDate}
                        onChange={(e) => setPracticeSlotDate(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs text-[#0F172A]"
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <GlassButton
                        type="button"
                        size="sm"
                        variant="emerald"
                        className="flex-1"
                        onClick={() => savePracticeBooking('confirmed')}
                      >
                        Log Practice Book
                      </GlassButton>
                      <GlassButton
                        type="button"
                        size="sm"
                        variant="glass"
                        onClick={() => savePracticeBooking('declined')}
                      >
                        Declined
                      </GlassButton>
                    </div>
                  </div>
                </GlassCard>

                {evaluation && (
                  <GlassCard className="p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
                          Practice Evaluation · Outcome: {evaluation.outcome}
                        </p>
                        <p className="text-sm text-[#0F172A] mt-1">{evaluation.summary}</p>
                      </div>
                      <div className="font-mono text-3xl font-bold text-[#2563EB] tabular-nums">
                        {Math.round(evaluation.overallScore)}/100
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                      {[
                        { label: 'Conversation', val: evaluation.conversationQuality },
                        { label: 'Qualification', val: evaluation.qualificationScore },
                        { label: 'Timing', val: evaluation.timingScore },
                        { label: 'Naturalness', val: evaluation.naturalnessScore },
                        { label: 'Booking Acc.', val: evaluation.bookingAccuracy },
                      ].map((m) => (
                        <div key={m.label} className="rounded-xl bg-white/80 border border-slate-200 p-2.5">
                          <p className="text-[10px] text-[#64748B] font-semibold">{m.label}</p>
                          <p className="font-mono text-lg font-bold text-[#0F172A] tabular-nums">
                            {Math.round(m.val)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-1">
                        <p className="font-bold text-emerald-800">Strengths</p>
                        {evaluation.strengths.map((s, i) => (
                          <p key={i} className="text-[#334155]">· {s}</p>
                        ))}
                      </div>
                      <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-1">
                        <p className="font-bold text-amber-800">Gaps to sharpen</p>
                        {evaluation.gaps.map((g, i) => (
                          <p key={i} className="text-[#334155]">· {g}</p>
                        ))}
                      </div>
                    </div>
                  </GlassCard>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'calendly' && (
        <div className="space-y-5">
          <GlassCard className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-[#2563EB]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-[#0F172A]">
                      Optional Real Calendly Integration
                    </h2>
                    {!calLoading && (!calStatus?.configured || calStatus?.error || calError) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold">
                        <XCircle className="w-3 h-3" />
                        Calendly Not Connected
                      </span>
                    )}
                    {!calLoading && calStatus?.configured && !calStatus?.error && !calError && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold">
                        <CheckCircle2 className="w-3 h-3" />
                        Connected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Optional feature — HumanSales AI works fully without Calendly. Credentials stay strictly on the server.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {(!calStatus?.configured || calStatus?.error) && (
                  <GlassButton
                    variant="primary"
                    size="sm"
                    onClick={() => setShowCalendlySetup((prev) => !prev)}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Connect Calendly
                  </GlassButton>
                )}
                <GlassButton variant="glass" size="sm" onClick={() => void loadCalendly()} disabled={calLoading}>
                  {calLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Check Connection
                </GlassButton>
              </div>
            </div>

            {calLoading && !calStatus && (
              <div className="flex items-center gap-2 text-xs text-[#64748B] py-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                Checking optional Calendly connection...
              </div>
            )}

            {calError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">{calError}</p>
            )}
            {calStatus?.error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
                {calStatus.error}
              </p>
            )}
            {calActionMsg && (
              <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">{calActionMsg}</p>
            )}

            {(!calStatus?.configured || calStatus?.error) && !calLoading && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3 text-xs text-[#334155]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-amber-900">Calendly Not Connected</p>
                    <p className="text-xs text-[#475569] mt-0.5">
                      {calStatus?.configured && calStatus?.error
                        ? 'Your saved Calendly credentials could not be verified. All practice simulators continue to work normally.'
                        : 'Calendly is optional. All practice simulators, voice/video calls, and academies work without connecting Calendly.'}
                    </p>
                  </div>
                </div>

                {showCalendlySetup && (
                  <div className="pt-2 border-t border-amber-200/80 space-y-2.5">
                    <p className="font-semibold text-amber-900">Setup Instructions (Server-Side Only)</p>
                    <ol className="list-decimal list-inside space-y-1.5 leading-relaxed text-[#334155]">
                      <li>
                        Open your Calendly account at <strong>Integrations &rarr; API &amp; Webhooks</strong> and generate a Personal Access Token.
                      </li>
                      <li>
                        In Google AI Studio, open <strong>Settings &rarr; Secrets</strong> and add these optional server-side variables (do not paste tokens into the app UI):
                      </li>
                    </ol>
                    <ul className="space-y-1 font-mono bg-white/80 rounded-xl p-3 border border-amber-200/80 text-[11px]">
                      <li>CALENDLY_API_TOKEN (required for real Calendly API v2 sync)</li>
                      <li>CALENDLY_WEBHOOK_SIGNING_KEY (optional, for signed webhook verification on POST /api/calendly/webhook)</li>
                    </ul>
                    <p className="text-[11px] text-[#64748B]">
                      After saving secrets and restarting the preview, click <strong>Check Connection</strong>. Direct silent booking without invitee action is restricted by Calendly’s API design; this app uses official single-use scheduling links so no real person is ever booked without their explicit agreement.
                    </p>
                  </div>
                )}
              </div>
            )}

            {calStatus?.configured && !calStatus.error && calStatus.user && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
                <div className="lg:col-span-5 space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs space-y-1">
                    <span className="inline-block font-semibold text-emerald-800">Connected · Real Calendly Account</span>
                    <p className="font-bold text-[#0F172A] text-sm">{calStatus.user.name}</p>
                    <p className="text-[#475569]">{calStatus.user.email}</p>
                    <p className="text-[#64748B]">Account timezone: {calStatus.user.timezone}</p>
                    <p className="text-[#64748B]">
                      Webhook signature verification: {calStatus.webhookConfigured ? 'Configured' : 'Not configured'}
                    </p>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="block font-semibold text-[#0F172A]">Event Type</label>
                    <select
                      value={selectedEventTypeUri}
                      onChange={(e) => setSelectedEventTypeUri(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
                    >
                      {eventTypes.map((et) => (
                        <option key={et.uri} value={et.uri}>
                          {et.name} ({et.duration} min)
                        </option>
                      ))}
                    </select>

                    <label className="block font-semibold text-[#0F172A] pt-1">Display Timezone</label>
                    <select
                      value={calTz}
                      onChange={(e) => setCalTz(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-[#0F172A]"
                    >
                      {timezoneOptions.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>

                    <GlassButton variant="glass" size="sm" className="w-full mt-2" onClick={() => void loadAvailability()} disabled={!selectedEventTypeUri || calLoading}>
                      <Clock className="w-3.5 h-3.5" />
                      Load Available Slots (Next 6 Days)
                    </GlassButton>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white/80 p-3.5 space-y-2.5 text-xs">
                    <label className="flex items-start gap-2 cursor-pointer text-[#334155]">
                      <input
                        type="checkbox"
                        checked={inviteeAgreed}
                        onChange={(e) => setInviteeAgreed(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I confirm the invitee explicitly agreed to receive a <strong>Real Booking</strong> link.
                      </span>
                    </label>
                    <GlassButton
                      size="sm"
                      className="w-full"
                      disabled={!selectedEventTypeUri || !inviteeAgreed || calLoading}
                      onClick={() => void handleGenerateRealLink()}
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      Create Official Single-Use Booking Link
                    </GlassButton>
                    {generatedLink && isSafeHttpsUrl(generatedLink) && (
                      <div className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] p-2.5 space-y-1">
                        <p className="font-semibold text-[#1E3A8A]">Single-use link ready:</p>
                        <div className="flex items-center gap-2">
                          <a
                            href={generatedLink}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#2563EB] underline truncate flex-1"
                          >
                            {generatedLink}
                          </a>
                          <button
                            type="button"
                            onClick={() => void navigator.clipboard?.writeText(generatedLink)}
                            className="p-1 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                            title="Copy link"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-[#2563EB]" />
                      Live Open Time Slots ({slots.length})
                    </h3>
                    {slots.length === 0 ? (
                      <p className="text-xs text-[#64748B]">Click &ldquo;Load Available Slots&rdquo; to query Calendly availability.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                        {slots.slice(0, 24).map((slot) => (
                          <div key={slot.startTime} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                            <p className="font-semibold text-[#0F172A]">{formatInTimezone(slot.startTime, calTz)}</p>
                            <p className="text-[10px] text-[#64748B]">{calTz} · {slot.status}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white/80 p-4 space-y-2.5">
                    <h3 className="font-display text-sm font-bold text-[#0F172A]">
                      Scheduled Real Calendly Events ({calEvents.length})
                    </h3>
                    {calEvents.length === 0 ? (
                      <p className="text-xs text-[#64748B]">No scheduled events returned yet.</p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {calEvents.map((ev) => (
                          <div key={ev.uri} className="rounded-xl border border-slate-200 bg-white p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-[#0F172A]">{ev.name}</p>
                              <p className="text-[11px] text-[#64748B]">
                                {formatInTimezone(ev.startTime, calTz)} ({calTz}) · Status:{' '}
                                <span className={ev.status === 'active' ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
                                  {ev.status}
                                </span>
                              </p>
                            </div>
                            {ev.status === 'active' && (
                              <GlassButton variant="danger" size="sm" onClick={() => void handleCancelRealEvent(ev)}>
                                <XCircle className="w-3.5 h-3.5" />
                                Cancel
                              </GlassButton>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      )}

      {tab === 'history' && (
        <GlassCard className="p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Booking &amp; Practice History ({progress.bookings.length})
          </h2>
          {progress.bookings.length === 0 ? (
            <p className="text-sm text-[#64748B]">No practice or Calendly bookings logged yet.</p>
          ) : (
            <div className="space-y-2.5">
              {progress.bookings.map((b) => (
                <div key={b.id} className="rounded-xl border border-slate-200 bg-white/80 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          b.kind === 'calendly'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {b.kind === 'calendly' ? 'Real Booking (Calendly)' : 'Practice Booking'}
                      </span>
                      <span className="font-bold text-[#0F172A]">{b.scenarioTitle}</span>
                    </div>
                    <p className="text-[#475569]">
                      {b.prospectName} · {b.timezone}
                      {b.scheduledIso ? ` · ${formatInTimezone(b.scheduledIso, b.timezone)}` : ''}
                    </p>
                    {b.notes && <p className="text-[11px] text-[#64748B]">{b.notes}</p>}
                  </div>
                  <span className="font-semibold capitalize text-[#2563EB]">{b.status.replace(/_/g, ' ')}</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}
    </div>
  );
};
