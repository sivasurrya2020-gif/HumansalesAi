import React, { useMemo, useState } from 'react';
import {
  Calendar,
  GripVertical,
  MessageCircle,
  PhoneCall,
  PhoneOutgoing,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ActivityRecord,
  CrmDealStage,
  CrmLead,
  CurrencyCode,
  LeadPriority,
  MarketCountry,
  TrainingMode,
} from '../types';
import { CRM_PIPELINE_STAGES, LEAD_SOURCES } from '../data/ultimateConstants';
import { formatMoney, getCurrencyForMarket, INDUSTRIES, MARKETS, PERSONALITIES } from '../data/constants';
import { Button, Card, EmptyState } from './ui/primitives';
import { FunnelChart, GlassButton, GlassCard, GlassChartContainer, GlassKPI, GlassModuleHero } from './ui';
import { ModuleSceneSlot } from './three/ModuleSceneSlot';

interface CrmViewProps {
  leads: CrmLead[];
  activities: ActivityRecord[];
  onSaveLead: (lead: CrmLead) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
  onLaunchRoleplay: (lead: CrmLead, mode: TrainingMode) => void;
}

const EMPTY_LEAD = (): CrmLead => ({
  id: `lead-${Date.now()}`,
  name: '',
  company: '',
  role: 'Founder',
  source: 'Instagram DM',
  industry: 'Business Coaching',
  country: 'UK',
  currency: 'GBP',
  email: '',
  phone: '',
  status: 'Active',
  stage: 'New Lead',
  priority: 'Medium',
  estimatedValue: 3000,
  nextFollowUpDate: new Date().toISOString().slice(0, 10),
  appointmentStatus: 'None',
  dealOutcome: 'Open',
  personality: PERSONALITIES[0],
  objectionHistory: [],
  notes: [],
  sessionIds: [],
  isDemoSample: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

const PRIORITY_DOT: Record<LeadPriority, string> = {
  Low: 'bg-slate-400',
  Medium: 'bg-blue-500',
  High: 'bg-amber-500',
  Urgent: 'bg-red-500',
};

export const CrmView: React.FC<CrmViewProps> = ({
  leads,
  activities,
  onSaveLead,
  onDeleteLead,
  onLaunchRoleplay,
}) => {
  const [viewMode, setViewMode] = useState<'table' | 'pipeline'>('pipeline');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | CrmDealStage>('all');
  const [countryFilter, setCountryFilter] = useState<'all' | MarketCountry>('all');
  const [industryFilter, setIndustryFilter] = useState<'all' | string>('all');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [newNoteText, setNewNoteText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<CrmDealStage | null>(null);

  const selectedLead = useMemo(() => leads.find((l) => l.id === selectedLeadId) || null, [leads, selectedLeadId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'all' && l.stage !== stageFilter) return false;
      if (countryFilter !== 'all' && l.country !== countryFilter) return false;
      if (industryFilter !== 'all' && l.industry !== industryFilter) return false;
      if (q) {
        return (
          l.name.toLowerCase().includes(q) ||
          (l.company || '').toLowerCase().includes(q) ||
          l.industry.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, search, stageFilter, countryFilter, industryFilter]);

  const openCount = leads.filter((l) => l.dealOutcome === 'Open').length;
  const bookedCount = leads.filter((l) => l.appointmentStatus === 'Booked' || l.stage === 'Appointment Booked').length;
  const wonCount = leads.filter((l) => l.stage === 'Won').length;
  const followUpCount = leads.filter((l) => l.stage === 'Follow-up Required').length;

  const uniqueIndustries = useMemo(() => Array.from(new Set(leads.map((l) => l.industry))).sort(), [leads]);

  const handleStageChange = async (lead: CrmLead, stage: CrmDealStage) => {
    if (lead.stage === stage) return;
    await onSaveLead({
      ...lead,
      stage,
      dealOutcome: stage === 'Won' ? 'Won' : stage === 'Lost' ? 'Lost' : 'Open',
      appointmentStatus: stage === 'Appointment Booked' ? 'Booked' : stage === 'Call Completed' ? 'Completed' : lead.appointmentStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDragStart = (e: React.DragEvent, leadId: string) => {
    setDraggingLeadId(leadId);
    e.dataTransfer.setData('text/plain', leadId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stage: CrmDealStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) setDragOverStage(stage);
  };

  const handleDrop = async (e: React.DragEvent, targetStage: CrmDealStage) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain') || draggingLeadId;
    setDragOverStage(null);
    setDraggingLeadId(null);
    if (!leadId) return;
    const lead = leads.find((l) => l.id === leadId);
    if (lead && lead.stage !== targetStage) {
      await handleStageChange(lead, targetStage);
    }
  };

  const handleAddNote = async () => {
    if (!selectedLead || !newNoteText.trim()) return;
    await onSaveLead({
      ...selectedLead,
      notes: [
        { id: `note-${Date.now()}`, text: newNoteText.trim(), createdAt: new Date().toISOString() },
        ...selectedLead.notes,
      ],
      updatedAt: new Date().toISOString(),
    });
    setNewNoteText('');
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead || !editingLead.name.trim()) return;
    await onSaveLead({
      ...editingLead,
      name: editingLead.name.trim(),
      currency: getCurrencyForMarket(editingLead.country) as CurrencyCode,
      updatedAt: new Date().toISOString(),
    });
    setSelectedLeadId(editingLead.id);
    setEditingLead(null);
  };

  const leadActivities = selectedLead
    ? activities.filter((a) => a.crmLeadId === selectedLead.id).slice(0, 12)
    : [];

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-8 space-y-6 animate-fade-up">
      {/* Header */}
      <GlassModuleHero
        accent="blue"
        kicker="Training CRM · Synced with DM Setter, Closer & Cold Calling"
        title="CRM Pipeline"
        description="Track every simulated prospect across stages, drag cards between columns, log call notes, and launch instant roleplays."
        rightSlot={
          <div className="flex flex-wrap items-center gap-3">
            <ModuleSceneSlot variant="crm" className="w-36 h-20 hidden xl:block" />
            <div className="flex items-center p-1 rounded-xl hs-neu-inset">
              <button
                type="button"
                onClick={() => setViewMode('pipeline')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  viewMode === 'pipeline'
                    ? 'bg-white dark:bg-[#14161f] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Kanban Board
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-[#14161f] text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Table
              </button>
            </div>
            <GlassButton variant="primary" size="sm" onClick={() => setEditingLead(EMPTY_LEAD())}>
              <Plus className="w-3.5 h-3.5" />
              Add Lead
            </GlassButton>
          </div>
        }
      />

      {/* Summary metrics + Real Pipeline Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          <GlassKPI label="Total Leads" value={leads.length} tone="blue" sublabel={`${openCount} open deals`} />
          <GlassKPI label="Appointments Booked" value={bookedCount} tone="cyan" sublabel="Synced from sessions" />
          <GlassKPI label="Follow-ups Due" value={followUpCount} tone="amber" sublabel="Follow-up Required" />
          <GlassKPI label="Won Deals" value={wonCount} tone="emerald" sublabel="Simulated practice outcomes" />
        </div>
        <GlassChartContainer title="Pipeline Funnel" subtitle="Real lead distribution by stage">
          <FunnelChart
            stages={CRM_PIPELINE_STAGES.slice(0, 6).map((st) => ({
              label: st,
              count: leads.filter((l) => l.stage === st).length,
            }))}
          />
        </GlassChartContainer>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lead name, company, email, industry..."
            aria-label="Search leads"
            className="w-full pl-9 pr-3 py-2 rounded-md bg-white dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as 'all' | CrmDealStage)}
          aria-label="Filter by stage"
          className="px-3 py-2 rounded-md bg-white dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-700 dark:text-slate-200"
        >
          <option value="all">All stages</option>
          {CRM_PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
        <select
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value as 'all' | MarketCountry)}
          aria-label="Filter by country"
          className="px-3 py-2 rounded-md bg-white dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-700 dark:text-slate-200"
        >
          <option value="all">All countries</option>
          {MARKETS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
        </select>
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          aria-label="Filter by industry"
          className="px-3 py-2 rounded-md bg-white dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-700 dark:text-slate-200"
        >
          <option value="all">All industries</option>
          {uniqueIndustries.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
        </select>
      </div>

      {/* Table or Drag-and-Drop Kanban Pipeline */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No leads match your current view"
          description={leads.length === 0 ? 'Add your first training lead or finish a DM or Closer session to populate your pipeline.' : 'Try clearing your search or filters to see all saved leads.'}
          action={
            leads.length === 0 ? (
              <Button variant="primary" size="sm" onClick={() => setEditingLead(EMPTY_LEAD())}>
                <Plus className="w-3.5 h-3.5" /> Add first lead
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => { setSearch(''); setStageFilter('all'); setCountryFilter('all'); setIndustryFilter('all'); }}
              >
                Reset filters
              </Button>
            )
          }
        />
      ) : viewMode === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/[0.07] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-[#090a0f]">
                <tr>
                  <th className="py-3 px-4 font-medium">Lead</th>
                  <th className="py-3 px-3 font-medium">Industry / Country</th>
                  <th className="py-3 px-3 font-medium">Stage</th>
                  <th className="py-3 px-3 font-medium">Priority</th>
                  <th className="py-3 px-3 font-medium text-right">Est. Value</th>
                  <th className="py-3 px-3 font-medium">Next Follow-up</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4">
                      <button type="button" onClick={() => setSelectedLeadId(lead.id)} className="text-left cursor-pointer">
                        <p className="font-medium text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400">{lead.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-500">
                          {lead.company || lead.source}{lead.isDemoSample ? ' · Demo sample' : ''}
                        </p>
                      </button>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {lead.industry} · {lead.country}
                    </td>
                    <td className="py-3 px-3">
                      <select
                        value={lead.stage}
                        onChange={(e) => void handleStageChange(lead, e.target.value as CrmDealStage)}
                        aria-label={`Stage for ${lead.name}`}
                        className="px-2 py-1 rounded bg-white dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-700 dark:text-slate-200"
                      >
                        {CRM_PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[lead.priority]}`} />
                        {lead.priority}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatMoney(lead.estimatedValue, lead.currency)}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {lead.nextFollowUpDate || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button type="button" onClick={() => setSelectedLeadId(lead.id)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium mr-3 cursor-pointer">
                        Open
                      </button>
                      <button type="button" onClick={() => onLaunchRoleplay(lead, 'dm_setter')} className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer">
                        DM
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="space-y-2">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Drag and drop lead cards between columns to update pipeline stage, or use the dropdown on each card.
          </p>
          <div className="flex gap-3 overflow-x-auto pb-4">
            {CRM_PIPELINE_STAGES.map((stage) => {
              const items = filtered.filter((l) => l.stage === stage);
              const isDropTarget = dragOverStage === stage;
              return (
                <div
                  key={stage}
                  onDragOver={(e) => handleDragOver(e, stage)}
                  onDragLeave={() => {
                    if (dragOverStage === stage) setDragOverStage(null);
                  }}
                  onDrop={(e) => void handleDrop(e, stage)}
                  className={`w-[258px] shrink-0 rounded-2xl border p-3 space-y-2.5 transition-all ${
                    isDropTarget
                      ? 'hs-liquid-panel hs-module-hero-blue border-blue-500/60'
                      : 'hs-glass'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/[0.07] pb-2">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{stage}</p>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">{items.length}</span>
                  </div>
                  <div className="space-y-2 min-h-[72px]">
                    {items.length === 0 ? (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 py-5 text-center border border-dashed border-slate-200/80 dark:border-white/[0.08] rounded-xl">
                        Drop lead here
                      </p>
                    ) : (
                      items.map((lead) => (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, lead.id)}
                          onDragEnd={() => {
                            setDraggingLeadId(null);
                            setDragOverStage(null);
                          }}
                          className={`p-3 rounded-xl bg-white/85 dark:bg-[#131B2A]/90 border border-slate-200/80 dark:border-white/[0.08] hover:border-blue-500/40 space-y-2 cursor-grab active:cursor-grabbing transition-all hs-surface-lift ${
                            draggingLeadId === lead.id ? 'opacity-50' : 'opacity-100'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <GripVertical className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 mt-0.5 shrink-0" aria-hidden="true" />
                            <button type="button" onClick={() => setSelectedLeadId(lead.id)} className="text-left min-w-0 flex-1 cursor-pointer">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${PRIORITY_DOT[lead.priority]}`} />
                                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{lead.name}</p>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {lead.industry}
                              </p>
                              <p className="text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300 mt-1">
                                {formatMoney(lead.estimatedValue, lead.currency)}
                              </p>
                            </button>
                          </div>
                          <select
                            value={lead.stage}
                            onChange={(e) => void handleStageChange(lead, e.target.value as CrmDealStage)}
                            aria-label={`Move ${lead.name} to stage`}
                            className="w-full px-2 py-1 rounded bg-slate-50 dark:bg-[#090a0f] border border-slate-200 dark:border-white/[0.07] text-[11px] text-slate-600 dark:text-slate-300"
                          >
                            {CRM_PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Lead Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/15 backdrop-blur-md">
          <div className="w-full max-w-lg h-full bg-white/85 backdrop-blur-2xl border-l border-white/90 shadow-[-12px_0_40px_-10px_rgba(37,99,235,0.16)] p-6 overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/[0.07]">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedLead.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedLead.role || 'Prospect'} · {selectedLead.company || selectedLead.industry} · {selectedLead.country}
                  {selectedLead.isDemoSample ? ' · Fictional demo lead' : ''}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedLeadId(null)} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-400 cursor-pointer" aria-label="Close lead details">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><p className="text-slate-500">Email (fictional)</p><p className="text-slate-900 dark:text-slate-200 mt-0.5 truncate">{selectedLead.email || '—'}</p></div>
              <div><p className="text-slate-500">Phone (fictional)</p><p className="text-slate-900 dark:text-slate-200 mt-0.5">{selectedLead.phone || '—'}</p></div>
              <div><p className="text-slate-500">Source</p><p className="text-slate-900 dark:text-slate-200 mt-0.5">{selectedLead.source}</p></div>
              <div><p className="text-slate-500">Estimated Value</p><p className="text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">{formatMoney(selectedLead.estimatedValue, selectedLead.currency)}</p></div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => onLaunchRoleplay(selectedLead, 'dm_setter')}>
                <MessageCircle className="w-3.5 h-3.5" /> Start DM
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onLaunchRoleplay(selectedLead, 'closer')}>
                <PhoneCall className="w-3.5 h-3.5" /> Start Closer
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onLaunchRoleplay(selectedLead, 'cold_calling')}>
                <PhoneOutgoing className="w-3.5 h-3.5" /> Cold Call
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setEditingLead(selectedLead)}>
                Edit
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-white/[0.07]">
              <label className="space-y-1 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Deal stage</span>
                <select value={selectedLead.stage} onChange={(e) => void handleStageChange(selectedLead, e.target.value as CrmDealStage)} className="w-full px-2.5 py-2 rounded-md bg-slate-50 dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-slate-200">
                  {CRM_PIPELINE_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1"><Calendar className="w-3 h-3" /> Next follow-up</span>
                <input
                  type="date"
                  value={selectedLead.nextFollowUpDate || ''}
                  onChange={(e) => void onSaveLead({ ...selectedLead, nextFollowUpDate: e.target.value, updatedAt: new Date().toISOString() })}
                  className="w-full px-2.5 py-2 rounded-md bg-slate-50 dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-slate-200 font-mono"
                />
              </label>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/[0.07]">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">Objection history</p>
              {selectedLead.objectionHistory.length === 0 ? (
                <p className="text-xs text-slate-500">No objections recorded yet.</p>
              ) : (
                <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {selectedLead.objectionHistory.map((obj, idx) => <li key={idx}>• {obj}</li>)}
                </ul>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/[0.07]">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">Notes ({selectedLead.notes.length})</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void handleAddNote()}
                  placeholder="Add call or follow-up note..."
                  className="flex-1 px-3 py-2 rounded-md bg-slate-50 dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.08] text-xs text-slate-900 dark:text-white placeholder:text-slate-400"
                />
                <Button variant="secondary" size="sm" onClick={() => void handleAddNote()}>
                  Save
                </Button>
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedLead.notes.map((n) => (
                  <div key={n.id} className="p-2.5 rounded-md bg-slate-50 dark:bg-[#14161f] border border-slate-200 dark:border-white/[0.06] text-xs">
                    <p className="text-slate-800 dark:text-slate-200">{n.text}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 font-mono">{new Date(n.createdAt).toLocaleString('en-GB')}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-white/[0.07]">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-200">Activity timeline ({leadActivities.length})</p>
              {leadActivities.length === 0 ? (
                <p className="text-xs text-slate-500">Launch a DM, Closer, or Cold Call session to log activity here.</p>
              ) : (
                <div className="space-y-2">
                  {leadActivities.map((act) => (
                    <div key={act.id} className="text-xs pb-2 border-b border-slate-100 dark:border-white/[0.06]">
                      <p className="text-slate-800 dark:text-slate-200 font-medium">{act.title}</p>
                      <p className="text-slate-500">{act.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-white/[0.07] flex justify-end">
              {confirmDeleteId === selectedLead.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-600 dark:text-red-400">Delete this lead?</span>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={async () => { await onDeleteLead(selectedLead.id); setSelectedLeadId(null); setConfirmDeleteId(null); }}
                  >
                    Confirm
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setConfirmDeleteId(null)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDeleteId(selectedLead.id)} className="inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 hover:underline cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" /> Delete lead
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Lead Modal */}
      {editingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/15 backdrop-blur-md p-4">
          <form onSubmit={(e) => void handleSaveModal(e)} className="w-full max-w-lg rounded-3xl bg-white/88 backdrop-blur-2xl border border-white/90 p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-[0_24px_64px_-16px_rgba(37,99,235,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {leads.some((l) => l.id === editingLead.id) ? 'Edit Lead' : 'Create Training Lead'}
              </h2>
              <button type="button" onClick={() => setEditingLead(null)} className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer" aria-label="Close modal">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Full Name *</span>
                <input required value={editingLead.name} onChange={(e) => setEditingLead({ ...editingLead, name: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Company</span>
                <input value={editingLead.company || ''} onChange={(e) => setEditingLead({ ...editingLead, company: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Industry</span>
                <select value={editingLead.industry} onChange={(e) => setEditingLead({ ...editingLead, industry: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white">
                  {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Country</span>
                <select value={editingLead.country} onChange={(e) => setEditingLead({ ...editingLead, country: e.target.value as MarketCountry })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white">
                  {MARKETS.map((m) => <option key={m.code} value={m.code}>{m.label}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Email (fictional)</span>
                <input value={editingLead.email} onChange={(e) => setEditingLead({ ...editingLead, email: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Phone (fictional)</span>
                <input value={editingLead.phone} onChange={(e) => setEditingLead({ ...editingLead, phone: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Lead Source</span>
                <select value={editingLead.source} onChange={(e) => setEditingLead({ ...editingLead, source: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white">
                  {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Priority</span>
                <select value={editingLead.priority} onChange={(e) => setEditingLead({ ...editingLead, priority: e.target.value as LeadPriority })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white">
                  {(['Low', 'Medium', 'High', 'Urgent'] as LeadPriority[]).map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Estimated Deal Value</span>
                <input type="number" min={0} value={editingLead.estimatedValue} onChange={(e) => setEditingLead({ ...editingLead, estimatedValue: Number(e.target.value) })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white font-mono" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-600 dark:text-slate-400">Next Follow-up</span>
                <input type="date" value={editingLead.nextFollowUpDate || ''} onChange={(e) => setEditingLead({ ...editingLead, nextFollowUpDate: e.target.value })} className="w-full px-3 py-2 rounded-md bg-slate-50 dark:bg-[#050507] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-white font-mono" />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-white/[0.07]">
              <Button variant="secondary" size="sm" onClick={() => setEditingLead(null)}>Cancel</Button>
              <Button type="submit" variant="primary" size="sm">Save Lead</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
