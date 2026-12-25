import {
  AccentCode,
  AccentPreference,
  CurrencyCode,
  DifficultyLevel,
  EmotionState,
  GenderPreference,
  MarketCountry,
  ResolvedLiveIdentity,
  SessionConfig,
  TrainingMode,
  VoicePersonality,
} from '../types';

export const COACH_AVATAR = '/src/assets/images/coach_david_mentor_1798102555916.jpg';

export interface AvatarCandidate {
  url: string;
  hint: string;
  gender: 'male' | 'female';
  ageRange: 'young_adult' | 'mid_career' | 'mature';
  matches: string[];
}

export const PROSPECT_AVATARS: AvatarCandidate[] = [
  {
    url: '/src/assets/images/prospect_james_owner_1798102552632.jpg',
    hint: '39-year-old man, business owner',
    gender: 'male',
    ageRange: 'mid_career',
    matches: [
      'Skeptical prospect',
      'Analytical entrepreneur',
      'Distrustful prospect',
      'Previous coaching buyer',
      'Difficult negotiator',
      'Has money but does not trust the offer',
    ],
  },
  {
    url: '/src/assets/images/prospect_chloe_founder_1798102553687.jpg',
    hint: '31-year-old woman, entrepreneur',
    gender: 'female',
    ageRange: 'young_adult',
    matches: [
      'Skeptical prospect',
      'Indecisive prospect',
      'Price-conscious prospect',
      'Needs partner approval',
      'Interested but has no urgency',
      'Short-answer prospect',
    ],
  },
  {
    url: '/src/assets/images/prospect_marcus_exec_1798102554348.jpg',
    hint: '44-year-old Black man, director',
    gender: 'male',
    ageRange: 'mature',
    matches: [
      'Busy CEO',
      'Highly experienced business owner',
      'Analytical entrepreneur',
      'Angry prospect',
      'Difficult negotiator',
      'Has money but does not trust the offer',
    ],
  },
  {
    url: '/src/assets/images/prospect_priya_coachbuyer_1798102552636.jpg',
    hint: '29-year-old South Asian woman',
    gender: 'female',
    ageRange: 'young_adult',
    matches: [
      'Friendly prospect',
      'Shy prospect',
      'Nervous first-time buyer',
      'Trusts the offer but cannot afford it',
      'Emotional prospect',
      'Indecisive prospect',
    ],
  },
  {
    url: '/src/assets/images/prospect_hannah_fitness_1798102553938.jpg',
    hint: '35-year-old woman, active professional',
    gender: 'female',
    ageRange: 'mid_career',
    matches: [
      'Friendly prospect',
      'Talkative prospect',
      'Emotional prospect',
      'Needs partner approval',
      'Previous coaching buyer',
    ],
  },
];

export function pickAvatarForSelection(params: {
  personality?: string;
  gender?: 'male' | 'female';
  ageRange?: 'young_adult' | 'mid_career' | 'mature';
}): AvatarCandidate {
  let pool = PROSPECT_AVATARS;

  if (params.gender) {
    const byGender = pool.filter((a) => a.gender === params.gender);
    if (byGender.length > 0) pool = byGender;
  }
  if (params.personality) {
    const byPers = pool.filter((a) => a.matches.includes(params.personality!));
    if (byPers.length > 0) pool = byPers;
  }
  if (params.ageRange) {
    const byAge = pool.filter((a) => a.ageRange === params.ageRange);
    if (byAge.length > 0) pool = byAge;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function pickAvatarForPersonality(personality: string): AvatarCandidate {
  return pickAvatarForSelection({ personality });
}

// Complete 40-industry library
export const INDUSTRIES: string[] = [
  'US Stock Market Education',
  'Forex Education',
  'Cryptocurrency Education',
  'Real Estate Investing',
  'Real Estate Coaching',
  'Business Coaching',
  'Fitness Coaching',
  'Weight Loss Coaching',
  'Life Coaching',
  'Relationship Coaching',
  'Executive Coaching',
  'Career Coaching',
  'Sales Training',
  'Digital Marketing',
  'Lead Generation',
  'AI Automation',
  'SaaS Software',
  'E-commerce',
  'Shopify',
  'Amazon FBA',
  'Online Education',
  'Personal Development',
  'Wealth Education',
  'Financial Education',
  'Insurance Education',
  'Immigration Consulting',
  'Luxury Travel',
  'B2B Consulting',
  'Mastermind Programmes',
  'Webinar Programmes',
  'Leadership Coaching',
  'Health and Wellness',
  'YouTube Automation',
  'Content Creation',
  'Recruitment Consulting',
  'Marketing Agency',
  'Business Scaling',
  'Entrepreneurship',
  'Public Speaking',
  'Productivity Coaching',
];

export const FINANCIAL_EDUCATION_INDUSTRIES = new Set([
  'US Stock Market Education',
  'Forex Education',
  'Cryptocurrency Education',
  'Real Estate Investing',
  'Wealth Education',
  'Financial Education',
  'Insurance Education',
]);

export function isFinancialEducationIndustry(industry: string): boolean {
  return FINANCIAL_EDUCATION_INDUSTRIES.has(industry);
}

export interface MarketMeta {
  code: MarketCountry;
  label: string;
  defaultCurrency: CurrencyCode;
  defaultAccent: AccentCode;
  cities: string[];
  expressionHint: string;
}

export const MARKETS: MarketMeta[] = [
  {
    code: 'UK',
    label: 'United Kingdom',
    defaultCurrency: 'GBP',
    defaultAccent: 'british',
    cities: ['London', 'Manchester', 'Bristol', 'Leeds', 'Edinburgh', 'Birmingham'],
    expressionHint: 'Natural British English ("fair enough", "to be honest", "hiya", "cheers", "I’ll have a think")',
  },
  {
    code: 'US',
    label: 'United States',
    defaultCurrency: 'USD',
    defaultAccent: 'american',
    cities: ['Austin', 'New York', 'Chicago', 'Miami', 'Seattle', 'Denver'],
    expressionHint: 'Natural American English ("makes sense", "honestly", "appreciate that", "ballpark")',
  },
  {
    code: 'UAE',
    label: 'United Arab Emirates',
    defaultCurrency: 'AED',
    defaultAccent: 'british',
    cities: ['Dubai', 'Abu Dhabi', 'Sharjah'],
    expressionHint: 'International Dubai/UAE business English, pragmatic and time-focused',
  },
  {
    code: 'Canada',
    label: 'Canada',
    defaultCurrency: 'CAD',
    defaultAccent: 'canadian',
    cities: ['Toronto', 'Vancouver', 'Calgary', 'Montreal'],
    expressionHint: 'Polite, grounded Canadian conversational English ("fair point", "makes sense", "for sure")',
  },
  {
    code: 'Australia',
    label: 'Australia',
    defaultCurrency: 'AUD',
    defaultAccent: 'australian',
    cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'],
    expressionHint: 'Direct, relaxed Australian English ("no worries", "fair enough", "reckon")',
  },
  {
    code: 'India',
    label: 'India',
    defaultCurrency: 'INR',
    defaultAccent: 'british',
    cities: ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'],
    expressionHint: 'Clear, professional Indian business English — respectful, practical, value-conscious, zero stereotypes',
  },
];

export const CURRENCIES: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: 'GBP', symbol: '£', label: 'GBP (£)' },
  { code: 'USD', symbol: '$', label: 'USD ($)' },
  { code: 'AED', symbol: 'AED ', label: 'AED' },
  { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$)' },
  { code: 'INR', symbol: '₹', label: 'INR (₹)' },
];

export function formatMoney(amount: number, currency: CurrencyCode = 'GBP'): string {
  const meta = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];
  return `${meta.symbol}${Number(amount || 0).toLocaleString('en-GB')}`;
}

export function getCurrencyForMarket(market: MarketCountry): CurrencyCode {
  return MARKETS.find((m) => m.code === market)?.defaultCurrency || 'GBP';
}

export function getDefaultAccentForMarket(market: MarketCountry): AccentCode {
  return MARKETS.find((m) => m.code === market)?.defaultAccent || 'british';
}

export const ACCENT_OPTIONS: { id: AccentCode; label: string; locale: string; desc: string }[] = [
  { id: 'british', label: 'British English', locale: 'en-GB', desc: 'Natural UK accent, phrasing, and cadence.' },
  { id: 'american', label: 'American English', locale: 'en-US', desc: 'Natural US accent, phrasing, and cadence.' },
  { id: 'australian', label: 'Australian English', locale: 'en-AU', desc: 'Natural Australian tone and expressions.' },
  { id: 'canadian', label: 'Canadian English', locale: 'en-CA', desc: 'Natural Canadian accent and polite tone.' },
];

export function getAccentLabel(accent?: AccentCode): string {
  return ACCENT_OPTIONS.find((a) => a.id === accent)?.label || 'British English';
}

export const OFFER_PRICES = [1000, 2000, 3000, 5000, 10000, 15000];

// Complete 20-personality generator list + Random surprise
export const PERSONALITIES = [
  'Random surprise',
  'Friendly prospect',
  'Skeptical prospect',
  'Busy CEO',
  'Shy prospect',
  'Nervous first-time buyer',
  'Analytical entrepreneur',
  'Emotional prospect',
  'Angry prospect',
  'Price-conscious prospect',
  'Previous coaching buyer',
  'Indecisive prospect',
  'Highly experienced business owner',
  'Distrustful prospect',
  'Short-answer prospect',
  'Talkative prospect',
  'Difficult negotiator',
  'Interested but has no urgency',
  'Has money but does not trust the offer',
  'Trusts the offer but cannot afford it',
  'Needs partner approval',
];

// Dedicated 14-objection handling library + Natural mix
export const OBJECTION_TYPES = [
  'Natural mix (hidden during call)',
  "It's too expensive",
  'I need to think about it',
  'I need to speak to my partner',
  "I don't trust online coaching",
  "I've tried this before",
  "I don't have time",
  "I don't see the value",
  'Can you guarantee results?',
  'Why should I choose you?',
  'I can find something cheaper',
  'Send me the details',
  "I'm not ready",
  'I need more information',
  "I don't have the budget",
];

export interface ObjectionDrillMeta {
  id: string;
  objection: string;
  category: string;
  tip: string;
}

export const OBJECTION_DRILLS: ObjectionDrillMeta[] = [
  { id: 'too_expensive', objection: "It's too expensive", category: 'Price', tip: 'Pause calmly. Ask whether it feels like a cash-flow issue or a value certainty issue.' },
  { id: 'think_about_it', objection: 'I need to think about it', category: 'Stall', tip: 'Isolate what specifically feels unresolved so they are not left guessing alone.' },
  { id: 'partner_approval', objection: 'I need to speak to my partner', category: 'Decision', tip: 'Respect the relationship and ask what concerns their partner will raise first.' },
  { id: 'no_trust_online', objection: "I don't trust online coaching", category: 'Trust', tip: 'Acknowledge why online programmes earn scepticism and explain concrete support.' },
  { id: 'tried_before', objection: "I've tried this before", category: 'History', tip: 'Ask what broke down last time instead of defending your programme immediately.' },
  { id: 'no_time', objection: "I don't have time", category: 'Bandwidth', tip: 'Explore what takes their hours today and how realistic weekly pacing works.' },
  { id: 'no_value', objection: "I don't see the value", category: 'Value', tip: 'Connect the offer back to their exact stated pain and cost of staying stuck.' },
  { id: 'guarantee', objection: 'Can you guarantee results?', category: 'Risk', tip: 'Be honest. Explain what you guarantee (process/support) without making false promises.' },
  { id: 'why_you', objection: 'Why should I choose you?', category: 'Differentiation', tip: 'Stay grounded and ask what criteria actually matter most to them right now.' },
  { id: 'cheaper', objection: 'I can find something cheaper', category: 'Comparison', tip: 'Compare hidden costs of guesswork versus guided accountability without putting others down.' },
  { id: 'send_details', objection: 'Send me the details', category: 'Brush-off', tip: 'Agree warmly, then ask which single question the details need to answer.' },
  { id: 'not_ready', objection: "I'm not ready", category: 'Timing', tip: 'Check what needs to change for them to feel ready — and when that happens.' },
  { id: 'more_info', objection: 'I need more information', category: 'Uncertainty', tip: 'Find the one missing piece rather than dumping an overwhelming monologue.' },
  { id: 'no_budget', objection: "I don't have the budget", category: 'Affordability', tip: 'Clarify comfortably whether they should pause for now or explore realistic timing.' },
];

export const VOICE_PERSONALITIES: VoicePersonality[] = [
  'Calm',
  'Energetic',
  'Professional',
  'Nervous',
  'Confident',
  'Skeptical',
  'Friendly',
  'Serious',
];

export const DIFFICULTY_LEVELS: {
  id: DifficultyLevel;
  levelNumber: number;
  description: string;
}[] = [
  { id: 'Beginner', levelNumber: 1, description: 'Friendly prospects, easy discovery, and simple objections.' },
  { id: 'Intermediate', levelNumber: 2, description: 'Moderate resistance, hesitation, and qualification tests.' },
  { id: 'Advanced', levelNumber: 3, description: 'Sceptical prospects, layered objections, and sharp questions.' },
  { id: 'Expert', levelNumber: 4, description: 'Complex decisions, emotional resistance, and firm negotiation.' },
  { id: 'Elite', levelNumber: 5, description: 'Multi-layered hidden objections, high-pressure realism, unpredictable pacing.' },
];

export const DM_SCENARIOS = [
  'Story reply opener (prospect viewed or reacted to your recent post)',
  'New Instagram follower who liked 2 posts',
  'Warm inbound comment ("INFO") on a coaching reel',
  'Past enquirer who went quiet 3 weeks ago',
  'Cold DM opener after seeing their profile bio',
];

export const CLOSER_SCENARIOS = [
  'Full discovery and high-ticket closing call (booked via DM setter)',
  'Second follow-up call after prospect needed time to think',
  'Inbound webinar attendee consultation call',
  'Referral call with a cautious prospect asking about price early',
  'High-pressure call with a prospect comparing 2 other providers',
];

export const LIVE_CALL_SCENARIOS = [
  '35-year-old US professional wanting to learn stock investing but afraid of losing money',
  '38-year-old UK professional who tried multiple fitness programmes but struggles to stay consistent',
  'US business owner earning solid revenue but stuck scaling beyond their current plateau',
  'Dubai-based real estate investor interested in property education but cautious about risks',
  'Digital marketing agency owner wanting qualified leads after wasting money on past agencies',
  'Skeptical previous coaching buyer who spent £4,000 before and felt unsupported',
  'SaaS founder deciding whether to invest in strategic consulting while managing tight cash flow',
  'Generate a fresh realistic scenario automatically for this industry',
];

export interface LiveScenarioPreset {
  id: string;
  label: string;
  summary: string;
  config: Partial<SessionConfig>;
}

export const LIVE_SCENARIO_PRESETS: LiveScenarioPreset[] = [
  {
    id: 'us_stocks',
    label: 'US Stock Market · $3,000',
    summary: '35-year-old US professional afraid of losing savings; needs ethical clarity.',
    config: {
      industry: 'US Stock Market Education',
      market: 'US',
      currency: 'USD',
      offerPrice: 3000,
      accent: 'american',
      gender: 'male',
      voicePersonality: 'Skeptical',
      personality: 'Analytical entrepreneur',
      objectionType: 'Can you guarantee results?',
      scenario: LIVE_CALL_SCENARIOS[0],
      objective: 'Run calm discovery, educate ethically without promising profits, and address risk concerns',
      drillFocus: 'full_call',
    },
  },
  {
    id: 'uk_fit_2k',
    label: 'UK Fitness Coaching · £2,000',
    summary: '38-year-old UK professional struggling with consistency and busy weeks.',
    config: {
      industry: 'Fitness Coaching',
      market: 'UK',
      currency: 'GBP',
      offerPrice: 2000,
      accent: 'british',
      gender: 'female',
      voicePersonality: 'Nervous',
      personality: 'Emotional prospect',
      objectionType: "I've tried this before",
      scenario: LIVE_CALL_SCENARIOS[1],
      objective: 'Build genuine rapport and uncover why past plans failed',
      drillFocus: 'full_call',
    },
  },
  {
    id: 'us_biz_5k',
    label: 'US Business Coaching · $5,000',
    summary: 'Owner earning revenue but stuck at a plateau; protective of time and ROI.',
    config: {
      industry: 'Business Coaching',
      market: 'US',
      currency: 'USD',
      offerPrice: 5000,
      accent: 'american',
      gender: 'male',
      voicePersonality: 'Confident',
      personality: 'Busy CEO',
      objectionType: "I don't have time",
      scenario: LIVE_CALL_SCENARIOS[2],
      objective: 'Hold calm call control, qualify urgency, and earn commitment honestly',
      drillFocus: 'full_call',
    },
  },
  {
    id: 'dubai_re',
    label: 'Dubai Real Estate · AED 15,000',
    summary: 'Pragmatic UAE investor weighing downside risk and comparing options.',
    config: {
      industry: 'Real Estate Investing',
      market: 'UAE',
      currency: 'AED',
      offerPrice: 15000,
      accent: 'british',
      gender: 'female',
      voicePersonality: 'Serious',
      personality: 'Has money but does not trust the offer',
      objectionType: 'Why should I choose you?',
      scenario: LIVE_CALL_SCENARIOS[3],
      objective: 'Build credibility without hype and explain risk honestly',
      drillFocus: 'full_call',
    },
  },
  {
    id: 'agency_leads',
    label: 'Digital Marketing · $5,000',
    summary: 'Agency owner burned by past lead-gen retainers; checks every claim.',
    config: {
      industry: 'Digital Marketing',
      market: 'US',
      currency: 'USD',
      offerPrice: 5000,
      accent: 'american',
      gender: 'male',
      voicePersonality: 'Skeptical',
      personality: 'Previous coaching buyer',
      objectionType: "I don't trust online coaching",
      scenario: LIVE_CALL_SCENARIOS[4],
      objective: 'Separate past bad experiences from your offer through strong listening',
      drillFocus: 'full_call',
    },
  },
  {
    id: 'au_exec',
    label: 'Australia Executive · A$10,000',
    summary: 'Direct Sydney director deciding carefully with partner approval in play.',
    config: {
      industry: 'Executive Coaching',
      market: 'Australia',
      currency: 'AUD',
      offerPrice: 10000,
      accent: 'australian',
      gender: 'male',
      voicePersonality: 'Calm',
      personality: 'Needs partner approval',
      objectionType: 'I need to speak to my partner',
      scenario: LIVE_CALL_SCENARIOS[7],
      objective: 'Uncover decision criteria and handle partner approval calmly',
      drillFocus: 'full_call',
    },
  },
];

export const DM_OBJECTIVES = [
  'Open naturally and book a qualified discovery call',
  'Uncover their real pain point before mentioning a call',
  'Build trust with a sceptical prospect who dislikes sales DMs',
  'Qualify budget and urgency without sounding pushy',
  'Recover a stalled conversation and follow up naturally',
];

export const CLOSER_OBJECTIVES = [
  'Run full discovery and close the full investment ethically on the call',
  'Handle the price or "I need to think about it" objection calmly',
  'Uncover emotional motivation before presenting the offer',
  'Navigate the "I need to speak to my partner" objection',
  'Earn trust from a buyer burned by a previous programme',
];

export const DM_STAGES = [
  'Opening',
  'Rapport',
  'Discovery',
  'Qualification',
  'Objection Handling',
  'Pitching Call',
  'Appointment Booked',
];

export const CLOSER_STAGES = [
  'Opening & Rapport',
  'Current Situation',
  'Pain & Emotional Discovery',
  'Desired Outcome',
  'Offer Presentation',
  'Objection Handling',
  'Asking for the Sale',
  'Closed Won',
];

export const EMOTION_COLORS: Record<EmotionState, { text: string; bg: string; border: string }> = {
  Curious: { text: 'text-[#1D4ED8]', bg: 'bg-[#2563EB]/10', border: 'border-[#2563EB]/25' },
  Excited: { text: 'text-[#4338CA]', bg: 'bg-[#4F46E5]/10', border: 'border-[#4F46E5]/25' },
  Confused: { text: 'text-[#B45309]', bg: 'bg-[#F59E0B]/14', border: 'border-[#F59E0B]/30' },
  Nervous: { text: 'text-[#B45309]', bg: 'bg-[#F59E0B]/12', border: 'border-[#F59E0B]/28' },
  Frustrated: { text: 'text-[#BE123C]', bg: 'bg-[#F43F5E]/12', border: 'border-[#F43F5E]/28' },
  Skeptical: { text: 'text-[#B45309]', bg: 'bg-[#D97706]/12', border: 'border-[#D97706]/28' },
  Defensive: { text: 'text-[#BE123C]', bg: 'bg-[#F43F5E]/14', border: 'border-[#F43F5E]/32' },
  Interested: { text: 'text-[#2563EB]', bg: 'bg-[#2563EB]/12', border: 'border-[#2563EB]/28' },
  Overwhelmed: { text: 'text-[#6D28D9]', bg: 'bg-[#7C3AED]/10', border: 'border-[#7C3AED]/25' },
  Trusting: { text: 'text-[#059669]', bg: 'bg-[#10B981]/12', border: 'border-[#10B981]/28' },
  Hesitant: { text: 'text-[#475569]', bg: 'bg-white/65', border: 'border-slate-300/60' },
  'Ready to buy': { text: 'text-[#047857]', bg: 'bg-[#10B981]/15', border: 'border-[#10B981]/35' },
};

export function resolvePersonality(selected: string): string {
  if (selected !== 'Random surprise') return selected;
  const real = PERSONALITIES.filter((p) => p !== 'Random surprise');
  return real[Math.floor(Math.random() * real.length)];
}

export function resolveAccent(accent: AccentPreference): AccentCode {
  if (accent !== 'random') return accent;
  const list: AccentCode[] = ['british', 'american', 'australian', 'canadian'];
  return list[Math.floor(Math.random() * list.length)];
}

export function resolveLiveIdentity(config: SessionConfig): Omit<ResolvedLiveIdentity, 'voiceName' | 'voiceDisplayName'> {
  const gender: 'male' | 'female' =
    config.gender === 'male' || config.gender === 'female'
      ? config.gender
      : Math.random() > 0.5
      ? 'male'
      : 'female';

  const ageRange: 'young_adult' | 'mid_career' | 'mature' =
    config.ageRange !== 'any'
      ? config.ageRange
      : config.personality === 'Busy CEO' || config.personality === 'Highly experienced business owner'
      ? 'mature'
      : config.personality === 'Nervous first-time buyer'
      ? 'young_adult'
      : 'mid_career';

  const accent = resolveAccent(config.accent);

  return {
    gender,
    ageRange,
    accent,
    voicePersonality: config.voicePersonality,
  };
}

export function getDefaultConfig(
  mode: TrainingMode,
  defaults?: {
    industry?: string;
    market?: MarketCountry;
    offerPrice?: number;
    difficulty?: DifficultyLevel;
    accent?: AccentPreference;
  }
): SessionConfig {
  const market = defaults?.market || 'UK';
  return {
    mode,
    industry: defaults?.industry || 'Business Coaching',
    market,
    currency: getCurrencyForMarket(market),
    offerPrice: defaults?.offerPrice || 3000,
    personality: 'Random surprise',
    difficulty: defaults?.difficulty || 'Beginner',
    scenario:
      mode === 'dm_setter'
        ? DM_SCENARIOS[0]
        : mode === 'live_call'
        ? LIVE_CALL_SCENARIOS[7]
        : CLOSER_SCENARIOS[0],
    objective: mode === 'dm_setter' ? DM_OBJECTIVES[0] : CLOSER_OBJECTIVES[0],
    gender: 'any' as GenderPreference,
    ageRange: 'any',
    accent: defaults?.accent || getDefaultAccentForMarket(market),
    voicePersonality: 'Calm',
    objectionType: OBJECTION_TYPES[0],
    drillFocus: 'full_call',
  };
}

// ---------- PRO EDITION SCENARIO LIBRARIES ----------

export const MODE_DISPLAY_LABELS: Record<TrainingMode, string> = {
  dm_setter: 'DM Setter',
  closer: 'High Ticket Closer',
  live_call: 'Live Voice Call',
  cold_calling: 'Cold Calling',
  no_mercy: 'No Mercy Mode',
  competitor: 'Competitor Mode',
  tonality: 'Tonality Trainer',
  audition: 'Setter Audition',
  negotiation: 'Negotiation Lab',
  follow_up: 'Follow-up Mastery',
  english: 'English Fluency',
  discovery_lab: 'Discovery Lab',
  deal_rescue: 'Deal Rescue',
  salary_negotiation: 'Salary Negotiation',
  interview: 'Interview Simulator',
  replay_lab: 'Customer Replay Lab',
  championship: 'Sales Championship',
  deal_room: 'Enterprise Deal Room',
  product_demo: 'Product Demo Simulator',
  buyer_psychology: 'Buyer Psychology',
  certifications: 'Certification Centre',
  accent_lab: 'Accent & Comm Lab',
  multichannel: 'Multi-Channel Sim',
  battle_arena: 'AI Battle Arena',
  retention_lab: 'Retention & Upsell',
  ethics_lab: 'Sales Ethics Lab',
};

export function getModeLabel(mode: TrainingMode): string {
  return MODE_DISPLAY_LABELS[mode] || mode;
}

export const NO_MERCY_DIFFICULTIES = [
  { id: 'Difficult' as const, desc: 'Guarded buyer, pushes back firmly on vague claims.' },
  { id: 'Very Difficult' as const, desc: 'Challenging objections, low patience, tests composure.' },
  { id: 'Expert' as const, desc: 'Remembers every slip-up, layered resistance, demands specifics.' },
  { id: 'Elite' as const, desc: 'Brutal real-world resistance, zero hints, may walk away fast.' },
];

export const NO_MERCY_SCENARIOS = [
  { id: 'skeptical_ceo', label: 'Skeptical CEO', personality: 'Busy CEO', desc: 'Time-poor CEO who hates fluff and challenges every second of the call.' },
  { id: 'angry_owner', label: 'Angry business owner', personality: 'Angry prospect', desc: 'Frustrated by past wasted spend; sharp and defensive right from hello.' },
  { id: 'burned_buyer', label: 'Previous coaching buyer with bad experiences', personality: 'Previous coaching buyer', desc: 'Paid £4k+ before with zero support. Expects another empty promise.' },
  { id: 'price_sensitive', label: 'Price-sensitive prospect', personality: 'Price-conscious prospect', desc: 'Constantly drags the call back to cost and cheaper alternatives.' },
  { id: 'analytical_investor', label: 'Highly analytical investor', personality: 'Analytical entrepreneur', desc: 'Demands logic, timelines, tradeoffs, and proof — catches exaggeration instantly.' },
  { id: 'busy_entrepreneur', label: 'Busy entrepreneur', personality: 'Short-answer prospect', desc: 'Multi-tasking, short replies, ready to hang up if you ramble.' },
  { id: 'distrust_online', label: 'Prospect who does not trust online businesses', personality: 'Distrustful prospect', desc: 'Deeply skeptical of online coaching and digital programmes.' },
  { id: 'wants_guarantees', label: 'Prospect who wants guaranteed results', personality: 'Difficult negotiator', desc: 'Pushes you hard to promise unrealistic outcomes or full risk removal.' },
  { id: 'challenges_offer', label: 'Prospect who continuously challenges the offer', personality: 'Highly experienced business owner', desc: 'Questions every piece of your delivery, support, and differentiation.' },
];

export const COLD_CALL_INDUSTRIES = [
  'Business Coaching',
  'Real Estate Investing',
  'Marketing Agency',
  'SaaS Software',
  'Fitness Coaching',
  'Financial Education',
  'Recruitment Consulting',
  'B2B Consulting',
  'E-commerce',
  'AI Automation',
];

export const COLD_CALL_SCENARIOS = [
  { id: 'cold_outbound', label: 'Cold outbound call', desc: 'First-time dial with a stranger who does not know you.' },
  { id: 'gatekeeper', label: 'Gatekeeper conversation', desc: 'Get politely past an assistant or reception to the decision maker.' },
  { id: 'decision_maker', label: 'Decision-maker conversation', desc: 'Earn 60 seconds with the owner or director who signs off.' },
  { id: 'busy_prospect', label: 'Busy prospect', desc: 'They are walking into a meeting and want you off the phone.' },
  { id: 'uninterested', label: 'Uninterested prospect', desc: 'Flat "we are all sorted, thanks" brush-off right away.' },
  { id: 'curious', label: 'Curious prospect', desc: 'Mildly intrigued but wants to hear why you called fast.' },
  { id: 'skeptical', label: 'Skeptical prospect', desc: 'Assumes you are another generic telemarketer.' },
  { id: 'immediate_hangup', label: 'Immediate hang-up risk', desc: 'Very short patience — earn permission in the first 10 seconds or lose them.' },
  { id: 'voicemail', label: 'Voicemail scenario', desc: 'Leave a crisp, natural 20-second callback message with zero hype.' },
  { id: 'follow_up_call', label: 'Follow-up cold call', desc: 'Second attempt referencing an earlier email or brief touchpoint.' },
];

export const TONALITY_EXERCISES = [
  {
    id: 'confident',
    title: 'Sound confident',
    goal: 'Speak clearly at a steady pace with firm downward inflection at the end of statements.',
    prompt: 'Deliver a calm 20-second explanation of how your programme helps busy professionals fix their biggest bottleneck without sounding pushy.',
    targetWpm: [125, 160] as [number, number],
  },
  {
    id: 'natural',
    title: 'Speak naturally',
    goal: 'Sound like a relaxed human talking over coffee — zero stiff sales phrasing.',
    prompt: 'Greet a prospect who just joined a Zoom call, ask how their week has been, and smoothly transition into why they booked today.',
    targetWpm: [120, 155] as [number, number],
  },
  {
    id: 'anti_robotic',
    title: 'Avoid robotic delivery',
    goal: 'Vary pitch and pacing naturally so sentences do not flatten into a monotone script.',
    prompt: 'Explain a past client lesson in your own words, highlighting what surprised them most before they took action.',
    targetWpm: [120, 160] as [number, number],
  },
  {
    id: 'curious_questions',
    title: 'Ask questions with curiosity',
    goal: 'Use gentle upward curiosity and leave a clean pause right after asking.',
    prompt: 'Ask three short discovery questions about why a prospect decided to look for help now instead of six months ago.',
    targetWpm: [110, 145] as [number, number],
  },
  {
    id: 'calm_objections',
    title: 'Speak calmly during objections',
    goal: 'Slow down by 10–15% when facing price or doubt instead of rushing to defend.',
    prompt: 'Respond aloud to: "Honestly, £3,000 feels way too expensive right now and I need to think about it."',
    targetWpm: [105, 140] as [number, number],
  },
  {
    id: 'slow_down',
    title: 'Avoid speaking too quickly',
    goal: 'Keep your pace below 155 words per minute so every word lands cleanly.',
    prompt: 'Walk a prospect through what the first 30 days inside your programme look like in simple, calm steps.',
    targetWpm: [110, 150] as [number, number],
  },
  {
    id: 'improve_pauses',
    title: 'Improve pauses',
    goal: 'Use intentional 1–2 second pauses instead of filler words ("um", "uh", "like").',
    prompt: 'State your offer investment clearly, pause cleanly for two seconds, and ask "How does that sit with you?"',
    targetWpm: [105, 145] as [number, number],
  },
  {
    id: 'closing_statement',
    title: 'Deliver professional closing statements',
    goal: 'Stay grounded, warm, and decisive without fake urgency or nervous rambling.',
    prompt: 'Deliver a calm closing summary recommending the next step and asking clearly if they are ready to get started.',
    targetWpm: [115, 150] as [number, number],
  },
];

export const AUDITION_SCENARIOS = [
  { id: 'uk_coaching', label: 'UK coaching company owner', company: 'Northgate Business Coaching (Practice)', market: 'UK' as MarketCountry, currency: 'GBP' as CurrencyCode, offerPrice: 3000, industry: 'Business Coaching', accent: 'british' as AccentCode },
  { id: 'us_agency', label: 'US agency owner', company: 'Ridgeway Growth Partners (Practice)', market: 'US' as MarketCountry, currency: 'USD' as CurrencyCode, offerPrice: 5000, industry: 'Marketing Agency', accent: 'american' as AccentCode },
  { id: 'fitness_coach', label: 'Fitness coach', company: 'PeakForm Online Coaching (Practice)', market: 'UK' as MarketCountry, currency: 'GBP' as CurrencyCode, offerPrice: 2000, industry: 'Fitness Coaching', accent: 'british' as AccentCode },
  { id: 'business_coach', label: 'Business coach', company: 'Founders Clarity Lab (Practice)', market: 'Canada' as MarketCountry, currency: 'CAD' as CurrencyCode, offerPrice: 4000, industry: 'Business Coaching', accent: 'canadian' as AccentCode },
  { id: 'sales_manager', label: 'Sales manager', company: 'Strata SaaS Solutions (Practice)', market: 'US' as MarketCountry, currency: 'USD' as CurrencyCode, offerPrice: 6000, industry: 'SaaS Software', accent: 'american' as AccentCode },
  { id: 'recruitment_manager', label: 'Recruitment manager', company: 'TalentBridge Hiring (Practice)', market: 'Australia' as MarketCountry, currency: 'AUD' as CurrencyCode, offerPrice: 3500, industry: 'Recruitment Consulting', accent: 'australian' as AccentCode },
];

export const AUDITION_STAGES = [
  { num: 1, title: 'Introduction & communication' },
  { num: 2, title: 'Prospect conversation' },
  { num: 3, title: 'Qualification' },
  { num: 4, title: 'Objection handling' },
  { num: 5, title: 'Appointment booking' },
  { num: 6, title: 'Hiring manager interview' },
  { num: 7, title: 'Feedback & final evaluation' },
];

export const FOLLOW_UP_SCENARIOS = [
  'Prospect has not replied',
  'Prospect opened the message but did not respond',
  'Prospect showed interest and disappeared',
  'Prospect attended a call but did not buy',
  'Prospect asked for more time',
  'Prospect said they need to speak with their partner',
  'Prospect said the price was too high',
  'Prospect postponed the decision',
  'Prospect missed the appointment',
  'Prospect cancelled the appointment',
];

export const FOLLOW_UP_TYPES = [
  'First follow-up',
  'Second follow-up',
  'Final follow-up',
  'Post-call follow-up',
  'Appointment reminder',
  'Re-engagement message',
];

export const NEGOTIATION_SCENARIOS = [
  'Prospect requests a discount',
  'Prospect compares competitors',
  'Prospect wants instalments',
  'Prospect says the price is too high',
  'Prospect asks for a guarantee',
  'Prospect wants additional bonuses',
  'Prospect is interested but financially cautious',
];

export const ENGLISH_PRACTICE_AREAS = [
  { id: 'daily', label: 'Daily conversation', prompt: 'Talk casually about your day, work schedule, and a recent goal.' },
  { id: 'vocab', label: 'Sales vocabulary', prompt: 'Explain ROI, discovery, qualification, and commitment in plain English.' },
  { id: 'discovery', label: 'Discovery questions', prompt: 'Practice asking open, natural questions to uncover a buyer’s real bottleneck.' },
  { id: 'objections', label: 'Objection responses', prompt: 'Respond politely and clearly when someone says "it is too expensive".' },
  { id: 'booking', label: 'Appointment booking', prompt: 'Invite an interested prospect to pick a time without sounding pushy.' },
  { id: 'intros', label: 'Sales call introductions', prompt: 'Open a Zoom consultation warmly and set a simple 30-minute agenda.' },
  { id: 'professional', label: 'Professional communication', prompt: 'Write or speak a calm follow-up after a busy buyer misses a call.' },
  { id: 'pronunciation', label: 'Pronunciation', prompt: 'Say clear multi-syllable sales phrases like "accountability", "investment", and "particularly".' },
  { id: 'sentences', label: 'Sentence formation', prompt: 'Turn short choppy notes into smooth, polite natural sentences.' },
  { id: 'listening', label: 'Listening comprehension', prompt: 'Listen to the AI speaker, paraphrase what you heard, and respond naturally.' },
];

export const COMPETITOR_SCENARIOS = [
  'Another company offers a cheaper price',
  'Another coach has more testimonials',
  'A competitor offers additional services',
  'I already spoke with another agency',
  'Why should I choose your company?',
  'What makes your offer different?',
  'I want to compare before deciding',
];

export const FICTIONAL_COMPETITORS = [
  { name: 'ApexScale Coaching (Fictional Practice)', claim: 'Advertises a lower entry price with large group calls only.' },
  { name: 'Momentum Growth Collective (Fictional Practice)', claim: 'Highlights a high volume of short testimonial clips.' },
  { name: 'BridgePoint Advisory (Fictional Practice)', claim: 'Bundles extra templates and automated weekly checklists.' },
  { name: 'ClearPath Mentoring (Fictional Practice)', claim: 'Promises quick-start modules and self-paced recorded videos.' },
];

