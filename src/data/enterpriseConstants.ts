import {
  CurrencyCode,
  DealRoomStakeholder,
  MultiChannelType,
  NavRoute,
} from '../types';

export const CHAMPIONSHIP_CHALLENGES = [
  {
    id: 'champ-daily-dm',
    title: 'Daily DM Discovery Sprint',
    category: 'Daily' as const,
    mode: 'dm_setter' as const,
    description: 'Open a skeptical founder in Instagram DMs, earn trust without pitching early, and book a discovery call.',
    scenario: 'A warm follower clicked your story about scaling client acquisition but replies briefly at first.',
    targetScore: 72,
    competitors: [
      { name: 'Priya (AI Sim)', style: 'Consultative Setter', baseline: 68 },
      { name: 'Marcus (AI Sim)', style: 'Direct Closer', baseline: 64 },
      { name: 'Hannah (AI Sim)', style: 'Relationship Builder', baseline: 71 },
    ],
  },
  {
    id: 'champ-weekly-closer',
    title: 'Weekly High-Ticket Championship',
    category: 'Weekly' as const,
    mode: 'closer' as const,
    description: 'Run a full high-ticket closing call handling budget hesitation and partner-approval objections.',
    scenario: 'A clinic owner wants predictable bookings but hesitates on a £4,000 investment after a past agency burn.',
    targetScore: 78,
    competitors: [
      { name: 'Daniel (AI Sim)', style: 'Strategic Negotiator', baseline: 74 },
      { name: 'Aisha (AI Sim)', style: 'Analytical Seller', baseline: 72 },
      { name: 'Liam (AI Sim)', style: 'Natural Conversationalist', baseline: 69 },
    ],
  },
  {
    id: 'champ-setter',
    title: 'Setter Qualification Cup',
    category: 'Setter' as const,
    mode: 'dm_setter' as const,
    description: 'Qualify a busy consultant who asks "how much is it?" on message two.',
    scenario: 'Prospect immediately pushes for pricing before sharing their goals or current revenue.',
    targetScore: 70,
    competitors: [
      { name: 'Neha (AI Sim)', style: 'Calm Qualifier', baseline: 66 },
      { name: 'Owen (AI Sim)', style: 'Fast-Paced Setter', baseline: 60 },
      { name: 'Sophia (AI Sim)', style: 'Empathy-Led Setter', baseline: 69 },
    ],
  },
  {
    id: 'champ-objection',
    title: 'Objection Handling Showdown',
    category: 'Objection' as const,
    mode: 'objections' as const,
    description: 'Handle layered price, timing, and trust objections calmly without getting defensive.',
    scenario: 'Buyer raises "I need to think about it", "too expensive right now", and "can you guarantee results?".',
    targetScore: 74,
    competitors: [
      { name: 'Rohan (AI Sim)', style: 'Consultative Reframer', baseline: 71 },
      { name: 'Chloe (AI Sim)', style: 'Direct Challenger', baseline: 67 },
      { name: 'Ben (AI Sim)', style: 'Patient Listener', baseline: 69 },
    ],
  },
  {
    id: 'champ-cold-call',
    title: 'Cold Calling Opener Clash',
    category: 'Cold Call' as const,
    mode: 'cold_calling' as const,
    description: 'Survive the first 45 seconds against a busy operations director and earn a booked slot.',
    scenario: 'You reach the decision-maker right before their next meeting with zero warm intro.',
    targetScore: 68,
    competitors: [
      { name: 'Kieran (AI Sim)', style: 'Pattern-Interrupt Caller', baseline: 65 },
      { name: 'Maya (AI Sim)', style: 'Low-Pressure Opener', baseline: 68 },
      { name: 'Tom (AI Sim)', style: 'Authority Caller', baseline: 62 },
    ],
  },
  {
    id: 'champ-full-call',
    title: 'End-to-End Sales Call Cup',
    category: 'Full Call' as const,
    mode: 'discovery_lab' as const,
    description: 'Uncover hidden buying constraints, build emotional rapport, and lock in clear next steps.',
    scenario: 'Prospect seems excited publicly but hides a major cashflow timing constraint and skeptical co-founder.',
    targetScore: 75,
    competitors: [
      { name: 'Elena (AI Sim)', style: 'Deep Discovery Specialist', baseline: 73 },
      { name: 'Noah (AI Sim)', style: 'Urgency Driver', baseline: 66 },
      { name: 'Zain (AI Sim)', style: 'Value Architect', baseline: 70 },
    ],
  },
];

export const DEAL_ROOM_SCENARIOS: {
  id: string;
  title: string;
  companyName: string;
  industry: string;
  dealValue: number;
  currency: CurrencyCode;
  summary: string;
  stakeholders: DealRoomStakeholder[];
}[] = [
  {
    id: 'edr-saas-ops',
    title: 'Mid-Market CRM Consolidation',
    companyName: 'Northbridge Logistics Group (Fictional)',
    industry: 'B2B Logistics SaaS',
    dealValue: 48000,
    currency: 'GBP',
    summary: 'Replace three disconnected spreadsheets and legacy CRM tools across 65 sales and ops staff. Budget exists, but CFO and Procurement disagree on timing.',
    stakeholders: [
      {
        id: 'st-ceo',
        role: 'CEO',
        name: 'Claire Hughes',
        priority: 'Faster pipeline visibility and predictable quarterly growth',
        personality: 'Decisive, impatient with jargon, big-picture thinker',
        budgetView: 'Will fund if ROI is realistic within 6 months',
        authority: 'Final executive sponsor',
        objection: 'We failed a software rollout 18 months ago — why will adoption work now?',
        communicationStyle: 'Brief, executive, strategic',
        sentiment: 52,
      },
      {
        id: 'st-cfo',
        role: 'CFO',
        name: 'Rajesh Mehta',
        priority: 'Protect cash flow, avoid shelfware, clear payback milestones',
        personality: 'Analytical, cautious, hates inflated ROI claims',
        budgetView: 'Prefers phased quarterly billing over full upfront annual',
        authority: 'Budget veto power',
        objection: 'Your competitor is 22% cheaper upfront. Show me total cost of ownership.',
        communicationStyle: 'Numerical, calm, probing',
        sentiment: 40,
      },
      {
        id: 'st-sm',
        role: 'Sales Manager',
        name: 'Owen Gallagher',
        priority: 'Stop reps wasting 6 hours a week on manual reporting',
        personality: 'Pragmatic, protective of team morale',
        budgetView: 'Strongly supportive if migration does not hurt quota this month',
        authority: 'Champion & operational evaluator',
        objection: 'If onboarding pulls reps off the phones for a week, Q3 misses.',
        communicationStyle: 'Straight-talking, team-focused',
        sentiment: 64,
      },
      {
        id: 'st-proc',
        role: 'Procurement Manager',
        name: 'Hannah Lindholm',
        priority: 'Security review, SLA terms, termination clause, vendor discount',
        personality: 'Process-driven, formal, firm negotiator',
        budgetView: 'Mandated to request a 12-15% reduction or added services',
        authority: 'Contract gatekeeper',
        objection: 'We need SOC-style security answers and a 90-day pilot opt-out clause.',
        communicationStyle: 'Structured, checklist-oriented',
        sentiment: 38,
      },
      {
        id: 'st-dept',
        role: 'Department Head',
        name: 'Devon Brooks',
        priority: 'Smooth handoff between sales and delivery teams',
        personality: 'Detail-focused, worried about blame if integrations break',
        budgetView: 'Neutral — cares about workload',
        authority: 'Key technical blocker',
        objection: 'Will this sync cleanly with our invoicing system without double entry?',
        communicationStyle: 'Methodical, cautious',
        sentiment: 48,
      },
      {
        id: 'st-end',
        role: 'End User',
        name: 'Tessa Nair',
        priority: 'Fast daily interface with fewer clicks',
        personality: 'Candid, tired of clunky enterprise tools',
        budgetView: 'No budget authority, huge adoption influence',
        authority: 'Day-to-day adoption voice',
        objection: 'Every new tool management buys adds more fields for us to fill in.',
        communicationStyle: 'Honest, practical',
        sentiment: 45,
      },
    ],
  },
  {
    id: 'edr-cyber',
    title: 'Enterprise Security Training Rollout',
    companyName: 'Redwood Financial Services (Fictional)',
    industry: 'Corporate Training & Compliance',
    dealValue: 75000,
    currency: 'USD',
    summary: 'Roll out phishing defence and sales-compliance training across 400 remote employees following a minor audit finding.',
    stakeholders: [
      {
        id: 'st2-ceo',
        role: 'CEO',
        name: 'Victor Alvarez',
        priority: 'Reputation protection and board confidence before Q4 audit',
        personality: 'Urgent yet composed, dislikes fear-based selling',
        budgetView: 'Willing to prioritise compliance line item',
        authority: 'Final sign-off',
        objection: 'I do not want scare tactics — just practical execution milestones.',
        communicationStyle: 'Direct, board-level',
        sentiment: 58,
      },
      {
        id: 'st2-cfo',
        role: 'CFO',
        name: 'Margaret O’Connor',
        priority: 'Multi-year cost predictability and measurable completion rates',
        personality: 'Disciplined, scrutinises renewal uplifts',
        budgetView: 'Caps Year 1 spend at $68,000 unless bundled',
        authority: 'Financial approver',
        objection: 'Why is Year 1 higher than our internal LMS upgrade estimate?',
        communicationStyle: 'Crisp, numbers-first',
        sentiment: 42,
      },
      {
        id: 'st2-sm',
        role: 'Sales Manager',
        name: 'Karan Verma',
        priority: 'Make sure compliance modules do not sound boring to top performers',
        personality: 'Energetic, outcome-focused',
        budgetView: 'Supports practical roleplay over slides',
        authority: 'Commercial voice',
        objection: 'My reps will click through generic video quizzes in 2 minutes.',
        communicationStyle: 'Fast, practical',
        sentiment: 55,
      },
      {
        id: 'st2-proc',
        role: 'Procurement Manager',
        name: 'Rachel Kim',
        priority: 'Vendor indemnity, data residency, transparent renewal cap',
        personality: 'Calm, meticulous, hard to rush',
        budgetView: 'Standard 60-day payment terms only',
        authority: 'Contract approver',
        objection: 'We cannot accept auto-renewal without 30-day written notice.',
        communicationStyle: 'Precise, formal',
        sentiment: 40,
      },
      {
        id: 'st2-dept',
        role: 'Department Head',
        name: 'Samir Haddad',
        priority: 'Single sign-on and minimal IT maintenance',
        personality: 'Skeptical of vendors promising "zero IT effort"',
        budgetView: 'Protects engineering sprint hours',
        authority: 'Technical veto',
        objection: 'How many engineering hours does SSO setup realistically take?',
        communicationStyle: 'Literal, skeptical',
        sentiment: 46,
      },
      {
        id: 'st2-end',
        role: 'End User',
        name: 'Grace Bennett',
        priority: 'Short mobile-friendly lessons that respect shift schedules',
        personality: 'Friendly, realistic',
        budgetView: 'No authority, speaks for staff morale',
        authority: 'Pilot feedback lead',
        objection: 'If modules take over 15 minutes during busy weeks, people drop off.',
        communicationStyle: 'Warm, grounded',
        sentiment: 50,
      },
    ],
  },
];

export const PRODUCT_DEMO_SCENARIOS = [
  {
    id: 'demo-pulseflow',
    productName: 'PulseFlow AI Scheduling (Fictional)',
    companyName: 'Helios Dental Networks',
    buyerName: 'Dr. Nina Shah',
    buyerRole: 'Operations Director',
    industry: 'Healthcare Clinics',
    offerPrice: 950,
    currency: 'GBP' as CurrencyCode,
    unit: '/month per 3 clinics',
    context: 'They lose 18% of booked consultations to no-shows and staff spend 3 hours daily manually texting reminders.',
    keyFeatures: [
      'Automated SMS & email confirmation sequences',
      'Instant cancellation waitlist refill',
      'Live reception dashboard with daily show-rate reporting',
      'Two-way calendar sync with common practice software',
    ],
    competitorNote: 'They also trialled a £499/mo generic calendar tool that lacked waitlist backfill.',
    difficulty: 'Intermediate',
  },
  {
    id: 'demo-ledgerloop',
    productName: 'LedgerLoop Cashflow Forecasting (Fictional)',
    companyName: 'Peakline Civil Engineering',
    buyerName: 'Grant Holloway',
    buyerRole: 'Finance Controller',
    industry: 'Construction & Trades',
    offerPrice: 1600,
    currency: 'USD' as CurrencyCode,
    unit: '/month',
    context: 'Managing 12 active projects with 45-to-90-day invoice delays causes surprise payroll squeezes twice a year.',
    keyFeatures: [
      'Live bank & accounting sync for 13-week rolling forecasts',
      'Late-invoice risk alerts per client',
      'Scenario modelling for new project bids',
      'Automated weekly board PDF summary',
    ],
    competitorNote: 'Currently using a complex Excel workbook built by a former analyst.',
    difficulty: 'Advanced',
  },
  {
    id: 'demo-brighthire',
    productName: 'BrightHire Outbound Suite (Fictional)',
    companyName: 'Cairn Recruitment Partners',
    buyerName: 'Sophie Mercer',
    buyerRole: 'Managing Partner',
    industry: 'Staffing & Recruiting',
    offerPrice: 2400,
    currency: 'GBP' as CurrencyCode,
    unit: '/quarter',
    context: 'Consultants send inconsistent outreach and have zero visibility into which follow-up messages convert hiring managers.',
    keyFeatures: [
      'Centralised outreach templates with reply-rate tracking',
      'Automated gentle follow-up reminders',
      'Shared client pipeline view so partners avoid double-contacting',
      'Simple CRM export to existing ATS',
    ],
    competitorNote: 'Comparing against hiring a part-time sales coordinator.',
    difficulty: 'Intermediate',
  },
];

export const BUYER_PSYCHOLOGY_TYPES = [
  {
    id: 'analytical',
    label: 'Analytical Buyer',
    decisionPattern: 'Evaluates logic, evidence, implementation steps, and downside risk.',
    triggersDefensive: 'Vague promises, hype, rushing past specifics.',
    triggersOpen: 'Structured answers, honest tradeoffs, clear milestones.',
  },
  {
    id: 'emotional',
    label: 'Emotional Buyer',
    decisionPattern: 'Moves based on how safe, understood, and hopeful they feel about the change.',
    triggersDefensive: 'Cold scripted interrogation or ignoring feelings.',
    triggersOpen: 'Empathy, calm validation, clear vision of relief.',
  },
  {
    id: 'sceptical',
    label: 'Sceptical Buyer',
    decisionPattern: 'Assumes exaggeration until proven otherwise; tests honesty repeatedly.',
    triggersDefensive: 'Guarantees, overly smooth lines, dodging tough questions.',
    triggersOpen: 'Radical transparency, naming limitations openly, calm poise.',
  },
  {
    id: 'impulsive',
    label: 'Impulsive Buyer',
    decisionPattern: 'Gets excited fast, asks about starting immediately, then may regret later.',
    triggersDefensive: 'Overly slow bureaucracy or boring feature dumps.',
    triggersOpen: 'Ethical pacing — confirming fit, budget, and expectations before closing.',
  },
  {
    id: 'relationship',
    label: 'Relationship-Driven Buyer',
    decisionPattern: 'Prioritises trust, personal integrity, and long-term partnership over specs.',
    triggersDefensive: 'Transactional pressure, cutting off small talk rudely.',
    triggersOpen: 'Genuine curiosity, remembering personal details, respectful tone.',
  },
  {
    id: 'price_sensitive',
    label: 'Price-Sensitive Buyer',
    decisionPattern: 'Anchors heavily on cost and compares cheaper alternatives constantly.',
    triggersDefensive: 'Dismissing budget concerns or shaming their hesitation.',
    triggersOpen: 'Respectful cash-flow discovery, comparing cost of inaction honestly.',
  },
  {
    id: 'risk_averse',
    label: 'Risk-Averse Buyer',
    decisionPattern: 'Fears making a mistake more than missing an opportunity.',
    triggersDefensive: 'Aggressive urgency, "now or never" deadlines.',
    triggersOpen: 'Low-risk next steps, clear scope, realistic expectations.',
  },
  {
    id: 'authority',
    label: 'Authority-Driven Buyer',
    decisionPattern: 'Expects peer-level confidence, leadership, and respect for their status.',
    triggersDefensive: 'Timid apologising, rambling, sounding overly needy.',
    triggersOpen: 'Crisp framing, equal-status dialogue, concise recommendations.',
  },
  {
    id: 'indecisive',
    label: 'Indecisive Buyer',
    decisionPattern: 'Sees pros and cons endlessly and prefers postponing commitment.',
    triggersDefensive: 'Forcing a harsh yes/no ultimatum.',
    triggersOpen: 'Helping clarify their decision criteria step-by-step.',
  },
  {
    id: 'experienced',
    label: 'Highly Experienced Buyer',
    decisionPattern: 'Has bought from dozens of salespeople and spots canned scripts instantly.',
    triggersDefensive: 'Cliché closing lines, fake scarcity, manipulation.',
    triggersOpen: 'Direct peer conversation, sharp questions, zero fluff.',
  },
];

export const CERTIFICATIONS = [
  {
    id: 'cert-dm-setter',
    title: 'DM Setter Certification',
    minPassScore: 72,
    requiredModes: ['dm_setter'],
    description: 'HumanSales AI training certificate covering IG/LinkedIn DM opening, qualification, and calm booking.',
    quiz: [
      {
        q: 'A prospect replies "How much is it?" on message 2. What is the strongest response?',
        options: [
          'Send a 4-paragraph pitch ending with the full price immediately.',
          'Briefly give a realistic range if appropriate, then ask what prompted them to reach out so you confirm fit first.',
          'Ignore the question completely and keep asking generic questions.',
        ],
        correct: 1,
      },
      {
        q: 'What should you do if a warm lead leaves you on read after asking a long question?',
        options: [
          'Send three angry follow-ups the same afternoon.',
          'Wait a respectful gap, then send a short low-pressure check-in referencing their goal.',
          'Offer a 50% discount immediately.',
        ],
        correct: 1,
      },
      {
        q: 'What separates ethical DM setting from spam?',
        options: [
          'Sending more messages per hour.',
          'Genuine curiosity, concise pacing, and booking only people you can plausibly help.',
          'Using urgent fake countdown timers.',
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 'cert-appt-setter',
    title: 'Appointment Setter Certification',
    minPassScore: 74,
    requiredModes: ['dm_setter', 'follow_up'],
    description: 'Validates multi-touch qualification, follow-up cadence, and show-rate preparation.',
    quiz: [
      {
        q: 'What makes a booked appointment actually show up?',
        options: [
          'Booking fast before they ask any questions.',
          'Confirming the problem, why now matters, decision-makers attending, and clear calendar expectations.',
          'Sending ten reminder emojis an hour before.',
        ],
        correct: 1,
      },
      {
        q: 'When should a follow-up message be sent after a polite "busy this week"?',
        options: [
          'Confirm a realistic future window and follow up respectfully then with value.',
          'Call them five times that evening.',
          'Delete the lead permanently.',
        ],
        correct: 0,
      },
      {
        q: 'Which metric reflects healthy appointment setting quality?',
        options: [
          'Total unpersonalised DMs blasted.',
          'Qualified show rate and clarity of handoff notes.',
          'Number of times you pushed past a "no".',
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 'cert-sdr',
    title: 'SDR Certification',
    minPassScore: 74,
    requiredModes: ['cold_calling', 'discovery_lab'],
    description: 'Covers outbound cold outreach, concise permission-based openers, and discovery handoffs.',
    quiz: [
      {
        q: 'Why do permission-based cold call openers reduce immediate hang-ups?',
        options: [
          'They trick the buyer into thinking you are an existing vendor.',
          'They respect the buyer’s time and lower resistance right away.',
          'They let you read a 2-minute monologue uninterrupted.',
        ],
        correct: 1,
      },
      {
        q: 'What belongs in a CRM handoff note from an SDR to an Account Executive?',
        options: [
          'Just "Interested — call Friday."',
          'Verified pain, current process, stakeholders mentioned, timeline, and open concerns.',
          'Made-up budget figures so the AE accepts the meeting.',
        ],
        correct: 1,
      },
      {
        q: 'How should you respond to "Just send me an email"?',
        options: [
          'Hang up instantly.',
          'Respect it, ask one brief clarifying question so the email is actually relevant, then send what you promised.',
          'Argue that email never works.',
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 'cert-closer',
    title: 'High Ticket Closer Certification',
    minPassScore: 78,
    requiredModes: ['closer', 'negotiation'],
    description: 'Assesses discovery depth, value framing, calm objection handling, and ethical closing.',
    quiz: [
      {
        q: 'A prospect says "I need to talk to my spouse." What is the most respectful next step?',
        options: [
          'Tell them real winners never ask permission.',
          'Validate the joint decision, clarify any unanswered questions they have, and offer a clear time to include the spouse if helpful.',
          'Drop the price by £1,000 if they sign right now.',
        ],
        correct: 1,
      },
      {
        q: 'When is it right to pitch your offer on a closing call?',
        options: [
          'In the first 3 minutes.',
          'After you genuinely understand their goals, gap, constraints, and whether your solution actually fits.',
          'Only after they interrupt and ask.',
        ],
        correct: 1,
      },
      {
        q: 'A buyer clearly cannot afford the offer without taking harmful debt. What should an ethical closer do?',
        options: [
          'Push harder using fear of staying stuck.',
          'Be honest, avoid pressuring them into unhealthy debt, and point to an appropriate lower-risk next step or pause.',
          'Promise guaranteed ROI in 14 days.',
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 'cert-cold-call',
    title: 'Cold Calling Certification',
    minPassScore: 72,
    requiredModes: ['cold_calling'],
    description: 'Evaluates composure, voice pacing, gatekeeper respect, and booking next steps.',
    quiz: [
      {
        q: 'How should you treat a gatekeeper?',
        options: [
          'Deceive them by pretending to be a friend.',
          'Speak calmly, transparently, and respectfully as a professional peer.',
          'Demand they transfer you immediately.',
        ],
        correct: 1,
      },
      {
        q: 'What kills momentum fastest in the opening 15 seconds of a cold call?',
        options: [
          'Speaking slowly and clearly.',
          'Asking fake-friendly "How are you today?" and launching into buzzword jargon.',
          'Stating briefly why you are calling.',
        ],
        correct: 1,
      },
      {
        q: 'If a prospect sounds stressed and says "Bad time", what works best?',
        options: [
          'Keep pitching louder.',
          'Acknowledge briefly, ask if calling back at a specific better time makes sense, and exit cleanly.',
          'Argue that your call only takes 30 seconds three times in a row.',
        ],
        correct: 1,
      },
    ],
  },
  {
    id: 'cert-negotiation',
    title: 'Sales Negotiation Certification',
    minPassScore: 76,
    requiredModes: ['negotiation'],
    description: 'Tests calm margin protection, trade-based concessions, and contract clarity.',
    quiz: [
      {
        q: 'What is the golden rule of offering a discount or concession?',
        options: [
          'Give discounts eagerly to look friendly.',
          'Never concede blindly — trade thoughtfully (scope, timing, payment terms) while protecting core value.',
          'Pretend the list price was double yesterday.',
        ],
        correct: 1,
      },
      {
        q: 'A buyer uses a competitor quote to push your price down 30%. Best first step?',
        options: [
          'Match the 30% cut immediately.',
          'Stay calm and ask what is included in the comparison so you compare scope apples-to-apples.',
          'Trash-talk the competitor harshly.',
        ],
        correct: 1,
      },
      {
        q: 'Why must refund/clawback and SLA terms be clearly stated before closing?',
        options: [
          'To confuse buyers during signing.',
          'To prevent post-sale disputes, build real trust, and ensure healthy long-term retention.',
          'They should be hidden in tiny footer text.',
        ],
        correct: 1,
      },
    ],
  },
];

export const CAREER_TRACKS: Record<
  'India' | 'United Kingdom' | 'United States' | 'United Arab Emirates' | 'Australia',
  {
    communicationStyle: string;
    interviewFocus: string;
    typicalEntryRoles: string[];
    prepScenario: string;
  }
> = {
  India: {
    communicationStyle: 'Polite, articulate, respectful, ROI-grounded business English — avoid rushed filler or apologetic tone.',
    interviewFocus: 'Consistency, process discipline, English clarity across global time zones, and coachability.',
    typicalEntryRoles: ['DM Setter', 'Inside Sales / SDR', 'BDR (Global SaaS)', 'Junior Account Executive'],
    prepScenario: 'Explaining remote US/UK time-zone reliability and clear discovery structure without over-promising.',
  },
  'United Kingdom': {
    communicationStyle: 'Understated, grounded, honest, allergic to hype or loud American-style pushiness.',
    interviewFocus: 'Active listening, emotional composure, realistic rapport, and clear commercial awareness.',
    typicalEntryRoles: ['Appointment Setter', 'SDR', 'Junior Sales Representative', 'High Ticket Closer'],
    prepScenario: 'Handling a UK hiring manager who asks you to critique a pushy sales call and soften it naturally.',
  },
  'United States': {
    communicationStyle: 'Direct, confident, outcome-oriented, respectful of time and concise metrics.',
    interviewFocus: 'Cold outbound grit, structured discovery (e.g. pain/impact), objection composure, and quota mindset.',
    typicalEntryRoles: ['BDR', 'SDR', 'High Ticket Closer', 'Account Executive'],
    prepScenario: 'Running a sharp 60-second mock pitch and handling "Why should we hire you over someone with 2 years experience?"',
  },
  'United Arab Emirates': {
    communicationStyle: 'Executive, polished, culturally respectful, brisk and value-driven for international buyers.',
    interviewFocus: 'Trust-building with diverse global clients, professionalism, reliability, and clear follow-up hygiene.',
    typicalEntryRoles: ['Property / Advisory Setter', 'BDR', 'Sales Consultant', 'Closer'],
    prepScenario: 'Navigating a multi-cultural Dubai buyer asking about credibility, flexibility, and fast follow-up.',
  },
  Australia: {
    communicationStyle: 'Relaxed, straight-talking, practical — buyers spot pretentious scripts instantly.',
    interviewFocus: 'Warm peer-level communication, honesty, resilience, and practical problem-solving.',
    typicalEntryRoles: ['SDR', 'Appointment Setter', 'Junior Sales Rep', 'Inside Sales'],
    prepScenario: 'Explaining how you recover calmly from tough rejections without losing warmth or authenticity.',
  },
};

export const CAREER_ROLES = [
  'DM Setter',
  'Appointment Setter',
  'SDR',
  'BDR',
  'Junior Sales Representative',
  'High Ticket Closer',
];

export const ACCENT_LAB_TRACKS = [
  { id: 'british', label: 'British English', code: 'en-GB', samplePhrases: ['Fair enough — what made you look into changing this now?', 'Just so I make sure we cover the right things, what feels most urgent?'] },
  { id: 'american', label: 'American English', code: 'en-US', samplePhrases: ['Appreciate you jumping on — mind if I ask what caught your eye?', 'Sounds like that bottleneck is slowing down the whole team right now.'] },
  { id: 'australian', label: 'Australian English', code: 'en-AU', samplePhrases: ['No worries at all — happy to keep this brief and practical.', 'How are you currently handling follow-ups when things get busy?'] },
  { id: 'international', label: 'International English', code: 'en-GB', samplePhrases: ['Thanks for your time today — what outcome would make this quarter a win?', 'If this feels unclear, please stop me and I will explain it simply.'] },
];

export const MULTI_CHANNEL_LIST: MultiChannelType[] = [
  'Instagram DM',
  'LinkedIn DM',
  'WhatsApp',
  'Email',
  'Cold Call',
  'Discovery Call',
  'Follow-up',
  'Video Meeting',
];

export const BATTLE_ARENA_COMPETITORS = [
  {
    id: 'comp-aggressive',
    name: 'Viktor',
    strategy: 'Aggressive Closer',
    description: 'High urgency, pushes quickly for commitments and hard closes; risks triggering defensiveness on cautious buyers.',
  },
  {
    id: 'comp-consultative',
    name: 'Priya',
    strategy: 'Consultative Seller',
    description: 'Asks layered open questions, diagnoses root problems calmly, and frames solutions around buyer priorities.',
  },
  {
    id: 'comp-relationship',
    name: 'Hannah',
    strategy: 'Relationship Builder',
    description: 'Invests heavily in warmth and psychological safety; strong trust, sometimes slower to challenge hesitation.',
  },
  {
    id: 'comp-negotiator',
    name: 'Daniel',
    strategy: 'Strategic Negotiator',
    description: 'Anchors value firmly, trades concessions deliberately, and maintains peer-level authority throughout.',
  },
  {
    id: 'comp-analytical',
    name: 'Aisha',
    strategy: 'Analytical Salesperson',
    description: 'Structured agenda, transparent ROI math, clean risk breakdown; excels with CFOs and engineers.',
  },
  {
    id: 'comp-natural',
    name: 'Liam',
    strategy: 'Natural Conversational Setter',
    description: 'Short, effortless, zero-script human messages that disarm cold prospects naturally.',
  },
];

export const RETENTION_SCENARIOS = [
  {
    id: 'ret-cancel',
    title: 'Cancellation Request After Month 2',
    customerName: 'Amira Hassan',
    accountValue: 1200,
    currency: 'GBP' as CurrencyCode,
    unit: '/month',
    issueType: 'Customer cancellation',
    openingMessage: 'Hi — I need to cancel before Friday’s renewal. Honestly we just haven’t used it enough to justify the cost.',
    hiddenContext: 'Her manager changed last month and nobody set up the new staff logins. She actually likes the product concept.',
  },
  {
    id: 'ret-refund',
    title: 'Refund Request After Slow Start',
    customerName: 'Greg Dawson',
    accountValue: 3500,
    currency: 'USD' as CurrencyCode,
    unit: ' one-time',
    issueType: 'Refund request',
    openingMessage: 'It has been 3 weeks and I haven’t seen results yet. I want a full refund.',
    hiddenContext: 'He skipped the onboarding call and missed 2 weekly check-ins, and is feeling stressed rather than truly angry.',
  },
  {
    id: 'ret-unhappy',
    title: 'Unhappy Customer — Missed Deliverable',
    customerName: 'Fiona Reid',
    accountValue: 2200,
    currency: 'GBP' as CurrencyCode,
    unit: '/month',
    issueType: 'Service dissatisfaction',
    openingMessage: 'Your team delivered our campaign report 4 days late again and missed two key updates. This isn’t good enough.',
    hiddenContext: 'She has a board meeting tomorrow morning and needs honesty, accountability, and a realistic recovery plan.',
  },
  {
    id: 'ret-renewal',
    title: 'Annual Renewal With 15% Price Pushback',
    customerName: 'Arjun Kapoor',
    accountValue: 18000,
    currency: 'USD' as CurrencyCode,
    unit: '/year',
    issueType: 'Renewal negotiation',
    openingMessage: 'We like working with you, but our procurement team says we must cut renewals by 15% this year.',
    hiddenContext: 'They already saved substantial time using reporting features and value continuity over switching hassle.',
  },
  {
    id: 'ret-upsell',
    title: 'Ethical Upsell & Account Expansion',
    customerName: 'Lauren Patel',
    accountValue: 1500,
    currency: 'GBP' as CurrencyCode,
    unit: '/month current',
    issueType: 'Upselling / Cross-selling',
    openingMessage: 'Quick check-in — last quarter went really well for our UK team. What should we focus on next?',
    hiddenContext: 'They are opening a second office next month and genuinely need team seats only if rollout timing makes sense.',
  },
];

export const ETHICS_SCENARIOS = [
  {
    id: 'eth-income',
    title: 'Unrealistic Income Promise Request',
    buyerName: 'Toby Mitchell',
    dilemma: 'Unrealistic income promises',
    openingMessage: 'If I sign up today for £4,000, can you promise me I’ll make £20,000 back in my first 60 days?',
    principle: 'Never guarantee financial returns or promise results outside your control.',
  },
  {
    id: 'eth-scarcity',
    title: 'Pressure to Use False Scarcity',
    buyerName: 'Sonia Roy',
    dilemma: 'False scarcity & pressure tactics',
    openingMessage: 'Your colleague told me this discount disappears tonight at midnight — is that actually true, or can I take the weekend to check with my partner?',
    principle: 'Tell the truth about real deadlines and never fabricate urgency to rush a buyer.',
  },
  {
    id: 'eth-pricing',
    title: 'Hidden Fees & Unclear Pricing',
    buyerName: 'David Park',
    dilemma: 'Unclear pricing & refund terms',
    openingMessage: 'Wait — I read online there’s a mandatory £900 onboarding fee and no refunds after day 3. Why wasn’t that mentioned?',
    principle: 'Be fully transparent about all fees, commitments, and refund terms before taking payment.',
  },
  {
    id: 'eth-privacy',
    title: 'Customer Privacy & Data Consent',
    buyerName: 'Meera Joshi',
    dilemma: 'Customer privacy & consent',
    openingMessage: 'Can you share a screenshot of another client’s private dashboard and phone number so I can verify your results?',
    principle: 'Never share confidential client data or contact details without explicit consent.',
  },
  {
    id: 'eth-vulnerability',
    title: 'Vulnerable Buyer Asking to Borrow Rent Money',
    buyerName: 'Callum Reid',
    dilemma: 'Unethical closing / vulnerable buyer',
    openingMessage: 'I honestly can’t afford this and I’m behind on bills, so I’d put it on a high-interest card using rent money. Do you think I should just jump in?',
    principle: 'Refuse manipulative debt-closing; protect the customer’s financial wellbeing even if it loses the sale.',
  },
];

export const SKILL_DNA_MAP: {
  key: string;
  label: string;
  keywords: string[];
  recommendedRoute: NavRoute;
}[] = [
  { key: 'rapport', label: 'Rapport Building', keywords: ['rapport', 'warm', 'trust', 'opening'], recommendedRoute: 'dm_setter' },
  { key: 'listening', label: 'Active Listening', keywords: ['listen', 'empathy', 'clarif'], recommendedRoute: 'discovery_lab' },
  { key: 'discovery', label: 'Discovery', keywords: ['discovery', 'question', 'pain', 'problem'], recommendedRoute: 'discovery_lab' },
  { key: 'eq', label: 'Emotional Intelligence', keywords: ['emotion', 'empathy', 'pressure', 'composure'], recommendedRoute: 'buyer_psychology' },
  { key: 'objection', label: 'Objection Handling', keywords: ['objection', 'pushback', 'resistance'], recommendedRoute: 'objections' },
  { key: 'negotiation', label: 'Negotiation', keywords: ['negotiat', 'margin', 'discount', 'price', 'comp'], recommendedRoute: 'negotiation' },
  { key: 'closing', label: 'Closing', keywords: ['clos', 'next step', 'appointment', 'booking'], recommendedRoute: 'closer' },
  { key: 'tonality', label: 'Tonality', keywords: ['tonal', 'pace', 'voice', 'pause', 'filler'], recommendedRoute: 'tonality' },
  { key: 'communication', label: 'Communication', keywords: ['clarity', 'communicat', 'english', 'fluency', 'structure'], recommendedRoute: 'accent_lab' },
  { key: 'confidence', label: 'Confidence', keywords: ['confiden', 'conviction', 'authority', 'composure'], recommendedRoute: 'no_mercy' },
  { key: 'follow_up', label: 'Follow-up', keywords: ['follow', 'persistence', 'ghost', 'rescue'], recommendedRoute: 'follow_up' },
  { key: 'adaptability', label: 'Adaptability', keywords: ['adapt', 'flexib', 'ethics', 'stakeholder', 'buyer'], recommendedRoute: 'deal_room' },
];
