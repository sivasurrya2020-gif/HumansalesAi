import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioWaveform,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  CalendarCheck,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  Handshake,
  Headphones,
  History,
  KanbanSquare,
  Languages,
  LayoutDashboard,
  LifeBuoy,
  MailCheck,
  Menu,
  MessageCircle,
  Mic,
  PhoneCall,
  PhoneOutgoing,
  Plus,
  Scale,
  Settings,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  Video,
  Wallet,
  Award,
  Brain,
  HeartHandshake,
  Layers,
  Presentation,
  RotateCcw,
  ShieldCheck,
  Swords,
  ChevronDown,
  Loader2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Box,
  Trophy,
  X,
} from 'lucide-react';
import {
  AccentCode,
  ActivityRecord,
  AppSettings,
  BootcampDayProgress,
  ChatMessage,
  CoachMessage,
  CommissionScenario,
  CrmLead,
  DailyTargetConfig,
  LiveVoiceOption,
  NavRoute,
  ProspectProfile,
  RecommendedNextSession,
  ResolvedLiveIdentity,
  ResumeDocument,
  RoleplayLiveState,
  SalesCompanyState,
  SavedProspectMemory,
  SavedSession,
  SessionConfig,
  BattleArenaResult,
  CertificationRecord,
  ChampionshipRecord,
  DealRoomRecord,
  EthicsAssessmentRecord,
  JobApplicationRecord,
  MultiChannelThread,
  ReplayRecord,
  TrainingMode,
  VoicePersonality,
  VoicePresetsByAccent,
} from './types';
import {
  CLOSER_OBJECTIVES,
  CLOSER_SCENARIOS,
  DM_OBJECTIVES,
  DM_SCENARIOS,
  getCurrencyForMarket,
  getDefaultConfig,
  LIVE_CALL_SCENARIOS,
  pickAvatarForSelection,
  resolveLiveIdentity,
  resolvePersonality,
} from './data/constants';
import {
  clearSettingsAndCoach,
  computeProgressStats,
  DEFAULT_DAILY_TARGETS,
  DEFAULT_SETTINGS,
  hydrateUserStorage,
  loadCoachMessages,
  loadDailyTargets,
  loadSalesCompanyState,
  loadSessions,
  loadSettings,
  saveCoachMessages,
  saveDailyTargets,
  saveSalesCompanyState,
  saveSettings,
  setActiveStorageUser,
} from './utils/storage';
import { historyDb, setActiveWorkspaceUser } from './utils/historyDb';
import { useAuth } from './utils/authContext';
import { useTheme } from './utils/themeContext';
import {
  detectLegacyLocalData,
  dismissLegacyPromptForUser,
  isLegacyPromptDismissedForUser,
  LegacyDataSummary,
  loadCloudWorkspace,
  migrateLegacyDataToUser,
  saveCloudWorkspaceState,
} from './utils/cloudWorkspace';
import {
  createEmptyAcademyProgress,
  PsychologyAcademyProgress,
} from './types/psychologyAcademy';
import {
  createEmptyPhase2Progress,
  Phase2MasteryProgress,
} from './types/phase2Mastery';
import {
  createEmptyPhase3Progress,
  Phase3EnglishProgress,
} from './types/phase3English';
import {
  createEmptyPhase4Progress,
  Phase4StudioProgress,
} from './types/phase4Studio';
import {
  createEmptyPhase5Appointments,
  createEmptyPhase5Interviews,
  createEmptyPhase5Mindset,
  Phase5AppointmentsProgress,
  Phase5InterviewsProgress,
  Phase5MindsetProgress,
} from './types/phase5';
import {
  evaluateLiveCall,
  evaluateRoleplay,
  fetchLiveVoices,
  generateProspect,
  sendRoleplayTurn,
} from './utils/api';
import { BrandMark } from './components/BrandMark';
import { ErrorBoundary } from './components/ErrorBoundary';
import { usePerformanceTier } from './components/three/PerformanceTierContext';

// Route-level code splitting keeps the initial JS bundle lean and defers heavy modules until opened.
const DashboardView = React.lazy(() => import('./components/DashboardView').then((m) => ({ default: m.DashboardView })));
const SessionSetup = React.lazy(() => import('./components/SessionSetup').then((m) => ({ default: m.SessionSetup })));
const LiveCallSetup = React.lazy(() => import('./components/LiveCallSetup').then((m) => ({ default: m.LiveCallSetup })));
const LiveVoiceCallSimulator = React.lazy(() => import('./components/LiveVoiceCallSimulator').then((m) => ({ default: m.LiveVoiceCallSimulator })));
const ObjectionsView = React.lazy(() => import('./components/ObjectionsView').then((m) => ({ default: m.ObjectionsView })));
const NoMercyView = React.lazy(() => import('./components/NoMercyView').then((m) => ({ default: m.NoMercyView })));
const ColdCallingView = React.lazy(() => import('./components/ColdCallingView').then((m) => ({ default: m.ColdCallingView })));
const CompetitorModeView = React.lazy(() => import('./components/CompetitorModeView').then((m) => ({ default: m.CompetitorModeView })));
const TonalityTrainerView = React.lazy(() => import('./components/TonalityTrainerView').then((m) => ({ default: m.TonalityTrainerView })));
const SetterAuditionView = React.lazy(() => import('./components/SetterAuditionView').then((m) => ({ default: m.SetterAuditionView })));
const NegotiationLabView = React.lazy(() => import('./components/NegotiationLabView').then((m) => ({ default: m.NegotiationLabView })));
const FollowUpMasteryView = React.lazy(() => import('./components/FollowUpMasteryView').then((m) => ({ default: m.FollowUpMasteryView })));
const EnglishFluencyView = React.lazy(() => import('./components/EnglishFluencyView').then((m) => ({ default: m.EnglishFluencyView })));
const DailyAcademyView = React.lazy(() => import('./components/DailyAcademyView').then((m) => ({ default: m.DailyAcademyView })));
const DmSetterSimulator = React.lazy(() => import('./components/DmSetterSimulator').then((m) => ({ default: m.DmSetterSimulator })));
const CloserSimulator = React.lazy(() => import('./components/CloserSimulator').then((m) => ({ default: m.CloserSimulator })));
const ChatHistoryView = React.lazy(() => import('./components/ChatHistoryView').then((m) => ({ default: m.ChatHistoryView })));
const EvaluationReportView = React.lazy(() => import('./components/EvaluationReportView').then((m) => ({ default: m.EvaluationReportView })));
const AiCoachView = React.lazy(() => import('./components/AiCoachView').then((m) => ({ default: m.AiCoachView })));
const ProgressView = React.lazy(() => import('./components/ProgressView').then((m) => ({ default: m.ProgressView })));
const ProfileSettingsView = React.lazy(() => import('./components/ProfileSettingsView').then((m) => ({ default: m.SettingsView })));
const AuthScreen = React.lazy(() => import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const CrmView = React.lazy(() => import('./components/CrmView').then((m) => ({ default: m.CrmView })));
const SalesFloorView = React.lazy(() => import('./components/SalesFloorView').then((m) => ({ default: m.SalesFloorView })));
const SalesCompanyView = React.lazy(() => import('./components/SalesCompanyView').then((m) => ({ default: m.SalesCompanyView })));
const CallBreakdownView = React.lazy(() => import('./components/CallBreakdownView').then((m) => ({ default: m.CallBreakdownView })));
const DiscoveryLabView = React.lazy(() => import('./components/DiscoveryLabView').then((m) => ({ default: m.DiscoveryLabView })));
const DealRescueView = React.lazy(() => import('./components/DealRescueView').then((m) => ({ default: m.DealRescueView })));
const SalaryNegotiationView = React.lazy(() => import('./components/SalaryNegotiationView').then((m) => ({ default: m.SalaryNegotiationView })));
const CommissionCalculatorView = React.lazy(() => import('./components/CommissionCalculatorView').then((m) => ({ default: m.CommissionCalculatorView })));
const ResumePortfolioView = React.lazy(() => import('./components/ResumePortfolioView').then((m) => ({ default: m.ResumePortfolioView })));
const InterviewSimulatorView = React.lazy(() => import('./components/InterviewSimulatorView').then((m) => ({ default: m.InterviewSimulatorView })));
const ConversationIntelView = React.lazy(() => import('./components/ConversationIntelView').then((m) => ({ default: m.ConversationIntelView })));
const ReplayLabView = React.lazy(() => import('./components/ReplayLabView').then((m) => ({ default: m.ReplayLabView })));
const SkillDnaView = React.lazy(() => import('./components/SkillDnaView').then((m) => ({ default: m.SkillDnaView })));
const BuyerPsychologyView = React.lazy(() => import('./components/BuyerPsychologyView').then((m) => ({ default: m.BuyerPsychologyView })));
const SalesPsychologyAcademyView = React.lazy(() => import('./components/SalesPsychologyAcademyView').then((m) => ({ default: m.SalesPsychologyAcademyView })));
const Phase2MasteryAcademyView = React.lazy(() => import('./components/Phase2MasteryAcademyView').then((m) => ({ default: m.Phase2MasteryAcademyView })));
const Phase3EnglishAcademyView = React.lazy(() => import('./components/Phase3EnglishAcademyView').then((m) => ({ default: m.Phase3EnglishAcademyView })));
const VideoCallStudioView = React.lazy(() => import('./components/phase4/VideoCallStudioView').then((m) => ({ default: m.VideoCallStudioView })));
const AppointmentBookingStudioView = React.lazy(() => import('./components/phase5/AppointmentBookingStudioView').then((m) => ({ default: m.AppointmentBookingStudioView })));
const ExpertInterviewAcademyView = React.lazy(() => import('./components/phase5/ExpertInterviewAcademyView').then((m) => ({ default: m.ExpertInterviewAcademyView })));
const MindsetStudioView = React.lazy(() => import('./components/phase5/MindsetStudioView').then((m) => ({ default: m.MindsetStudioView })));
const ProductDemoView = React.lazy(() => import('./components/ProductDemoView').then((m) => ({ default: m.ProductDemoView })));
const DealRoomView = React.lazy(() => import('./components/DealRoomView').then((m) => ({ default: m.DealRoomView })));
const ChampionshipView = React.lazy(() => import('./components/ChampionshipView').then((m) => ({ default: m.ChampionshipView })));
const BattleArenaView = React.lazy(() => import('./components/BattleArenaView').then((m) => ({ default: m.BattleArenaView })));
const CertificationsView = React.lazy(() => import('./components/CertificationsView').then((m) => ({ default: m.CertificationsView })));
const CareerLaunchView = React.lazy(() => import('./components/CareerLaunchView').then((m) => ({ default: m.CareerLaunchView })));
const AccentLabView = React.lazy(() => import('./components/AccentLabView').then((m) => ({ default: m.AccentLabView })));
const MultiChannelView = React.lazy(() => import('./components/MultiChannelView').then((m) => ({ default: m.MultiChannelView })));
const RetentionLabView = React.lazy(() => import('./components/RetentionLabView').then((m) => ({ default: m.RetentionLabView })));
const EthicsLabView = React.lazy(() => import('./components/EthicsLabView').then((m) => ({ default: m.EthicsLabView })));

const RouteFallback: React.FC = () => (
  <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-8 space-y-5" aria-busy="true" aria-label="Loading module">
    <div className="hs-skeleton h-32 rounded-3xl" />
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="hs-skeleton h-24 rounded-2xl" />
      ))}
    </div>
    <div className="hs-skeleton h-64 rounded-2xl" />
  </div>
);

interface NavGroup {
  label: string;
  items: { id: NavRoute; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'progress', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Sales Training',
    items: [
      { id: 'dm_setter', label: 'DM Setter', icon: MessageCircle },
      { id: 'closer', label: 'High Ticket Closer', icon: PhoneCall },
      { id: 'live_call', label: 'Live Voice Calls', icon: Mic },
      { id: 'video_studio', label: '3D Video Studio', icon: Video },
      { id: 'appointment_studio', label: 'Appointment Studio', icon: CalendarCheck },
      { id: 'cold_calling', label: 'Cold Calling', icon: PhoneOutgoing },
      { id: 'discovery_lab', label: 'Discovery Lab', icon: Compass },
      { id: 'negotiation', label: 'Negotiation Lab', icon: Handshake },
      { id: 'follow_up', label: 'Follow-up Mastery', icon: MailCheck },
      { id: 'product_demo', label: 'Product Demo', icon: Presentation },
      { id: 'objections', label: 'Objections', icon: ShieldAlert },
      { id: 'competitor', label: 'Competitor Mode', icon: Scale },
      { id: 'no_mercy', label: 'No Mercy Mode', icon: Flame },
      { id: 'multichannel', label: 'Multi-Channel Sim', icon: Layers },
      { id: 'battle_arena', label: 'AI Battle Arena', icon: Swords },
      { id: 'retention_lab', label: 'Retention & Upsell', icon: HeartHandshake },
    ],
  },
  {
    label: 'Communication Academy',
    items: [
      { id: 'accent_lab', label: 'Accent & Comm Lab', icon: Languages },
      { id: 'english', label: 'English Fluency', icon: Languages },
      { id: 'english_academy', label: 'Global English Academy', icon: GraduationCap },
      { id: 'tonality', label: 'Tonality Trainer', icon: AudioWaveform },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'crm', label: 'CRM Pipeline', icon: KanbanSquare },
      { id: 'conv_intel', label: 'Conversation Intel', icon: BarChart3 },
      { id: 'coach', label: 'AI Sales Coach', icon: Sparkles },
      { id: 'buyer_psychology', label: 'Buyer Psychology', icon: Users },
      { id: 'psychology_academy', label: 'Psychology Academy', icon: BookOpen },
      { id: 'mastery_academy', label: 'Discovery & Persuasion', icon: Compass },
      { id: 'mindset_studio', label: 'Mindset Studio', icon: Headphones },
      { id: 'replay_lab', label: 'Replay Lab', icon: RotateCcw },
      { id: 'skill_dna', label: 'Skill DNA', icon: Brain },
      { id: 'call_breakdown', label: 'Call Breakdown', icon: FileText },
      { id: 'ethics_lab', label: 'Sales Ethics Lab', icon: ShieldCheck },
    ],
  },
  {
    label: 'Career',
    items: [
      { id: 'interview', label: 'Interview Sim', icon: UserCheck },
      { id: 'interview_academy', label: 'Interview Academy', icon: UserCheck },
      { id: 'audition', label: 'Setter Audition', icon: Briefcase },
      { id: 'academy', label: 'Daily Academy', icon: GraduationCap },
      { id: 'career_launch', label: 'Career Launch', icon: Briefcase },
      { id: 'certifications', label: 'Certifications', icon: Award },
      { id: 'resume_portfolio', label: 'Resume & Portfolio', icon: FileText },
      { id: 'salary_negotiation', label: 'Salary Negotiation', icon: Wallet },
      { id: 'commission_calc', label: 'Commission Calc', icon: Calculator },
    ],
  },
  {
    label: 'Environment',
    items: [
      { id: 'sales_floor', label: 'Sales Floor', icon: Users },
      { id: 'sales_company', label: 'Sales Company', icon: Building2 },
      { id: 'deal_rescue', label: 'Deal Rescue', icon: LifeBuoy },
      { id: 'deal_room', label: 'Deal Room', icon: Building2 },
      { id: 'championship', label: 'Championship', icon: Trophy },
    ],
  },
  {
    label: 'Account',
    items: [
      { id: 'history', label: 'Chat History', icon: History },
      { id: 'settings', label: 'Profile & Settings', icon: Settings },
    ],
  },
];

const FLAT_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const VOICE_MODES = new Set<TrainingMode>(['live_call', 'cold_calling', 'no_mercy', 'competitor', 'english']);

const VALID_VOICE_PERSONALITIES: VoicePersonality[] = [
  'Calm',
  'Energetic',
  'Professional',
  'Nervous',
  'Confident',
  'Skeptical',
  'Friendly',
  'Serious',
];

function safeVoicePersonality(value?: string): VoicePersonality {
  if (value && VALID_VOICE_PERSONALITIES.includes(value as VoicePersonality)) {
    return value as VoicePersonality;
  }
  return 'Calm';
}

function accentToLocale(accent: AccentCode): string {
  switch (accent) {
    case 'american': return 'en-US';
    case 'australian': return 'en-AU';
    case 'canadian': return 'en-CA';
    case 'british':
    default: return 'en-GB';
  }
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function speakNatural(text: string, accent: AccentCode = 'british'): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const locale = accentToLocale(accent);
    const targetLang = locale.toLowerCase();
    utterance.lang = locale;
    const voices = window.speechSynthesis.getVoices();
    const picked =
      voices.find((v) => v.lang.toLowerCase() === targetLang && !v.name.toLowerCase().includes('compact')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang));
    if (picked) utterance.voice = picked;
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore speech errors
  }
}

export default function App() {
  const { user, profile, privateEmail, authReady, logout, updateUserProfile } = useAuth();
  const { isDark: isDarkTheme, setTheme, toggleTheme } = useTheme();
  const { tier: qualityTier, setTier: setQualityTier } = usePerformanceTier();
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [videoStudioLaunch, setVideoStudioLaunch] = useState<{ view?: 'lobby' | 'history'; scenarioId?: string }>({});
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hs_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('hs_nav_collapsed_groups');
      if (saved) return JSON.parse(saved) as Record<string, boolean>;
    } catch {
      // ignore storage errors
    }
    return {
      'Communication Academy': false,
      Career: true,
      Environment: true,
    };
  });
  const toggleNavGroup = useCallback((label: string) => {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [label]: !prev[label] };
      try {
        localStorage.setItem('hs_nav_collapsed_groups', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hs_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-quality', qualityTier);
  }, [qualityTier]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [legacyBanner, setLegacyBanner] = useState<LegacyDataSummary | null>(null);
  const [migratingLegacy, setMigratingLegacy] = useState(false);
  const [migrationNotice, setMigrationNotice] = useState<string | null>(null);
  const lastLoadedUidRef = useRef<string | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => DEFAULT_SETTINGS);
  const [sessions, setSessions] = useState<SavedSession[]>([]);
  const [prospects, setProspects] = useState<SavedProspectMemory[]>([]);
  const [crmLeads, setCrmLeads] = useState<CrmLead[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [bootcampProgress, setBootcampProgress] = useState<BootcampDayProgress[]>([]);
  const [dailyTargets, setDailyTargets] = useState<DailyTargetConfig>(() => loadDailyTargets());
  const [companyState, setCompanyState] = useState<SalesCompanyState>(() => loadSalesCompanyState());
  const [commissionScenarios, setCommissionScenarios] = useState<CommissionScenario[]>([]);
  const [resumes, setResumes] = useState<ResumeDocument[]>([]);
  const [replays, setReplays] = useState<ReplayRecord[]>([]);
  const [championships, setChampionships] = useState<ChampionshipRecord[]>([]);
  const [certifications, setCertifications] = useState<CertificationRecord[]>([]);
  const [jobApplications, setJobApplications] = useState<JobApplicationRecord[]>([]);
  const [multiChannelThreads, setMultiChannelThreads] = useState<MultiChannelThread[]>([]);
  const [dealRooms, setDealRooms] = useState<DealRoomRecord[]>([]);
  const [battleResults, setBattleResults] = useState<BattleArenaResult[]>([]);
  const [ethicsAssessments, setEthicsAssessments] = useState<EthicsAssessmentRecord[]>([]);
  const [psychologyProgress, setPsychologyProgress] = useState<PsychologyAcademyProgress>(() => createEmptyAcademyProgress());
  const [phase2Progress, setPhase2Progress] = useState<Phase2MasteryProgress>(() => createEmptyPhase2Progress());
  const [phase3Progress, setPhase3Progress] = useState<Phase3EnglishProgress>(() => createEmptyPhase3Progress());
  const [phase4History, setPhase4History] = useState<Phase4StudioProgress>(() => createEmptyPhase4Progress());
  const [phase5Appointments, setPhase5Appointments] = useState<Phase5AppointmentsProgress>(() => createEmptyPhase5Appointments());
  const [phase5Interviews, setPhase5Interviews] = useState<Phase5InterviewsProgress>(() => createEmptyPhase5Interviews());
  const [phase5Mindset, setPhase5Mindset] = useState<Phase5MindsetProgress>(() => createEmptyPhase5Mindset());
  const [breakdownSessionId, setBreakdownSessionId] = useState<string | null>(null);
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>(() => loadCoachMessages());
  const [coachAttachId, setCoachAttachId] = useState<string | null>(null);

  const [voicePresets, setVoicePresets] = useState<VoicePresetsByAccent>({
    british: { male: ['Charon', 'Fenrir'], female: ['Kore', 'Zephyr'] },
    american: { male: ['Puck', 'Charon'], female: ['Zephyr', 'Fola'] },
    australian: { male: ['Charon', 'Puck'], female: ['Kore', 'Zephyr'] },
    canadian: { male: ['Puck', 'Fenrir'], female: ['Zephyr', 'Kore'] },
  });
  const [liveVoices, setLiveVoices] = useState<LiveVoiceOption[]>([]);
  const [voiceSource, setVoiceSource] = useState<'api' | 'fallback'>('fallback');

  const [setupConfig, setSetupConfig] = useState<SessionConfig>(() =>
    getDefaultConfig('dm_setter', {
      industry: loadSettings().defaultIndustry,
      market: loadSettings().defaultMarket,
      offerPrice: loadSettings().defaultOfferPrice,
      difficulty: loadSettings().defaultDifficulty,
      accent: loadSettings().defaultAccent,
    })
  );

  // Active roleplay state
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSessionConfig, setActiveSessionConfig] = useState<SessionConfig | null>(null);
  const [activePersonality, setActivePersonality] = useState<string>('');
  const [activeProspect, setActiveProspect] = useState<ProspectProfile | null>(null);
  const [activeLiveIdentity, setActiveLiveIdentity] = useState<ResolvedLiveIdentity | null>(null);
  const [activeMessages, setActiveMessages] = useState<ChatMessage[]>([]);
  const [activeLiveState, setActiveLiveState] = useState<RoleplayLiveState | null>(null);
  const [sessionStartMs, setSessionStartMs] = useState<number>(0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [roleplayError, setRoleplayError] = useState<string | null>(null);

  const [viewingReport, setViewingReport] = useState<SavedSession | null>(null);
  const activeRunIdRef = useRef(0);

  const stats = useMemo(() => computeProgressStats(sessions), [sessions]);

  const refreshPersistence = useCallback(async () => {
    try {
      const [
        loadedSessions,
        loadedProspects,
        loadedLeads,
        loadedActivities,
        loadedBootcamp,
        loadedComp,
        loadedResumes,
        loadedReplays,
        loadedChamps,
        loadedCerts,
        loadedJobs,
        loadedMulti,
        loadedRooms,
        loadedBattles,
        loadedEthics,
      ] = await Promise.all([
        historyDb.listSessions(),
        historyDb.listProspects(),
        historyDb.listCrmLeads(),
        historyDb.listActivities(),
        historyDb.listBootcampProgress(),
        historyDb.listCommissionScenarios(),
        historyDb.listResumes(),
        historyDb.listReplays(),
        historyDb.listChampionships(),
        historyDb.listCertifications(),
        historyDb.listJobApplications(),
        historyDb.listMultiChannelThreads(),
        historyDb.listDealRooms(),
        historyDb.listBattleResults(),
        historyDb.listEthicsAssessments(),
      ]);
      setSessions(loadedSessions);
      setProspects(loadedProspects);
      setCrmLeads(loadedLeads);
      setActivities(loadedActivities);
      setBootcampProgress(loadedBootcamp);
      setCommissionScenarios(loadedComp);
      setResumes(loadedResumes);
      setReplays(loadedReplays);
      setChampionships(loadedChamps);
      setCertifications(loadedCerts);
      setJobApplications(loadedJobs);
      setMultiChannelThreads(loadedMulti);
      setDealRooms(loadedRooms);
      setBattleResults(loadedBattles);
      setEthicsAssessments(loadedEthics);
    } catch {
      // ignore hydration errors
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      lastLoadedUidRef.current = null;
      setActiveWorkspaceUser(null);
      setActiveStorageUser(null);
      setSessions([]);
      setProspects([]);
      setCrmLeads([]);
      setActivities([]);
      setBootcampProgress([]);
      setCommissionScenarios([]);
      setResumes([]);
      setReplays([]);
      setChampionships([]);
      setCertifications([]);
      setJobApplications([]);
      setMultiChannelThreads([]);
      setDealRooms([]);
      setBattleResults([]);
      setEthicsAssessments([]);
      setPsychologyProgress(createEmptyAcademyProgress());
      setPhase2Progress(createEmptyPhase2Progress());
      setPhase3Progress(createEmptyPhase3Progress());
      setPhase4History(createEmptyPhase4Progress());
      setPhase5Appointments(createEmptyPhase5Appointments());
      setPhase5Interviews(createEmptyPhase5Interviews());
      setPhase5Mindset(createEmptyPhase5Mindset());
      setCoachMessages([]);
      setSettings(DEFAULT_SETTINGS);
      setDailyTargets(DEFAULT_DAILY_TARGETS);
      setViewingReport(null);
      setLegacyBanner(null);
      setMigrationNotice(null);
      setProfileMenuOpen(false);
      setRoute('dashboard');
      return;
    }

    const uid = user.uid;
    if (lastLoadedUidRef.current === uid) return;
    lastLoadedUidRef.current = uid;
    setActiveWorkspaceUser(uid);
    setActiveStorageUser(uid);
    setWorkspaceLoading(true);
    setLegacyBanner(null);
    setMigrationNotice(null);

    (async () => {
      try {
        const snapshot = await loadCloudWorkspace(uid);
        await historyDb.hydrateFromCloud(uid, snapshot);
        hydrateUserStorage(uid, {
          coachMessages: snapshot.coachMessages,
          academyPlan: snapshot.academyPlan,
          tonalityComparisons: snapshot.tonalityComparisons,
          dailyTargets: snapshot.dailyTargets,
          salesCompanyState: snapshot.salesCompanyState,
        });

        setSessions(snapshot.sessions);
        setProspects(snapshot.prospects);
        setCrmLeads(snapshot.crmLeads);
        setActivities(snapshot.activities);
        setBootcampProgress(snapshot.bootcamp);
        setCommissionScenarios(snapshot.compScenarios);
        setResumes(snapshot.resumes);
        setReplays(snapshot.replays);
        setChampionships(snapshot.championships);
        setCertifications(snapshot.certifications);
        setJobApplications(snapshot.jobApplications);
        setMultiChannelThreads(snapshot.multiChannelThreads);
        setDealRooms(snapshot.dealRooms);
        setBattleResults(snapshot.battleResults);
        setEthicsAssessments(snapshot.ethicsAssessments);
        setPsychologyProgress(snapshot.psychologyProgress || createEmptyAcademyProgress());
        setPhase2Progress(snapshot.phase2Progress || createEmptyPhase2Progress());
        setPhase3Progress(snapshot.phase3Progress || createEmptyPhase3Progress());
        setPhase4History(snapshot.phase4History || createEmptyPhase4Progress());
        setPhase5Appointments(snapshot.phase5Appointments || createEmptyPhase5Appointments());
        setPhase5Interviews(snapshot.phase5Interviews || createEmptyPhase5Interviews());
        setPhase5Mindset(snapshot.phase5Mindset || createEmptyPhase5Mindset());
        setCoachMessages(snapshot.coachMessages || []);
        setDailyTargets(snapshot.dailyTargets || DEFAULT_DAILY_TARGETS);
        if (snapshot.salesCompanyState) setCompanyState(snapshot.salesCompanyState);

        // Check for existing legacy local browser records to offer safe copy-migration
        if (!snapshot.migrationCompletedAt && !isLegacyPromptDismissedForUser(uid)) {
          const legacy = await detectLegacyLocalData();
          if (legacy && legacy.totalRecords > 0) {
            setLegacyBanner(legacy);
          }
        }
      } catch (err) {
        console.error('Failed to load cloud workspace:', err);
        await refreshPersistence();
      } finally {
        setWorkspaceLoading(false);
      }
    })();
  }, [authReady, user, refreshPersistence]);

  // Keep user settings synced from loaded Firestore profile
  useEffect(() => {
    if (!profile) return;
    setSettings((prev) => {
      const merged: AppSettings = {
        ...prev,
        displayName: profile.fullName || prev.displayName,
        defaultDifficulty: profile.defaultDifficulty || prev.defaultDifficulty,
        defaultOfferPrice: profile.defaultOfferPrice ?? prev.defaultOfferPrice,
        defaultIndustry: profile.defaultIndustry || prev.defaultIndustry,
        defaultMarket: profile.defaultMarket || prev.defaultMarket,
        defaultAccent: profile.accentPreference || prev.defaultAccent,
        showLiveEmotionPanel: profile.showLiveEmotionPanel ?? prev.showLiveEmotionPanel,
        realisticTypingSpeed: profile.realisticTypingSpeed ?? prev.realisticTypingSpeed,
        enableVoiceReadout: profile.enableVoiceReadout ?? prev.enableVoiceReadout,
        theme: profile.theme || prev.theme,
        whisperCoachMode: profile.whisperCoachMode || prev.whisperCoachMode,
      };
      saveSettings(merged);
      return merged;
    });
    if (profile.theme === 'dark' || profile.theme === 'light') {
      setTheme(profile.theme);
    }
  }, [profile, setTheme]);

  useEffect(() => {
    // Auto-expand sidebar group containing the active route
    const activeGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === route));
    if (activeGroup && collapsedGroups[activeGroup.label]) {
      setCollapsedGroups((prev) => ({ ...prev, [activeGroup.label]: false }));
    }
  }, [route]);

  useEffect(() => {
    fetchLiveVoices()
      .then((res) => {
        if (res?.presets) setVoicePresets(res.presets);
        if (Array.isArray(res?.voices)) setLiveVoices(res.voices);
        if (res?.source) setVoiceSource(res.source);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (route !== 'closer') {
      try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    }
  }, [route]);

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    if (next.theme === 'dark' || next.theme === 'light') {
      setTheme(next.theme);
    }
    if (user) {
      void updateUserProfile({ settings: next });
    }
  };

  const handleMigrateLegacy = async () => {
    if (!user || !legacyBanner || migratingLegacy) return;
    setMigratingLegacy(true);
    try {
      const copied = await migrateLegacyDataToUser(user.uid, legacyBanner);
      const snapshot = await loadCloudWorkspace(user.uid);
      await historyDb.hydrateFromCloud(user.uid, snapshot);
      setSessions(snapshot.sessions);
      setProspects(snapshot.prospects);
      setCrmLeads(snapshot.crmLeads);
      setActivities(snapshot.activities);
      setBootcampProgress(snapshot.bootcamp);
      setCommissionScenarios(snapshot.compScenarios);
      setResumes(snapshot.resumes);
      setReplays(snapshot.replays);
      setChampionships(snapshot.championships);
      setCertifications(snapshot.certifications);
      setJobApplications(snapshot.jobApplications);
      setMultiChannelThreads(snapshot.multiChannelThreads);
      setDealRooms(snapshot.dealRooms);
      setBattleResults(snapshot.battleResults);
      setEthicsAssessments(snapshot.ethicsAssessments);
      if (snapshot.coachMessages) setCoachMessages(snapshot.coachMessages);
      setLegacyBanner(null);
      setMigrationNotice(`Safely copied ${copied} existing records into your personal workspace. Original browser backups remain intact.`);
    } catch (err) {
      setMigrationNotice(err instanceof Error ? err.message : 'Migration failed. Your original data was not touched.');
    } finally {
      setMigratingLegacy(false);
    }
  };

  const handleSaveCoachMessages = (next: CoachMessage[]) => {
    setCoachMessages(next);
    saveCoachMessages(next);
  };

  const handleSessionSaved = useCallback(async (saved: SavedSession) => {
    const updated = await historyDb.upsertSession(saved);
    setSessions(updated);
    const [updatedProspects, updatedLeads, updatedActivities] = await Promise.all([
      historyDb.listProspects(),
      historyDb.listCrmLeads(),
      historyDb.listActivities(),
    ]);
    setProspects(updatedProspects);
    setCrmLeads(updatedLeads);
    setActivities(updatedActivities);
    setViewingReport(saved);
  }, []);

  const handleSaveCompanyState = (next: SalesCompanyState) => {
    setCompanyState(next);
    saveSalesCompanyState(next);
  };

  const handleSaveDailyTargets = (next: DailyTargetConfig) => {
    setDailyTargets(next);
    saveDailyTargets(next);
  };

  const handleExportWorkspace = async () => {
    const bundle = await historyDb.exportFullWorkspace();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `humansales-ultimate-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const makeModeConfig = useCallback(
    (mode: TrainingMode) =>
      getDefaultConfig(mode, {
        industry: settings.defaultIndustry,
        market: settings.defaultMarket,
        offerPrice: settings.defaultOfferPrice,
        difficulty: settings.defaultDifficulty,
        accent: settings.defaultAccent,
      }),
    [settings]
  );

  const clearActiveSim = () => {
    setActiveProspect(null);
    setActiveSessionConfig(null);
    setActiveLiveIdentity(null);
    setActiveSessionId(null);
    setRoleplayError(null);
  };

  const handleSavePsychologyProgress = useCallback(
    (next: PsychologyAcademyProgress) => {
      setPsychologyProgress(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'psychology_academy_progress', next).catch((err) => {
          console.error('Failed to save psychology academy progress:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleSavePhase2Progress = useCallback(
    (next: Phase2MasteryProgress) => {
      setPhase2Progress(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'phase2_mastery_progress', next).catch((err) => {
          console.error('Failed to save Phase 2 mastery progress:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleSavePhase3Progress = useCallback(
    (next: Phase3EnglishProgress) => {
      setPhase3Progress(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'phase3_english_progress', next).catch((err) => {
          console.error('Failed to save Phase 3 English progress:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleSavePhase4History = useCallback(
    (next: Phase4StudioProgress) => {
      setPhase4History(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'phase4_video_studio_history', next).catch((err) => {
          console.error('Failed to save Phase 4 video studio history:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleSavePhase5Appointments = useCallback(
    (next: Phase5AppointmentsProgress) => {
      setPhase5Appointments(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'phase5_appointments', next).catch((err) => {
          console.error('Failed to save Phase 5 appointments:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleSavePhase5Interviews = useCallback(
    (next: Phase5InterviewsProgress) => {
      setPhase5Interviews(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'phase5_interviews', next).catch((err) => {
          console.error('Failed to save Phase 5 interviews:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleSavePhase5Mindset = useCallback(
    (next: Phase5MindsetProgress) => {
      setPhase5Mindset(next);
      if (user?.uid) {
        void saveCloudWorkspaceState(user.uid, 'phase5_mindset', next).catch((err) => {
          console.error('Failed to save Phase 5 mindset progress:', err);
        });
      }
    },
    [user?.uid]
  );

  const handleNavigate = (target: NavRoute) => {
    setViewingReport(null);
    setRoleplayError(null);
    setMobileNavOpen(false);
    if ((target === 'dm_setter' || target === 'closer' || target === 'live_call') && activeSessionConfig?.mode !== target) {
      setSetupConfig(makeModeConfig(target));
    }
    setRoute(target);
  };

  const handleStartQuickMode = (mode: TrainingMode) => {
    setViewingReport(null);
    clearActiveSim();
    setSetupConfig(makeModeConfig(mode));
    setRoute(mode);
  };

  const startRoleplay = useCallback(
    async (configOverride?: SessionConfig) => {
      const cfg = configOverride ?? setupConfig;
      const runId = ++activeRunIdRef.current;

      setIsGenerating(true);
      setRoleplayError(null);
      setViewingReport(null);

      try {
        const chosenPersonality = resolvePersonality(cfg.personality);
        const partialIdentity = resolveLiveIdentity(cfg);
        const avatar = pickAvatarForSelection({
          personality: chosenPersonality,
          gender: cfg.gender === 'any' ? (VOICE_MODES.has(cfg.mode) ? partialIdentity.gender : undefined) : cfg.gender,
          ageRange: cfg.ageRange === 'any' ? undefined : cfg.ageRange,
        });

        const voicePool = voicePresets[partialIdentity.accent][partialIdentity.gender];
        const chosenVoice =
          cfg.preferredVoiceId && liveVoices.some((v) => v.id === cfg.preferredVoiceId)
            ? liveVoices.find((v) => v.id === cfg.preferredVoiceId)!
            : null;
        const voiceName =
          chosenVoice?.id ||
          cfg.preferredVoiceId ||
          voicePool[Math.floor(Math.random() * voicePool.length)] ||
          (partialIdentity.gender === 'female' ? 'Zephyr' : 'Charon');

        const fullIdentity: ResolvedLiveIdentity = {
          ...partialIdentity,
          voiceName,
          voiceDisplayName: chosenVoice?.display_name || voiceName,
        };

        const prospect =
          cfg.drillFocus === 'english_tutor'
            ? {
                id: `tutor-${cfg.accent}`,
                fullName: `${partialIdentity.accent === 'american' ? 'American' : 'British'} English Partner`,
                handle: '@english-partner',
                age: 34,
                location: partialIdentity.accent === 'american' ? 'Austin, US' : 'London, UK',
                occupation: 'Sales English Tutor',
                bio: cfg.scenario,
                followerCount: '—',
                onlineStatus: 'Online',
                personalitySummary: 'Patient, encouraging English speaking coach.',
                communicationStyle: 'Clear, natural pace without constant interruptions.',
                storyCaption: '',
                storyTimeAgo: '',
                preCallNotes: '',
                openingLineForCloser: 'Hi! Ready whenever you are — how has your week been going?',
                startingEmotion: 'Trusting' as const,
                startingTrust: 75,
                startingInterest: 80,
                personalGoals: [],
                personalProblems: [],
                financialConcerns: '',
                buyingMotivations: [],
                hiddenBackstory: '',
                hiddenObjections: [],
                avatarUrl: avatar.url,
              }
            : await generateProspect(cfg, chosenPersonality, avatar.hint, avatar.url, partialIdentity.accent);

        if (runId !== activeRunIdRef.current) return;

        const initialStage = cfg.mode === 'closer' ? 'Opening & Rapport' : 'Opening';
        const initialState: RoleplayLiveState = {
          emotion: prospect.startingEmotion,
          privateThought: '',
          trustScore: prospect.startingTrust,
          interestScore: prospect.startingInterest,
          stage: initialStage,
          revealedFacts: [],
          turnCount: 0,
          outcome: 'ongoing',
          leftOnReadActive: false,
          emotionHistory: [
            { turn: 0, emotion: prospect.startingEmotion, trust: prospect.startingTrust, interest: prospect.startingInterest },
          ],
        };

        const starterMessages: ChatMessage[] =
          cfg.mode === 'closer' && prospect.openingLineForCloser
            ? [
                { id: `sys-${Date.now()}`, sender: 'prospect', text: `Call connected with ${prospect.fullName}`, timestamp: nowTime(), isSystemNote: true },
                { id: `p-open-${Date.now()}`, sender: 'prospect', text: prospect.openingLineForCloser, timestamp: nowTime() },
              ]
            : [];

        setActiveSessionId(`hs-${Date.now()}`);
        setActiveSessionConfig(cfg);
        setActivePersonality(chosenPersonality);
        setActiveProspect(prospect);
        setActiveLiveIdentity(fullIdentity);
        setActiveMessages(starterMessages);
        setActiveLiveState(initialState);
        setSessionStartMs(Date.now());
        setRoute(cfg.mode);

        if (cfg.mode === 'closer' && settings.enableVoiceReadout && prospect.openingLineForCloser) {
          speakNatural(prospect.openingLineForCloser, partialIdentity.accent);
        }
      } catch (err) {
        if (runId !== activeRunIdRef.current) return;
        setRoleplayError(err instanceof Error ? err.message : 'Failed to start roleplay.');
      } finally {
        if (runId === activeRunIdRef.current) setIsGenerating(false);
      }
    },
    [setupConfig, settings.enableVoiceReadout, voicePresets, liveVoices]
  );

  const handleContinueSession = (session: SavedSession) => {
    if (session.mode !== 'dm_setter' && session.mode !== 'closer') return;
    const restoredConfig: SessionConfig = {
      mode: session.mode,
      industry: session.industry,
      market: session.market || 'UK',
      currency: session.currency || getCurrencyForMarket(session.market || 'UK'),
      offerPrice: session.offerPrice,
      personality: session.personality,
      difficulty: session.difficulty,
      scenario: session.scenario,
      objective: session.objective,
      gender: 'any',
      ageRange: 'any',
      accent: session.accent || 'british',
      voicePersonality: safeVoicePersonality(session.voicePersonality),
      objectionType: session.objectionType || 'Natural mix (hidden during call)',
      drillFocus: session.drillFocus || 'full_call',
      restoredProspect: session.prospect,
    };
    setActiveSessionId(session.id);
    setActiveSessionConfig(restoredConfig);
    setActivePersonality(session.personality);
    setActiveProspect(session.prospect);
    setActiveMessages(session.messages);
    setActiveLiveState({ ...session.finalState, outcome: 'ongoing' });
    setSessionStartMs(Date.now() - (session.durationSeconds || 0) * 1000);
    setViewingReport(null);
    setRoute(session.mode);
  };

  const handleReopenProspect = (memory: SavedProspectMemory) => {
    const restored: ProspectProfile = {
      id: memory.id,
      fullName: memory.name,
      handle: `@${memory.name.toLowerCase().replace(/\s+/g, '.')}`,
      age: memory.age,
      country: memory.country,
      location: memory.location,
      industry: memory.industry,
      occupation: memory.occupation,
      bio: memory.background,
      followerCount: '—',
      onlineStatus: 'Returning contact',
      personalitySummary: memory.personality,
      communicationStyle: memory.communicationPreferences,
      previousExperiences: memory.previousExperiences,
      storyCaption: '',
      storyTimeAgo: '',
      preCallNotes: `Returning prospect (${memory.conversationCount} prior session(s)). Last trust score: ${memory.trustLevel}/100.`,
      openingLineForCloser: `Hey again — good to reconnect. Remind me where we left things?`,
      startingEmotion: memory.trustLevel >= 60 ? 'Interested' : 'Skeptical',
      startingTrust: memory.trustLevel,
      startingInterest: Math.min(80, Math.max(25, memory.trustLevel)),
      personalGoals: memory.goals,
      personalProblems: memory.problems,
      financialConcerns: memory.financialConcerns,
      buyingMotivations: memory.buyingMotivations,
      hiddenBackstory: memory.background,
      hiddenObjections: memory.hiddenObjections,
      avatarUrl: memory.avatarUrl,
    };
    const cfg: SessionConfig = {
      ...makeModeConfig('live_call'),
      mode: 'live_call',
      industry: memory.industry,
      market: memory.country,
      currency: getCurrencyForMarket(memory.country),
      personality: memory.personality,
      scenario: `Follow-up voice call with returning contact ${memory.name}. Remember your prior conversation details.`,
      objective: 'Continue naturally with full prospect memory.',
      restoredProspect: restored,
      priorConversationSummary: memory.previousConversationDetails,
    };
    setSetupConfig(cfg);
    startRoleplay(cfg);
  };

  const handleSendRoleplayMessage = useCallback(
    async (text: string) => {
      if (!activeSessionConfig || !activeProspect || !activeLiveState || isSending) return;
      const runId = activeRunIdRef.current;

      const userMsgId = `u-${Date.now()}`;
      const userMsg: ChatMessage = { id: userMsgId, sender: 'user', text, timestamp: nowTime(), seen: false };
      setActiveMessages((prev) => [...prev, userMsg]);
      setIsSending(true);
      setRoleplayError(null);

      try {
        const wasLeftOnRead = activeLiveState.leftOnReadActive;
        const responsePromise = sendRoleplayTurn({
          config: activeSessionConfig,
          personality: activePersonality,
          prospect: activeProspect,
          currentState: activeLiveState,
          history: activeMessages,
          userMessage: text,
          isFollowUpAfterRead: wasLeftOnRead,
        });

        if (activeSessionConfig.mode === 'dm_setter' && settings.realisticTypingSpeed) {
          await new Promise((r) => setTimeout(r, 650));
          if (runId !== activeRunIdRef.current) return;
        }
        setActiveMessages((prev) => prev.map((m) => (m.id === userMsgId ? { ...m, seen: true } : m)));
        setIsTyping(true);

        const res = await responsePromise;
        if (runId !== activeRunIdRef.current) return;

        if (settings.realisticTypingSpeed) {
          const waitMs = Math.min(1800, Math.max(450, Math.round(res.typingDelayMs * 0.55)));
          await new Promise((r) => setTimeout(r, waitMs));
          if (runId !== activeRunIdRef.current) return;
        }

        const bubbles = Array.isArray(res.messages) ? res.messages.filter((b) => b.trim().length > 0) : [];
        if (!res.leftOnRead && bubbles.length > 0) {
          for (let i = 0; i < bubbles.length; i++) {
            if (i > 0 && settings.realisticTypingSpeed) {
              await new Promise((r) => setTimeout(r, 650));
              if (runId !== activeRunIdRef.current) return;
            }
            setActiveMessages((prev) => [...prev, { id: `p-${Date.now()}-${i}`, sender: 'prospect', text: bubbles[i].trim(), timestamp: nowTime() }]);
          }
          if (activeSessionConfig.mode === 'closer' && settings.enableVoiceReadout) {
            speakNatural(bubbles.join(' '), activeLiveIdentity?.accent || 'british');
          }
        }

        const existingFacts = new Set(activeLiveState.revealedFacts.map((f) => f.toLowerCase()));
        const mergedFacts = [...activeLiveState.revealedFacts];
        for (const fact of res.newlyRevealedFacts || []) {
          const trimmed = fact.trim();
          if (trimmed && !existingFacts.has(trimmed.toLowerCase())) {
            mergedFacts.push(trimmed);
            existingFacts.add(trimmed.toLowerCase());
          }
        }

        const nextTurn = activeLiveState.turnCount + 1;
        setActiveLiveState({
          emotion: res.emotion,
          privateThought: res.privateThought || '',
          trustScore: res.trustScore,
          interestScore: res.interestScore,
          stage: res.stage,
          revealedFacts: mergedFacts,
          turnCount: nextTurn,
          outcome: res.outcome,
          leftOnReadActive: Boolean(res.leftOnRead && activeSessionConfig.mode === 'dm_setter'),
          emotionHistory: [...activeLiveState.emotionHistory, { turn: nextTurn, emotion: res.emotion, trust: res.trustScore, interest: res.interestScore }],
        });
      } catch (err) {
        if (runId !== activeRunIdRef.current) return;
        setRoleplayError(err instanceof Error ? err.message : 'Failed to receive prospect reply.');
      } finally {
        if (runId === activeRunIdRef.current) {
          setIsTyping(false);
          setIsSending(false);
        }
      }
    },
    [activeSessionConfig, activeProspect, activeLiveState, activeMessages, activePersonality, activeLiveIdentity, isSending, settings.realisticTypingSpeed, settings.enableVoiceReadout]
  );

  const handleEndAndScoreSession = useCallback(async () => {
    if (!activeSessionConfig || !activeProspect || !activeLiveState || isEvaluating) return;
    const existingFinished = activeLiveState.outcome === 'ongoing' ? { ...activeLiveState, outcome: 'ended_early' as const } : activeLiveState;
    setIsEvaluating(true);
    setRoleplayError(null);
    try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
    try {
      const report = await evaluateRoleplay({
        config: activeSessionConfig,
        personality: activePersonality,
        prospect: activeProspect,
        messages: activeMessages,
        finalState: existingFinished,
      });
      const saved: SavedSession = {
        id: activeSessionId || `hs-${Date.now()}`,
        createdAt: new Date().toISOString(),
        durationSeconds: Math.max(1, Math.round((Date.now() - sessionStartMs) / 1000)),
        mode: activeSessionConfig.mode,
        industry: activeSessionConfig.industry,
        market: activeSessionConfig.market,
        currency: activeSessionConfig.currency,
        offerPrice: activeSessionConfig.offerPrice,
        personality: activePersonality,
        difficulty: activeSessionConfig.difficulty,
        scenario: activeSessionConfig.scenario,
        objective: activeSessionConfig.objective,
        objectionType: activeSessionConfig.objectionType,
        accent: activeLiveIdentity?.accent,
        prospectId: activeProspect.id,
        crmLeadId: activeSessionConfig.linkedCrmLeadId,
        prospect: activeProspect,
        messages: activeMessages,
        finalState: existingFinished,
        report,
      };
      await handleSessionSaved(saved);
      clearActiveSim();
    } catch (err) {
      setRoleplayError(err instanceof Error ? err.message : 'Could not evaluate this session.');
    } finally {
      setIsEvaluating(false);
    }
  }, [activeSessionConfig, activeProspect, activeLiveState, activePersonality, activeMessages, activeSessionId, activeLiveIdentity, sessionStartMs, isEvaluating, handleSessionSaved]);

  const handleEndLiveCall = useCallback(
    async (payload: {
      messages: ChatMessage[];
      durationSeconds: number;
      speakingMetrics: { userTurns: number; prospectTurns?: number; avgWordsPerMinute?: number; longestPauseSeconds?: number };
      callNotes: string;
    }) => {
      if (!activeSessionConfig || !activeProspect || !activeLiveIdentity || !activeLiveState) return;
      setIsEvaluating(true);
      setRoleplayError(null);
      try {
        const report = await evaluateLiveCall({
          config: activeSessionConfig,
          personality: activePersonality,
          prospect: activeProspect,
          messages: payload.messages,
          durationSeconds: payload.durationSeconds,
          speakingMetrics: payload.speakingMetrics,
          accent: activeLiveIdentity.accent,
          voicePersonality: activeLiveIdentity.voicePersonality,
          callNotes: payload.callNotes,
        });
        const finalOutcome =
          report.outcomeVerdict === 'Deal Closed'
            ? 'closed_won'
            : report.outcomeVerdict === 'Appointment Booked'
            ? 'booked'
            : report.outcomeVerdict === 'Prospect Lost' || report.outcomeVerdict === 'Hung Up / Rejected'
            ? 'lost'
            : 'ended_early';
        const saved: SavedSession = {
          id: activeSessionId || `hs-live-${Date.now()}`,
          createdAt: new Date().toISOString(),
          durationSeconds: payload.durationSeconds,
          mode: activeSessionConfig.mode,
          industry: activeSessionConfig.industry,
          market: activeSessionConfig.market,
          currency: activeSessionConfig.currency,
          offerPrice: activeSessionConfig.offerPrice,
          personality: activePersonality,
          difficulty: activeSessionConfig.difficulty,
          scenario: activeSessionConfig.scenario,
          objective: activeSessionConfig.objective,
          objectionType: activeSessionConfig.objectionType,
          drillFocus: activeSessionConfig.drillFocus || 'full_call',
          accent: activeLiveIdentity.accent,
          voiceName: activeLiveIdentity.voiceName,
          voicePersonality: activeLiveIdentity.voicePersonality,
          callNotes: payload.callNotes,
          prospectId: activeProspect.id,
          crmLeadId: activeSessionConfig.linkedCrmLeadId,
          extraMeta: {
            avgWordsPerMinute: payload.speakingMetrics.avgWordsPerMinute,
            longestPauseSeconds: payload.speakingMetrics.longestPauseSeconds,
          },
          prospect: activeProspect,
          messages: payload.messages,
          finalState: { ...activeLiveState, outcome: finalOutcome },
          report,
        };
        await handleSessionSaved(saved);
        clearActiveSim();
      } catch (err) {
        setRoleplayError(err instanceof Error ? err.message : 'Could not evaluate live call.');
        clearActiveSim();
      } finally {
        setIsEvaluating(false);
      }
    },
    [activeSessionConfig, activeProspect, activeLiveIdentity, activeLiveState, activePersonality, activeSessionId, handleSessionSaved]
  );

  const handleStartRecommended = (rec: RecommendedNextSession) => {
    const base = makeModeConfig(rec.mode);
    const nextCfg: SessionConfig = {
      ...base,
      mode: rec.mode,
      industry: rec.industry || settings.defaultIndustry,
      difficulty: rec.difficulty,
      scenario: rec.mode === 'dm_setter' ? DM_SCENARIOS[0] : rec.mode === 'live_call' ? LIVE_CALL_SCENARIOS[0] : CLOSER_SCENARIOS[0],
      objective: rec.objective || (rec.mode === 'dm_setter' ? DM_OBJECTIVES[0] : CLOSER_OBJECTIVES[0]),
    };
    setSetupConfig(nextCfg);
    setViewingReport(null);
    if (['dm_setter', 'closer', 'live_call', 'cold_calling', 'no_mercy', 'competitor'].includes(rec.mode)) {
      startRoleplay(nextCfg);
    } else {
      setRoute(rec.mode as NavRoute);
    }
  };

  const handleLaunchFromCrm = (lead: CrmLead, mode: TrainingMode) => {
    const base = makeModeConfig(mode);
    const cfg: SessionConfig = {
      ...base,
      mode,
      industry: lead.industry,
      market: lead.country,
      currency: lead.currency,
      offerPrice: lead.estimatedValue || settings.defaultOfferPrice,
      personality: lead.personality || 'Skeptical prospect',
      scenario: `CRM lead follow-up: ${lead.name} (${lead.source}). ${lead.lastInteractionSummary || ''}`,
      linkedCrmLeadId: lead.id,
    };
    setSetupConfig(cfg);
    setViewingReport(null);
    startRoleplay(cfg);
  };

  const handleClearAllData = async () => {
    await historyDb.clearAll();
    clearSettingsAndCoach();
    setSessions([]);
    setProspects([]);
    setCrmLeads([]);
    setActivities([]);
    setBootcampProgress([]);
    setCommissionScenarios([]);
    setResumes([]);
    setReplays([]);
    setChampionships([]);
    setCertifications([]);
    setJobApplications([]);
    setMultiChannelThreads([]);
    setDealRooms([]);
    setBattleResults([]);
    setEthicsAssessments([]);
    setCoachMessages([]);
    setSettings(loadSettings());
    setDailyTargets(loadDailyTargets());
    setCompanyState(loadSalesCompanyState());
    setViewingReport(null);
    clearActiveSim();
    setRoute('dashboard');
  };

  const isInActiveVoiceCall =
    !viewingReport &&
    VOICE_MODES.has(route as TrainingMode) &&
    activeSessionConfig?.mode === route &&
    Boolean(activeProspect && activeLiveIdentity && activeLiveState);

  const isInActiveSim =
    isInActiveVoiceCall ||
    (!viewingReport && route === 'dm_setter' && activeSessionConfig?.mode === 'dm_setter' && activeProspect && activeLiveState) ||
    (!viewingReport && route === 'closer' && activeSessionConfig?.mode === 'closer' && activeProspect && activeLiveState);

  const currentPageLabel = viewingReport
    ? 'Evaluation Report'
    : FLAT_NAV_ITEMS.find((i) => i.id === route)?.label || 'Dashboard';

  const renderSidebarNav = (collapsed = false) => (
    <nav className={`flex-1 ${collapsed ? 'px-2' : 'px-3'} py-3 space-y-3 overflow-y-auto`} aria-label="Main navigation">
      {NAV_GROUPS.map((group, groupIdx) => {
        const hasActiveItem = group.items.some((i) => !viewingReport && route === i.id);
        const isGroupCollapsed = !collapsed && !hasActiveItem && Boolean(collapsedGroups[group.label]);
        return (
          <div key={group.label} className="space-y-0.5">
            {!collapsed ? (
              <button
                type="button"
                onClick={() => toggleNavGroup(group.label)}
                aria-expanded={!isGroupCollapsed}
                className="w-full flex items-center justify-between px-2.5 py-1 rounded-lg text-[10px] font-semibold uppercase tracking-[0.09em] text-[#64748B] hover:text-[#475569] transition-colors cursor-pointer"
              >
                <span className="truncate">{group.label}</span>
                <ChevronDown
                  className={`w-3 h-3 shrink-0 transition-transform duration-150 ${isGroupCollapsed ? '-rotate-90' : ''}`}
                />
              </button>
            ) : groupIdx > 0 ? (
              <div className="mx-2 my-1.5 border-t border-white/75" aria-hidden="true" />
            ) : null}
            {!isGroupCollapsed &&
              group.items.map((item) => {
                const Icon = item.icon;
                const active = !viewingReport && route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative w-full flex items-center ${collapsed ? 'justify-center px-0' : 'gap-2.5 px-3'} py-2 rounded-2xl text-[12.5px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'hs-neu-active text-[#2563EB] font-semibold'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-white/60 border border-transparent hover:border-white/80'
                    }`}
                  >
                    {active && !collapsed && (
                      <span
                        className="absolute left-1 top-2 bottom-2 w-[3px] rounded-full bg-gradient-to-b from-[#2563EB] to-[#4F46E5] shadow-[0_0_8px_rgba(37,99,235,0.4)]"
                        aria-hidden="true"
                      />
                    )}
                    <Icon
                      className={`w-[15px] h-[15px] shrink-0 transition-colors ${
                        active
                          ? 'text-[#2563EB]'
                          : 'text-[#64748B] group-hover:text-[#2563EB]'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
          </div>
        );
      })}
    </nav>
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F7FB] text-[#0F172A] flex flex-col items-center justify-center gap-5 relative overflow-hidden">
        <div className="hs-ambient-bg" aria-hidden="true">
          <div className="hs-ambient-orb hs-orb-sky" />
          <div className="hs-ambient-orb hs-orb-lavender" />
          <div className="hs-ambient-orb hs-orb-mint" />
          <div className="hs-ambient-orb hs-orb-pearl" />
        </div>
        <div className="relative z-10 flex items-center justify-center">
          <div className="w-16 h-16 rounded-full border-2 border-[#2563EB]/20 border-t-[#2563EB] animate-spin" />
          <div className="absolute">
            <BrandMark compact size="md" />
          </div>
        </div>
        <div className="relative z-10 text-center space-y-1">
          <p className="font-display text-sm font-semibold tracking-tight text-[#0F172A]">
            HumanSales AI
          </p>
          <p className="text-xs text-[#475569]">Initializing your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AuthScreen />
      </Suspense>
    );
  }

  const activeDisplayName = profile?.fullName || user.displayName || settings.displayName;
  const activeEmail = privateEmail || user.email || '';
  const activePhotoUrl = profile?.photoUrl || user.photoURL || '';

  // Real actionable notifications (strictly derived from user data)
  const todayIso = new Date().toISOString().slice(0, 10);
  const doneToday = sessions.filter((s) => (s.createdAt || '').slice(0, 10) === todayIso).length;
  const goalRemaining = Math.max(0, (dailyTargets.completedRoleplays || 4) - doneToday);
  const followUpsDue = crmLeads.filter((l) => l.stage === 'Follow-up Required').length;
  const realNotifications: { id: string; title: string; detail: string; action: () => void }[] = [];
  if (goalRemaining > 0) {
    realNotifications.push({
      id: 'daily-goal',
      title: `${goalRemaining} roleplay${goalRemaining === 1 ? '' : 's'} left today`,
      detail: `${doneToday}/${dailyTargets.completedRoleplays || 4} completed toward your daily target.`,
      action: () => { setNotifOpen(false); handleStartQuickMode('dm_setter'); },
    });
  }
  if (followUpsDue > 0) {
    realNotifications.push({
      id: 'follow-ups',
      title: `${followUpsDue} CRM follow-up${followUpsDue === 1 ? '' : 's'} due`,
      detail: 'Open your pipeline board to advance waiting leads.',
      action: () => { setNotifOpen(false); handleNavigate('crm'); },
    });
  }
  if (sessions[0]) {
    realNotifications.push({
      id: 'last-session',
      title: `Last score: ${sessions[0].report.totalScore}/100`,
      detail: `${sessions[0].title || sessions[0].prospect.fullName} — tap to review debrief.`,
      action: () => { setNotifOpen(false); setViewingReport(sessions[0]); },
    });
  }

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const matchedNavItems = FLAT_NAV_ITEMS.filter(
    (item) => !normalizedSearch || item.label.toLowerCase().includes(normalizedSearch) || item.id.toLowerCase().includes(normalizedSearch)
  ).slice(0, 10);
  const matchedSessions = normalizedSearch
    ? sessions
        .filter((s) => (s.title || s.prospect.fullName).toLowerCase().includes(normalizedSearch) || s.industry.toLowerCase().includes(normalizedSearch))
        .slice(0, 5)
    : [];

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#0F172A] flex relative">
      {/* Luminous Ambient Mesh Orbs */}
      <div className="hs-ambient-bg" aria-hidden="true">
        <div className="hs-ambient-orb hs-orb-sky" />
        <div className="hs-ambient-orb hs-orb-lavender" />
        <div className="hs-ambient-orb hs-orb-mint" />
        <div className="hs-ambient-orb hs-orb-pearl" />
      </div>

      {/* Desktop Slim Floating Liquid Glass Left Rail */}
      <aside
        className={`hidden md:flex ${sidebarCollapsed ? 'w-[68px]' : 'w-[238px]'} shrink-0 flex-col bg-white/45 backdrop-blur-2xl backdrop-saturate-150 border-r border-white/85 shadow-[inset_-1px_0_0_rgba(255,255,255,0.6),8px_0_28px_rgba(30,41,59,0.03)] sticky top-0 h-screen transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] z-20`}
      >
        <div className={`h-16 ${sidebarCollapsed ? 'px-2 justify-center' : 'px-4 justify-between'} flex items-center border-b border-white/80 shrink-0`}>
          {!sidebarCollapsed && (
            <button type="button" onClick={() => handleNavigate('dashboard')} className="text-left cursor-pointer min-w-0">
              <BrandMark size="sm" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            className="p-2 rounded-xl hs-neu-control text-[#475569] hover:text-[#2563EB] transition-all cursor-pointer shrink-0"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>
        {renderSidebarNav(sidebarCollapsed)}
        <div className={`${sidebarCollapsed ? 'p-2.5 flex justify-center' : 'p-3.5'} border-t border-white/80 shrink-0`}>
          {sidebarCollapsed ? (
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              title={`${activeDisplayName} · ${stats.totalSessions} saved · ${stats.dailyStreak}d streak`}
              className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white text-xs font-semibold flex items-center justify-center cursor-pointer shadow-[0_6px_16px_-4px_rgba(37,99,235,0.45)]"
            >
              {activeDisplayName.slice(0, 1).toUpperCase()}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              className="w-full text-left flex items-center gap-2.5 p-2 rounded-2xl hover:bg-white/65 border border-transparent hover:border-white/85 transition-all cursor-pointer min-w-0"
            >
              {activePhotoUrl ? (
                <img src={activePhotoUrl} alt={activeDisplayName} className="w-8 h-8 rounded-xl object-cover shrink-0 border border-white/85 shadow-sm" />
              ) : (
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white text-xs font-semibold flex items-center justify-center shrink-0 shadow-[0_4px_12px_-3px_rgba(37,99,235,0.4)]">
                  {activeDisplayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-semibold text-[#0F172A] truncate">{activeDisplayName}</p>
                <p className="font-mono text-[10px] text-[#64748B] tabular-nums truncate">
                  {stats.totalSessions} saved · {stats.dailyStreak}d streak
                </p>
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-900/15 backdrop-blur-md" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-[276px] max-w-[85vw] h-full hs-liquid-glass bg-white/75 rounded-r-3xl border-y-0 border-l-0 flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/80">
              <BrandMark />
              <button type="button" onClick={() => setMobileNavOpen(false)} className="p-2 rounded-xl hs-neu-control text-[#475569] hover:text-[#0F172A] cursor-pointer" aria-label="Close menu">
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarNav(false)}
          </aside>
        </div>
      )}

      {/* Quick Search Palette (Cmd/Ctrl + K) */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-900/15 backdrop-blur-md" onClick={() => setSearchOpen(false)}>
          <div
            className="w-full max-w-lg rounded-3xl hs-liquid-glass bg-white/80 overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-5 py-4 border-b border-white/80">
              <Search className="w-4 h-4 text-[#2563EB] shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search 42 modules or saved sessions..."
                aria-label="Quick search modules and sessions"
                className="flex-1 bg-transparent text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-[11px] font-mono text-[#475569] hover:text-[#0F172A] px-2.5 py-1 rounded-full hs-neu-inset cursor-pointer"
              >
                Esc
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2.5 space-y-1">
              <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                Modules
              </p>
              {matchedNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      handleNavigate(item.id);
                      setSearchOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-2xl text-xs font-medium text-[#0F172A] hover:bg-[#2563EB]/10 hover:text-[#2563EB] cursor-pointer text-left transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
              {matchedSessions.length > 0 && (
                <>
                  <p className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Saved Sessions
                  </p>
                  {matchedSessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setViewingReport(s);
                        setSearchOpen(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-xs text-[#0F172A] hover:bg-white/75 cursor-pointer text-left transition-colors"
                    >
                      <span className="truncate">{s.title || s.prospect.fullName} · {s.industry}</span>
                      <span className="font-mono text-[#64748B] shrink-0">{s.report.totalScore}/100</span>
                    </button>
                  ))}
                </>
              )}
              {matchedNavItems.length === 0 && matchedSessions.length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-[#64748B]">No matches found.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <header className="h-16 px-4 sm:px-6 hs-liquid-glass rounded-none border-x-0 border-t-0 flex items-center justify-between gap-3 sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setMobileNavOpen(true)} className="md:hidden p-2 -ml-1 rounded-xl hs-neu-control text-[#0F172A] cursor-pointer" aria-label="Open navigation menu">
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-[13px] min-w-0">
              <span className="text-[#64748B] hidden sm:inline">HumanSales AI</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-display font-semibold text-[#0F172A] truncate">{currentPageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Search button */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full hs-neu-inset text-[#475569] hover:text-[#0F172A] text-xs transition-all cursor-pointer"
              aria-label="Search modules and sessions"
              title="Search (Cmd/Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[#2563EB]" />
              <span className="hidden lg:inline">Search...</span>
              <kbd className="hidden lg:inline font-mono text-[10px] text-[#64748B]">⌘K</kbd>
            </button>

            {/* Notifications */}
            <div className="relative">
            <button
              type="button"
              onClick={() => { setNotifOpen((o) => !o); setProfileMenuOpen(false); }}
              className="relative p-2.5 rounded-full hs-neu-control text-[#475569] hover:text-[#2563EB] transition-all cursor-pointer"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {realNotifications.length > 0 && (
                <span className="sr-only">{realNotifications.length} notifications</span>
              )}
            </button>
            {notifOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 mt-2 w-72 rounded-3xl hs-liquid-glass bg-white/85 p-2.5 z-40 space-y-1 animate-fade-up">
                  <div className="px-3 py-2 border-b border-white/80 flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#0F172A]">Activity &amp; Goals</p>
                    <span className="text-[10px] font-mono text-[#64748B]">{realNotifications.length}</span>
                  </div>
                  {realNotifications.length === 0 ? (
                    <p className="px-3 py-4 text-xs text-[#64748B] text-center">You are all caught up.</p>
                  ) : (
                    realNotifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={n.action}
                        className="w-full text-left px-3 py-2.5 rounded-2xl hover:bg-white/80 cursor-pointer space-y-0.5 transition-colors"
                      >
                        <p className="text-xs font-semibold text-[#0F172A]">{n.title}</p>
                        <p className="text-[11px] text-[#475569] leading-snug">{n.detail}</p>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {!isInActiveSim && (
            <button
              type="button"
              onClick={() => handleStartQuickMode(route === 'closer' ? 'closer' : route === 'live_call' ? 'live_call' : 'dm_setter')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full hs-btn-primary text-white text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Roleplay</span>
            </button>
          )}

          {/* Profile Dropdown with Visual Quality Mode Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => { setProfileMenuOpen((o) => !o); setNotifOpen(false); }}
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-full hs-neu-control transition-all cursor-pointer"
              aria-label="Account menu"
            >
              {activePhotoUrl ? (
                <img src={activePhotoUrl} alt={activeDisplayName} className="w-6 h-6 rounded-full object-cover" />
              ) : (
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white text-[11px] font-semibold flex items-center justify-center">
                  {activeDisplayName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
            </button>
            {profileMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setProfileMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-72 rounded-3xl hs-liquid-glass bg-white/85 p-2.5 z-40 space-y-1.5 animate-fade-up">
                  <div className="px-3 py-2 border-b border-white/80">
                    <p className="text-xs font-semibold text-[#0F172A] truncate">{activeDisplayName}</p>
                    <p className="text-[11px] text-[#475569] truncate">{activeEmail}</p>
                  </div>
                  <div className="px-3 py-2 border-b border-white/80 space-y-2">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] inline-flex items-center gap-1.5">
                      <Box className="w-3 h-3" /> Visual Quality
                    </p>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-full hs-neu-inset">
                      {([
                        { id: 'high', label: 'Ultra' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'low', label: 'Performance' },
                      ] as const).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setQualityTier(opt.id)}
                          className={`px-1.5 py-1.5 rounded-full text-[10px] font-semibold transition-all cursor-pointer ${
                            qualityTier === opt.id
                              ? 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white shadow-sm'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        handleNavigate('settings');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-medium text-[#0F172A] hover:bg-white/80 cursor-pointer transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#475569]" />
                      Profile &amp; Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        clearActiveSim();
                        void logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-medium text-[#BE123C] hover:bg-[#F43F5E]/10 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Log Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className={`flex-1 min-w-0 ${!isInActiveSim ? 'pb-20 md:pb-0' : ''}`}>
          {workspaceLoading && (
            <div className="px-5 py-2 bg-blue-600/10 border-b border-blue-500/20 text-xs text-blue-700 dark:text-blue-300 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Loading your private workspace...
            </div>
          )}

          {legacyBanner && (
            <div className="m-4 sm:mx-8 p-4 rounded-3xl hs-pill-amber backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#92400E]">
                  Existing local records found on this browser ({legacyBanner.totalRecords} items)
                </p>
                <p className="text-[11px] text-[#B45309]">
                  Found {legacyBanner.sessionsCount} sessions, {legacyBanner.prospectsCount} prospects, and {legacyBanner.crmLeadsCount} CRM leads. Copy them safely into <strong>{activeEmail}</strong>? Original local backups will NOT be deleted.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={migratingLegacy}
                  onClick={() => void handleMigrateLegacy()}
                  className="px-3.5 py-1.5 rounded-full bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {migratingLegacy ? 'Copying...' : 'Import to my account'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    dismissLegacyPromptForUser(user.uid);
                    setLegacyBanner(null);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-white/75 border border-[#F59E0B]/30 text-[#92400E] text-xs font-medium cursor-pointer"
                >
                  Not now
                </button>
              </div>
            </div>
          )}

          {migrationNotice && (
            <div className="m-4 sm:mx-8 p-3.5 rounded-3xl hs-pill-emerald backdrop-blur-xl flex items-center justify-between gap-3 text-xs text-[#047857]">
              <span>{migrationNotice}</span>
              <button type="button" onClick={() => setMigrationNotice(null)} className="text-xs underline cursor-pointer">
                Dismiss
              </button>
            </div>
          )}
          <Suspense fallback={<RouteFallback />}>
          {viewingReport ? (
            <EvaluationReportView
              session={viewingReport}
              onBack={() => setViewingReport(null)}
              onPracticeAgain={() => {
                if (['dm_setter', 'closer', 'live_call', 'cold_calling', 'no_mercy', 'competitor'].includes(viewingReport.mode)) {
                  startRoleplay({
                    ...makeModeConfig(viewingReport.mode),
                    industry: viewingReport.industry,
                    market: viewingReport.market || 'UK',
                    currency: viewingReport.currency || getCurrencyForMarket(viewingReport.market || 'UK'),
                    offerPrice: viewingReport.offerPrice,
                    personality: viewingReport.personality,
                    difficulty: viewingReport.difficulty,
                    scenario: viewingReport.scenario,
                    objective: viewingReport.objective,
                    accent: viewingReport.accent || 'british',
                    voicePersonality: safeVoicePersonality(viewingReport.voicePersonality),
                    objectionType: viewingReport.objectionType || 'Natural mix (hidden during call)',
                    drillFocus: viewingReport.drillFocus || 'full_call',
                  });
                } else {
                  setViewingReport(null);
                  setRoute(viewingReport.mode as NavRoute);
                }
              }}
              onStartRecommended={handleStartRecommended}
              onOpenInCoach={(s) => {
                setViewingReport(null);
                setCoachAttachId(s.id);
                setRoute('coach');
              }}
              onOpenBreakdown={(s) => {
                setViewingReport(null);
                setBreakdownSessionId(s.id);
                setRoute('call_breakdown');
              }}
            />
          ) : isInActiveVoiceCall && activeSessionConfig && activeProspect && activeLiveIdentity ? (
            <ErrorBoundary fallbackTitle="Live voice call encountered a display error" onReset={clearActiveSim}>
              <LiveVoiceCallSimulator
                config={activeSessionConfig}
                personality={activePersonality}
                prospect={activeProspect}
                identity={activeLiveIdentity}
                isEvaluating={isEvaluating}
                defaultWhisperMode={settings.whisperCoachMode || 'beginner'}
                onEndAndEvaluate={handleEndLiveCall}
                onExitToSetup={clearActiveSim}
              />
            </ErrorBoundary>
          ) : route === 'dashboard' ? (
            <DashboardView
              displayName={activeDisplayName}
              email={activeEmail}
              photoUrl={activePhotoUrl}
              dailyRoleplayGoal={dailyTargets.completedRoleplays}
              recentActivities={activities}
              stats={stats}
              sessions={sessions}
              prospectCount={prospects.length}
              isDark={false}
              psychologyProgress={psychologyProgress}
              phase2Progress={phase2Progress}
              phase3Progress={phase3Progress}
              phase4History={phase4History}
              phase5Appointments={phase5Appointments}
              phase5Interviews={phase5Interviews}
              phase5Mindset={phase5Mindset}
              onNavigate={handleNavigate}
              onStartQuickMode={handleStartQuickMode}
              onOpenSession={(session) => setViewingReport(session)}
              onOpenVideoCallStudio={(opts) => {
                setVideoStudioLaunch(opts || { view: 'lobby' });
                handleNavigate('video_studio');
              }}
            />
          ) : route === 'academy' ? (
            <DailyAcademyView
              stats={stats}
              sessions={sessions}
              bootcampProgress={bootcampProgress}
              dailyTargets={dailyTargets}
              onSaveBootcampDay={async (day) => {
                const updated = await historyDb.upsertBootcampDay(day);
                setBootcampProgress(updated);
              }}
              onSaveDailyTargets={handleSaveDailyTargets}
              onNavigate={handleNavigate}
            />
          ) : route === 'crm' ? (
            <CrmView
              leads={crmLeads}
              activities={activities}
              onSaveLead={async (lead) => {
                const updated = await historyDb.upsertCrmLead(lead);
                setCrmLeads(updated);
              }}
              onDeleteLead={async (id) => {
                const updated = await historyDb.deleteCrmLead(id);
                setCrmLeads(updated);
              }}
              onLaunchRoleplay={handleLaunchFromCrm}
            />
          ) : route === 'sales_floor' ? (
            <SalesFloorView
              displayName={settings.displayName}
              leads={crmLeads}
              activities={activities}
              stats={stats}
              onUpdateLead={async (lead) => {
                const updated = await historyDb.upsertCrmLead(lead);
                setCrmLeads(updated);
              }}
              onLaunchRoleplay={handleLaunchFromCrm}
              onNavigate={handleNavigate}
            />
          ) : route === 'sales_company' ? (
            <SalesCompanyView
              companyState={companyState}
              stats={stats}
              sessions={sessions}
              leads={crmLeads}
              onSaveCompanyState={handleSaveCompanyState}
              onNavigate={handleNavigate}
            />
          ) : route === 'call_breakdown' ? (
            <CallBreakdownView sessions={sessions} initialSessionId={breakdownSessionId} />
          ) : route === 'discovery_lab' ? (
            <DiscoveryLabView onSessionSaved={handleSessionSaved} />
          ) : route === 'deal_rescue' ? (
            <DealRescueView onSessionSaved={handleSessionSaved} />
          ) : route === 'salary_negotiation' ? (
            <SalaryNegotiationView defaultMarket={settings.defaultMarket} onSessionSaved={handleSessionSaved} />
          ) : route === 'commission_calc' ? (
            <CommissionCalculatorView
              savedScenarios={commissionScenarios}
              onSaveScenario={async (sc) => {
                const updated = await historyDb.upsertCommissionScenario(sc);
                setCommissionScenarios(updated);
              }}
              onDeleteScenario={async (id) => {
                const updated = await historyDb.deleteCommissionScenario(id);
                setCommissionScenarios(updated);
              }}
            />
          ) : route === 'resume_portfolio' ? (
            <ResumePortfolioView
              displayName={settings.displayName}
              resumes={resumes}
              sessions={sessions}
              stats={stats}
              onSaveResume={async (doc) => {
                const updated = await historyDb.upsertResume(doc);
                setResumes(updated);
              }}
              onOpenSession={(session) => setViewingReport(session)}
            />
          ) : route === 'interview' ? (
            <InterviewSimulatorView defaultMarket={settings.defaultMarket} onSessionSaved={handleSessionSaved} />
          ) : route === 'conv_intel' ? (
            <ConversationIntelView sessions={sessions} initialSessionId={breakdownSessionId} />
          ) : route === 'replay_lab' ? (
            <ReplayLabView
              sessions={sessions}
              replays={replays}
              onSaveReplay={async (rec) => {
                const updated = await historyDb.saveReplay(rec);
                setReplays(updated);
              }}
            />
          ) : route === 'skill_dna' ? (
            <SkillDnaView sessions={sessions} onNavigate={handleNavigate} />
          ) : route === 'championship' ? (
            <ChampionshipView
              sessions={sessions}
              records={championships}
              onSaveRecord={async (rec) => {
                const updated = await historyDb.saveChampionship(rec);
                setChampionships(updated);
              }}
              onNavigate={handleNavigate}
            />
          ) : route === 'deal_room' ? (
            <DealRoomView
              savedRooms={dealRooms}
              onSaveRoom={async (room) => {
                const updated = await historyDb.upsertDealRoom(room);
                setDealRooms(updated);
              }}
            />
          ) : route === 'product_demo' ? (
            <ProductDemoView onSessionSaved={handleSessionSaved} />
          ) : route === 'buyer_psychology' ? (
            <BuyerPsychologyView defaultIndustry={settings.defaultIndustry} onSessionSaved={handleSessionSaved} />
          ) : route === 'psychology_academy' ? (
            <SalesPsychologyAcademyView
              sessions={sessions}
              progress={psychologyProgress}
              onSaveProgress={handleSavePsychologyProgress}
              onOpenRoleplay={() => handleNavigate('buyer_psychology')}
            />
          ) : route === 'mastery_academy' ? (
            <Phase2MasteryAcademyView
              progress={phase2Progress}
              onSaveProgress={handleSavePhase2Progress}
            />
          ) : route === 'certifications' ? (
            <CertificationsView
              displayName={settings.displayName}
              sessions={sessions}
              stats={stats}
              savedCerts={certifications}
              onSaveCert={async (rec) => {
                const updated = await historyDb.saveCertification(rec);
                setCertifications(updated);
              }}
            />
          ) : route === 'career_launch' ? (
            <CareerLaunchView
              sessions={sessions}
              stats={stats}
              applications={jobApplications}
              onSaveApplication={async (rec) => {
                const updated = await historyDb.upsertJobApplication(rec);
                setJobApplications(updated);
              }}
              onDeleteApplication={async (id) => {
                const updated = await historyDb.deleteJobApplication(id);
                setJobApplications(updated);
              }}
              onNavigate={handleNavigate}
            />
          ) : route === 'accent_lab' ? (
            <AccentLabView onSessionSaved={handleSessionSaved} />
          ) : route === 'multichannel' ? (
            <MultiChannelView
              threads={multiChannelThreads}
              onSaveThread={async (th) => {
                const updated = await historyDb.upsertMultiChannelThread(th);
                setMultiChannelThreads(updated);
              }}
            />
          ) : route === 'battle_arena' ? (
            <BattleArenaView
              results={battleResults}
              onSaveResult={async (rec) => {
                const updated = await historyDb.saveBattleResult(rec);
                setBattleResults(updated);
              }}
            />
          ) : route === 'retention_lab' ? (
            <RetentionLabView onSessionSaved={handleSessionSaved} />
          ) : route === 'ethics_lab' ? (
            <EthicsLabView
              records={ethicsAssessments}
              onSaveRecord={async (rec) => {
                const updated = await historyDb.saveEthicsAssessment(rec);
                setEthicsAssessments(updated);
              }}
            />
          ) : route === 'live_call' ? (
            <LiveCallSetup
              config={setupConfig}
              isGenerating={isGenerating}
              error={roleplayError}
              voiceSource={voiceSource}
              voices={liveVoices}
              onChange={setSetupConfig}
              onStart={() => startRoleplay()}
              onClearError={() => setRoleplayError(null)}
            />
          ) : route === 'no_mercy' ? (
            <NoMercyView
              defaultIndustry={settings.defaultIndustry}
              defaultMarket={settings.defaultMarket}
              defaultOfferPrice={settings.defaultOfferPrice}
              defaultAccent={settings.defaultAccent}
              isGenerating={isGenerating}
              error={roleplayError}
              onStartSession={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
              onClearError={() => setRoleplayError(null)}
            />
          ) : route === 'cold_calling' ? (
            <ColdCallingView
              defaultMarket={settings.defaultMarket}
              defaultDifficulty={settings.defaultDifficulty}
              defaultOfferPrice={settings.defaultOfferPrice}
              defaultAccent={settings.defaultAccent}
              isGenerating={isGenerating}
              error={roleplayError}
              onStartCall={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
              onClearError={() => setRoleplayError(null)}
            />
          ) : route === 'competitor' ? (
            <CompetitorModeView
              defaultIndustry={settings.defaultIndustry}
              defaultMarket={settings.defaultMarket}
              defaultDifficulty={settings.defaultDifficulty}
              defaultOfferPrice={settings.defaultOfferPrice}
              defaultAccent={settings.defaultAccent}
              isGenerating={isGenerating}
              error={roleplayError}
              onStartSession={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
              onClearError={() => setRoleplayError(null)}
            />
          ) : route === 'objections' ? (
            <ObjectionsView
              defaultIndustry={settings.defaultIndustry}
              defaultMarket={settings.defaultMarket}
              defaultDifficulty={settings.defaultDifficulty}
              defaultAccent={settings.defaultAccent}
              defaultOfferPrice={settings.defaultOfferPrice}
              isGenerating={isGenerating}
              error={roleplayError}
              onStartDrill={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
              onClearError={() => setRoleplayError(null)}
            />
          ) : route === 'tonality' ? (
            <TonalityTrainerView
              defaultAccent={settings.defaultAccent === 'american' ? 'american' : 'british'}
              onSessionSaved={handleSessionSaved}
            />
          ) : route === 'audition' ? (
            <SetterAuditionView onSessionSaved={handleSessionSaved} />
          ) : route === 'negotiation' ? (
            <NegotiationLabView
              defaultIndustry={settings.defaultIndustry}
              defaultMarket={settings.defaultMarket}
              defaultOfferPrice={settings.defaultOfferPrice}
              onSessionSaved={handleSessionSaved}
            />
          ) : route === 'follow_up' ? (
            <FollowUpMasteryView
              defaultIndustry={settings.defaultIndustry}
              defaultMarket={settings.defaultMarket}
              defaultOfferPrice={settings.defaultOfferPrice}
              onSessionSaved={handleSessionSaved}
            />
          ) : route === 'english' ? (
            <EnglishFluencyView
              defaultAccent={settings.defaultAccent === 'american' ? 'american' : 'british'}
              onStartLiveVoice={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
              onSessionSaved={handleSessionSaved}
            />
          ) : route === 'english_academy' ? (
            <Phase3EnglishAcademyView
              progress={phase3Progress}
              onSaveProgress={handleSavePhase3Progress}
              onStartLiveVoice={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
            />
          ) : route === 'video_studio' ? (
            <VideoCallStudioView
              progress={phase4History}
              onSaveProgress={handleSavePhase4History}
              onStartLiveVoice={(cfg) => { setSetupConfig(cfg); startRoleplay(cfg); }}
              initialView={videoStudioLaunch.view}
              initialScenarioId={videoStudioLaunch.scenarioId}
            />
          ) : route === 'appointment_studio' ? (
            <AppointmentBookingStudioView
              progress={phase5Appointments}
              onSaveProgress={handleSavePhase5Appointments}
            />
          ) : route === 'interview_academy' ? (
            <ExpertInterviewAcademyView
              progress={phase5Interviews}
              onSaveProgress={handleSavePhase5Interviews}
            />
          ) : route === 'mindset_studio' ? (
            <MindsetStudioView
              progress={phase5Mindset}
              onSaveProgress={handleSavePhase5Mindset}
            />
          ) : route === 'dm_setter' ? (
            activeSessionConfig?.mode === 'dm_setter' && activeProspect && activeLiveState ? (
              <DmSetterSimulator
                config={activeSessionConfig}
                personality={activePersonality}
                prospect={activeProspect}
                messages={activeMessages}
                state={activeLiveState}
                isSending={isSending}
                isTyping={isTyping}
                isEvaluating={isEvaluating}
                showEmotion={settings.showLiveEmotionPanel}
                error={roleplayError}
                onSendMessage={handleSendRoleplayMessage}
                onToggleEmotion={() => handleSaveSettings({ ...settings, showLiveEmotionPanel: !settings.showLiveEmotionPanel })}
                onEndSession={handleEndAndScoreSession}
                onRestartSession={() => activeSessionConfig && startRoleplay(activeSessionConfig)}
                onExitToSetup={clearActiveSim}
                onClearError={() => setRoleplayError(null)}
              />
            ) : (
              <SessionSetup config={setupConfig} isGenerating={isGenerating} error={roleplayError} onChange={setSetupConfig} onStart={() => startRoleplay()} onClearError={() => setRoleplayError(null)} />
            )
          ) : route === 'closer' ? (
            activeSessionConfig?.mode === 'closer' && activeProspect && activeLiveState ? (
              <CloserSimulator
                config={activeSessionConfig}
                personality={activePersonality}
                prospect={activeProspect}
                messages={activeMessages}
                state={activeLiveState}
                isSending={isSending}
                isTyping={isTyping}
                isEvaluating={isEvaluating}
                showEmotion={settings.showLiveEmotionPanel}
                voiceReadout={settings.enableVoiceReadout}
                error={roleplayError}
                onSendMessage={handleSendRoleplayMessage}
                onToggleEmotion={() => handleSaveSettings({ ...settings, showLiveEmotionPanel: !settings.showLiveEmotionPanel })}
                onToggleVoiceReadout={() => handleSaveSettings({ ...settings, enableVoiceReadout: !settings.enableVoiceReadout })}
                onEndSession={handleEndAndScoreSession}
                onRestartSession={() => activeSessionConfig && startRoleplay(activeSessionConfig)}
                onExitToSetup={clearActiveSim}
                onClearError={() => setRoleplayError(null)}
              />
            ) : (
              <SessionSetup config={setupConfig} isGenerating={isGenerating} error={roleplayError} onChange={setSetupConfig} onStart={() => startRoleplay()} onClearError={() => setRoleplayError(null)} />
            )
          ) : route === 'history' ? (
            <ChatHistoryView
              sessions={sessions}
              prospects={prospects}
              onOpenReport={(s) => setViewingReport(s)}
              onContinueSession={handleContinueSession}
              onReopenProspect={handleReopenProspect}
              onDeleteProspect={async (id) => {
                const updated = await historyDb.deleteProspect(id);
                setProspects(updated);
              }}
              onRenameSession={async (id, title) => {
                const updated = await historyDb.renameSession(id, title);
                setSessions(updated);
              }}
              onDeleteSession={async (id) => {
                const updated = await historyDb.deleteSession(id);
                setSessions(updated);
              }}
              onClearAll={async () => {
                await historyDb.clearAll();
                setSessions([]);
                setProspects([]);
              }}
              onStartMode={handleStartQuickMode}
            />
          ) : route === 'coach' ? (
            <AiCoachView
              messages={coachMessages}
              sessions={sessions}
              stats={stats}
              initialAttachedSessionId={coachAttachId}
              onSaveMessages={handleSaveCoachMessages}
              onClearInitialAttachment={() => setCoachAttachId(null)}
            />
          ) : route === 'progress' ? (
            <ProgressView
              stats={stats}
              sessions={sessions}
              onOpenSession={(session) => setViewingReport(session)}
              onDeleteSession={async (id) => {
                const updated = await historyDb.deleteSession(id);
                setSessions(updated);
              }}
              onStartMode={handleStartQuickMode}
              onExportWorkspace={handleExportWorkspace}
            />
          ) : (
            <ProfileSettingsView
              settings={settings}
              sessions={sessions}
              onSaveSettings={handleSaveSettings}
              onClearAllData={handleClearAllData}
            />
          )}
          </Suspense>
        </main>

        {/* Floating Liquid Glass Mobile Navigation Dock */}
        {!isInActiveSim && (
          <nav
            aria-label="Mobile quick navigation"
            className="md:hidden fixed bottom-3.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2.5 py-2 rounded-full hs-liquid-glass bg-white/65 max-w-[94vw]"
          >
            {[
              { id: 'dashboard' as NavRoute, label: 'Home', icon: LayoutDashboard },
              { id: 'dm_setter' as NavRoute, label: 'DM', icon: MessageCircle },
              { id: 'live_call' as NavRoute, label: 'Voice', icon: Mic },
              { id: 'crm' as NavRoute, label: 'CRM', icon: KanbanSquare },
              { id: 'progress' as NavRoute, label: 'Stats', icon: BarChart3 },
            ].map((item) => {
              const Icon = item.icon;
              const active = !viewingReport && route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center min-w-[56px] py-1.5 px-2.5 rounded-full text-[10px] font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                    active
                      ? 'hs-neu-active text-[#2563EB] font-semibold'
                      : 'text-[#64748B] border border-transparent hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-0.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </div>
  );
}
