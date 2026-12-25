import {
  ActivityRecord,
  BootcampDayProgress,
  CommissionScenario,
  CompanyRank,
  CrmDealStage,
  CrmLead,
  CurrencyCode,
  MarketCountry,
  ResumeDocument,
  ResumeRolePreset,
  SalesCompanyState,
} from '../types';

export const CRM_PIPELINE_STAGES: CrmDealStage[] = [
  'New Lead',
  'Contacted',
  'Responded',
  'Qualified',
  'Appointment Booked',
  'Call Completed',
  'Proposal Presented',
  'Negotiation',
  'Won',
  'Lost',
  'Follow-up Required',
];

export const LEAD_SOURCES: string[] = [
  'Instagram DM',
  'LinkedIn Outreach',
  'Cold Call',
  'Webinar Lead',
  'Inbound Form',
  'Referral (Simulated)',
  'YouTube Funnel',
  'Paid Ad Inquiry',
];

export const DEMO_CRM_LEADS: CrmLead[] = [
  {
    id: 'demo-lead-1',
    name: 'Oliver Grant',
    company: 'Grant Fitness Studio',
    role: 'Founder',
    source: 'Instagram DM',
    industry: 'Fitness Coaching',
    country: 'UK',
    currency: 'GBP',
    email: 'oliver.grant@example.test',
    phone: '+44 20 7946 0101',
    status: 'Warm',
    stage: 'Responded',
    priority: 'High',
    estimatedValue: 3500,
    nextFollowUpDate: new Date(Date.now() + 86400_000).toISOString().slice(0, 10),
    appointmentStatus: 'Pending',
    dealOutcome: 'Open',
    personality: 'Skeptical prospect',
    objectionHistory: ['Tried a marketing agency last year without clear ROI'],
    notes: [
      { id: 'n1', text: 'Fictional demo lead: asked how fast new client results usually appear.', createdAt: new Date(Date.now() - 86400_000).toISOString() },
    ],
    sessionIds: [],
    lastInteractionSummary: 'Replied to Instagram story poll about lead consistency.',
    lastInteractionAt: new Date(Date.now() - 43200_000).toISOString(),
    assignedCompanyId: 'apex_growth',
    isDemoSample: true,
    createdAt: new Date(Date.now() - 3 * 86400_000).toISOString(),
    updatedAt: new Date(Date.now() - 43200_000).toISOString(),
  },
  {
    id: 'demo-lead-2',
    name: 'Neha Kulkarni',
    company: 'Elevate Ops Advisory',
    role: 'Managing Director',
    source: 'LinkedIn Outreach',
    industry: 'Business Coaching',
    country: 'India',
    currency: 'INR',
    email: 'neha.kulkarni@example.test',
    phone: '+91 80 4000 0192',
    status: 'Warm',
    stage: 'Qualified',
    priority: 'Urgent',
    estimatedValue: 180000,
    nextFollowUpDate: new Date().toISOString().slice(0, 10),
    appointmentStatus: 'Booked',
    dealOutcome: 'Open',
    personality: 'Analytical entrepreneur',
    objectionHistory: ['Wants transparent case benchmarks before paying full fee'],
    notes: [
      { id: 'n2', text: 'Fictional demo lead: booking requested for Tuesday afternoon IST.', createdAt: new Date(Date.now() - 72000_000).toISOString() },
    ],
    sessionIds: [],
    lastInteractionSummary: 'Confirmed need for repeatable enterprise outbound system.',
    lastInteractionAt: new Date(Date.now() - 28800_000).toISOString(),
    assignedCompanyId: 'apex_growth',
    isDemoSample: true,
    createdAt: new Date(Date.now() - 5 * 86400_000).toISOString(),
    updatedAt: new Date(Date.now() - 28800_000).toISOString(),
  },
  {
    id: 'demo-lead-3',
    name: 'Derek Morales',
    company: 'Morales Roofing & Homes',
    role: 'Owner',
    source: 'Cold Call',
    industry: 'Real Estate Investing',
    country: 'US',
    currency: 'USD',
    email: 'derek.morales@example.test',
    phone: '+1 512 555 0148',
    status: 'Active',
    stage: 'Follow-up Required',
    priority: 'Medium',
    estimatedValue: 5000,
    nextFollowUpDate: new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10),
    appointmentStatus: 'None',
    dealOutcome: 'Open',
    personality: 'Busy CEO',
    objectionHistory: ['Said he only had 2 minutes during the first call'],
    notes: [
      { id: 'n3', text: 'Fictional demo lead: asked for a brief written summary before committing to a slot.', createdAt: new Date(Date.now() - 129600_000).toISOString() },
    ],
    sessionIds: [],
    lastInteractionSummary: 'Short cold call — agreed to follow up mid-week.',
    lastInteractionAt: new Date(Date.now() - 129600_000).toISOString(),
    assignedCompanyId: 'northbridge_realty',
    isDemoSample: true,
    createdAt: new Date(Date.now() - 6 * 86400_000).toISOString(),
    updatedAt: new Date(Date.now() - 129600_000).toISOString(),
  },
  {
    id: 'demo-lead-4',
    name: 'Tariq Al-Mansoor',
    company: 'Horizon Cloud Labs',
    role: 'VP Growth',
    source: 'Webinar Lead',
    industry: 'AI Automation',
    country: 'UAE',
    currency: 'AED',
    email: 'tariq.mansoor@example.test',
    phone: '+971 4 555 0183',
    status: 'Warm',
    stage: 'Proposal Presented',
    priority: 'High',
    estimatedValue: 18500,
    nextFollowUpDate: new Date().toISOString().slice(0, 10),
    appointmentStatus: 'Completed',
    dealOutcome: 'Open',
    personality: 'Difficult negotiator',
    objectionHistory: ['Comparing two competing vendors on support turnaround'],
    notes: [
      { id: 'n4', text: 'Fictional demo lead: wants payment split option reviewed by finance director.', createdAt: new Date(Date.now() - 50000_000).toISOString() },
    ],
    sessionIds: [],
    lastInteractionSummary: 'Discovery call complete; negotiating SLA terms.',
    lastInteractionAt: new Date(Date.now() - 50000_000).toISOString(),
    assignedCompanyId: 'novapulse_ai',
    isDemoSample: true,
    createdAt: new Date(Date.now() - 7 * 86400_000).toISOString(),
    updatedAt: new Date(Date.now() - 50000_000).toISOString(),
  },
  {
    id: 'demo-lead-5',
    name: 'Claire Bennett',
    company: 'BrightPath Tutoring',
    role: 'Co-Founder',
    source: 'Inbound Form',
    industry: 'Online Education',
    country: 'Australia',
    currency: 'AUD',
    email: 'claire.bennett@example.test',
    phone: '+61 2 5550 0199',
    status: 'Active',
    stage: 'New Lead',
    priority: 'Medium',
    estimatedValue: 4200,
    nextFollowUpDate: new Date().toISOString().slice(0, 10),
    appointmentStatus: 'None',
    dealOutcome: 'Open',
    personality: 'Needs partner approval',
    objectionHistory: [],
    notes: [
      { id: 'n5', text: 'Fictional demo lead: downloaded programme brochure yesterday.', createdAt: new Date(Date.now() - 20000_000).toISOString() },
    ],
    sessionIds: [],
    lastInteractionSummary: 'Submitted inbound form — awaiting first outreach.',
    lastInteractionAt: new Date(Date.now() - 20000_000).toISOString(),
    assignedCompanyId: 'apex_growth',
    isDemoSample: true,
    createdAt: new Date(Date.now() - 86400_000).toISOString(),
    updatedAt: new Date(Date.now() - 20000_000).toISOString(),
  },
];

// ---------- SIMULATED SALES COMPANIES ----------

export interface SimulatedCompanyProfile {
  id: string;
  name: string;
  type: string;
  industry: string;
  market: MarketCountry;
  currency: CurrencyCode;
  offerName: string;
  offerPrice: number;
  icp: string;
  salesProcess: string[];
  policies: string[];
  teamStructure: { role: string; name: string; focus: string }[];
  dailyKpis: string[];
  commissionStructure: string;
  managerInstructions: string;
}

export const SIMULATED_COMPANIES: SimulatedCompanyProfile[] = [
  {
    id: 'apex_growth',
    name: 'Apex Growth Academy (Simulated)',
    type: 'Business Coaching Company',
    industry: 'Business Coaching',
    market: 'UK',
    currency: 'GBP',
    offerName: '12-Week Client Acquisition Accelerator',
    offerPrice: 4000,
    icp: 'B2B consultants and solo agency founders doing £5k–£20k/mo seeking consistent inbound bookings.',
    salesProcess: ['Review incoming lead profile', 'Open DM or call with curiosity', 'Qualify need, urgency & budget', 'Handle objections calmly', 'Book 45-min strategy call', 'Log notes & stage in CRM'],
    policies: ['Never guarantee specific revenue numbers', 'No fake scarcity or countdown pressure', 'Log every follow-up date in CRM before ending shift'],
    teamStructure: [
      { role: 'VP of Sales (AI)', name: 'Rachel Hughes', focus: 'Pipeline strategy & weekly reviews' },
      { role: 'Sales Team Leader (AI)', name: 'David Mercer', focus: 'Daily coaching & call QA' },
      { role: 'Senior Closer (AI)', name: 'Liam Patel', focus: 'Runs strategy calls from booked setters' },
      { role: 'Appointment Setter (You)', name: 'Trainee Seat', focus: 'Outbound/inbound qualification & booking' },
    ],
    dailyKpis: ['10 practice conversations', '3 qualified leads', '3 timely follow-ups', '2 booked appointments', 'CRM notes updated'],
    commissionStructure: '10% setter commission on collected closed deals (simulated training model) or £100 per qualified held appointment.',
    managerInstructions: 'Start by checking urgent follow-ups in the CRM, then run two discovery-first conversations before asking for calendar slots.',
  },
  {
    id: 'ironpeak_fitness',
    name: 'IronPeak Executive Coaching (Simulated)',
    type: 'Fitness Coaching Company',
    industry: 'Fitness Coaching',
    market: 'US',
    currency: 'USD',
    offerName: '16-Week Executive Health Transformation',
    offerPrice: 3200,
    icp: 'Busy professionals aged 30–50 struggling with energy, weight, and inconsistent gym habits.',
    salesProcess: ['Warm story reply / DM opener', 'Uncover daily routine bottlenecks', 'Explore impact on work & confidence', 'Present strategy call clearly', 'Update CRM follow-up'],
    policies: ['Never give medical diagnoses', 'Empathy before pitching', 'Respect budget reality without guilt'],
    teamStructure: [
      { role: 'Head Coach & Owner (AI)', name: 'Jordan Brooks', focus: 'Programme delivery' },
      { role: 'Sales Manager (AI)', name: 'Megan Diaz', focus: 'DM QA & daily targets' },
      { role: 'Senior Closer (AI)', name: 'Chris Dawson', focus: 'Consultation calls' },
    ],
    dailyKpis: ['12 DM openers', '4 engaged conversations', '2 booked consultations', '3 warm follow-ups'],
    commissionStructure: '10% commission on closed coaching packages (simulated model).',
    managerInstructions: 'Focus on emotional clarity — busy professionals rarely buy workout lists; they buy sustainable energy and accountability.',
  },
  {
    id: 'northbridge_realty',
    name: 'Northbridge Property Advisory (Simulated)',
    type: 'Real Estate Company',
    industry: 'Real Estate Investing',
    market: 'US',
    currency: 'USD',
    offerName: 'Buy-to-Let Portfolio Mentorship',
    offerPrice: 6500,
    icp: 'Salaried earners and small business owners exploring first or second rental properties.',
    salesProcess: ['Qualify timeline & cash readiness', 'Educate on risk awareness', 'Book advisor call', 'Track objections in CRM'],
    policies: ['Never promise guaranteed investment returns', 'Clarify you are booking an educational strategy call, not giving licensed financial advice'],
    teamStructure: [
      { role: 'Managing Director (AI)', name: 'Robert Chen', focus: 'Market research & partnerships' },
      { role: 'Sales Lead (AI)', name: 'Alicia Gomez', focus: 'Compliance & objection coaching' },
    ],
    dailyKpis: ['8 cold/warm calls', '3 qualified investors', '1 booked advisor review', 'Update CRM objections'],
    commissionStructure: '$300 per completed qualified sale (simulated training figure).',
    managerInstructions: 'Stay calm with skeptical prospects and respect anyone who needs to consult a spouse before proceeding.',
  },
  {
    id: 'signal_agency',
    name: 'SignalForge Marketing (Simulated)',
    type: 'Marketing Agency',
    industry: 'Marketing Agency',
    market: 'Australia',
    currency: 'AUD',
    offerName: 'Paid Acquisition & Funnel Retainer',
    offerPrice: 4800,
    icp: 'Local clinics, home service firms, and online coaches tired of inconsistent referrals.',
    salesProcess: ['Audit prospect marketing pain', 'Uncover past agency burns', 'Qualify monthly ad budget', 'Book audit call'],
    policies: ['Never trash competing agencies', 'Always ask about previous ad spend before pitching'],
    teamStructure: [
      { role: 'Agency Founder (AI)', name: 'Sam Taylor', focus: 'Client results & strategy' },
      { role: 'Outbound Manager (AI)', name: 'Hannah Reid', focus: 'Cold call script reviews' },
    ],
    dailyKpis: ['10 cold/DM touches', '3 past-experience discoveries', '2 follow-up messages', '1 audit booked'],
    commissionStructure: '12% of Month 1 retainer fee (simulated model).',
    managerInstructions: 'Most leads here were burned by agencies before. Acknowledge that honestly before mentioning how we work.',
  },
  {
    id: 'cloudledger_saas',
    name: 'CloudLedger SaaS (Simulated)',
    type: 'SaaS Company',
    industry: 'SaaS Software',
    market: 'Canada',
    currency: 'CAD',
    offerName: 'Annual Team Operations Suite',
    offerPrice: 7200,
    icp: 'Operations managers at 15–80 person service businesses drowning in spreadsheets.',
    salesProcess: ['Cold outbound discovery', 'Quantify manual hours wasted', 'Identify economic buyer', 'Schedule live demo'],
    policies: ['Confirm decision-making authority early', 'Follow up with specific pain summary, never "just checking in"'],
    teamStructure: [
      { role: 'VP Revenue (AI)', name: 'Daniel Roy', focus: 'Enterprise deals' },
      { role: 'SDR Manager (AI)', name: 'Maya Singh', focus: 'Cold calling & demo quality' },
    ],
    dailyKpis: ['10 outbound conversations', '4 qualified demos', '100% CRM stage hygiene'],
    commissionStructure: 'CA$350 per qualified SQL demo held + 5% closed ACV (simulated).',
    managerInstructions: 'Tighten your discovery — never book a demo without knowing what happens if they keep using spreadsheets.',
  },
  {
    id: 'novapulse_ai',
    name: 'NovaPulse AI Automation (Simulated)',
    type: 'AI Automation Company',
    industry: 'AI Automation',
    market: 'UAE',
    currency: 'AED',
    offerName: 'Custom Lead & Ops Automation Build',
    offerPrice: 18000,
    icp: 'SME directors across Dubai, UK, and India automating repetitive sales follow-up and reporting.',
    salesProcess: ['Map current workflow friction', 'Estimate weekly team hours lost', 'Handle vendor comparison objections', 'Negotiate scope cleanly'],
    policies: ['No exaggerated AI hype promises', 'Be transparent about setup timeline & human oversight'],
    teamStructure: [
      { role: 'Technical Director (AI)', name: 'Omar Farooq', focus: 'Solution scoping' },
      { role: 'Commercial Lead (AI)', name: 'Sofia Petrova', focus: 'Deal rescue & negotiation' },
    ],
    dailyKpis: ['6 discovery chats', '2 workflow audits', '3 follow-ups', 'Zero skipped CRM notes'],
    commissionStructure: '10% commission on signed implementation fee (simulated).',
    managerInstructions: 'Buyers compare us against cheaper freelancers. Focus on business reliability, clear handoff, and maintenance.',
  },
  {
    id: 'brightskills_edu',
    name: 'BrightSkills Career School (Simulated)',
    type: 'Education Company',
    industry: 'Online Education',
    market: 'India',
    currency: 'INR',
    offerName: 'Job-Ready Tech & Communication Cohort',
    offerPrice: 45000,
    icp: 'Early-career graduates and working professionals upgrading communication & remote career skills.',
    salesProcess: ['Understand career goals', 'Check time commitment', 'Address family/budget questions respectfully', 'Confirm clear enrolment decision'],
    policies: ['Never guarantee job placement or salaries', 'Support respectful family discussions'],
    teamStructure: [
      { role: 'Program Director (AI)', name: 'Arjun Nair', focus: 'Curriculum quality' },
      { role: 'Admissions Lead (AI)', name: 'Priya Menon', focus: 'Empathy & ethical closing' },
    ],
    dailyKpis: ['10 student consultations', '4 honest qualification logs', '3 follow-ups'],
    commissionStructure: '8% per confirmed ethical enrolment (simulated).',
    managerInstructions: 'Always verify whether the learner has the weekly study time before encouraging enrolment.',
  },
];

export const COMPANY_RANKS: { rank: CompanyRank; minSessions: number; minAvgScore: number; minAppointments: number; perk: string }[] = [
  { rank: 'Junior Setter', minSessions: 0, minAvgScore: 0, minAppointments: 0, perk: 'Starting trainee seat — build consistent discovery & CRM habits.' },
  { rank: 'Appointment Setter', minSessions: 3, minAvgScore: 55, minAppointments: 1, perk: 'Unlocks higher-value outbound leads in the Sales Floor.' },
  { rank: 'Senior Setter', minSessions: 8, minAvgScore: 68, minAppointments: 3, perk: 'Trusted with No Mercy objections & warm inbound priority queue.' },
  { rank: 'High Ticket Closer', minSessions: 14, minAvgScore: 74, minAppointments: 5, perk: 'Leads full discovery-to-close & deal rescue accounts.' },
  { rank: 'Sales Team Leader', minSessions: 22, minAvgScore: 80, minAppointments: 8, perk: 'Top simulated rank — ready for Setter/Closer career auditions.' },
];

export const SIMULATED_LEADERBOARD_PEERS = [
  { name: 'Priya N. (Fictional Benchmark)', role: 'Senior Setter', sessions: 16, avgScore: 77, booked: 6 },
  { name: 'Tom R. (Fictional Benchmark)', role: 'Appointment Setter', sessions: 11, avgScore: 69, booked: 4 },
  { name: 'Maya K. (Fictional Benchmark)', role: 'Junior Setter', sessions: 6, avgScore: 61, booked: 2 },
  { name: 'Lucas M. (Fictional Benchmark)', role: 'High Ticket Closer', sessions: 19, avgScore: 81, booked: 8 },
];

// ---------- 30-DAY SALES BOOTCAMP ----------

export interface BootcampDaySpec {
  day: number;
  week: number;
  weekTitle: string;
  title: string;
  objective: string;
  lesson: string;
  exercisePrompt: string;
  roleplayMode: 'dm_setter' | 'closer' | 'live_call' | 'cold_calling' | 'no_mercy' | 'audition' | 'negotiation' | 'follow_up' | 'discovery_lab';
  roleplayGoal: string;
}

export const BOOTCAMP_DAYS: BootcampDaySpec[] = [
  // WEEK 1 – FOUNDATION
  { day: 1, week: 1, weekTitle: 'Foundation', title: 'Understanding high-ticket sales', objective: 'Explain why high-ticket buying relies on trust and diagnosis rather than pushy pitching.', lesson: 'High-ticket offers (£2,000+ / ₹50,000+) carry real risk for buyers. People do not buy features on the first message — they buy clarity that you genuinely understand their problem and have an honest fit.', exercisePrompt: 'In 3–4 simple sentences, explain why sending a full price pitch in message #1 usually fails.', roleplayMode: 'dm_setter', roleplayGoal: 'Start a calm opening conversation with zero pitching.' },
  { day: 2, week: 1, weekTitle: 'Foundation', title: 'Sales psychology', objective: 'Identify fear of loss vs desire for gain in buyer hesitations.', lesson: 'Every buyer balances two forces: hope for a better outcome and fear of wasting money or looking foolish again. When you slow down and validate risk, defensiveness drops naturally.', exercisePrompt: 'Write one calm sentence acknowledging a buyer who got burned by a previous coach.', roleplayMode: 'dm_setter', roleplayGoal: 'Respond empathetically to a skeptical buyer.' },
  { day: 3, week: 1, weekTitle: 'Foundation', title: 'Rapport building', objective: 'Build genuine, low-pressure warmth without fake compliments.', lesson: 'Forced enthusiasm ("AMAZING post brother!!") triggers instant distrust. Real rapport comes from specific observation, matching tone, and giving the prospect space to answer honestly.', exercisePrompt: 'Draft a 2-sentence natural DM opener reacting to someone posting about slow client growth.', roleplayMode: 'dm_setter', roleplayGoal: 'Earn 2 natural replies before mentioning any offer.' },
  { day: 4, week: 1, weekTitle: 'Foundation', title: 'Communication skills', objective: 'Trim filler words and keep questions concise and human.', lesson: 'Beginners often stack 3 questions in one message or write huge paragraphs. Short, single-idea turns feel natural on chat and phone, and invite fuller responses.', exercisePrompt: 'Rewrite this rambling question into one clean sentence: "So basically I was wondering if you could tell me what your main struggles are and how long it has been happening and whether you want help?"', roleplayMode: 'live_call', roleplayGoal: 'Speak one clear question at a time on a voice call.' },
  { day: 5, week: 1, weekTitle: 'Foundation', title: 'Discovery questions', objective: 'Ask open "what" and "how" questions instead of yes/no interrogations.', lesson: 'Yes/no questions ("Are you struggling?") invite one-word answers. Open questions ("What has felt hardest about keeping leads steady?") reveal context and emotion.', exercisePrompt: 'Write 3 open discovery questions for a busy fitness coaching prospect.', roleplayMode: 'discovery_lab', roleplayGoal: 'Uncover at least 2 hidden needs before proposing next steps.' },
  { day: 6, week: 1, weekTitle: 'Foundation', title: 'Active listening', objective: 'Paraphrase the prospect’s words before asking the next question.', lesson: 'Listening shows up in your next reply. Summarize briefly ("Sounds like referrals dried up right after your move") and confirm before moving ahead.', exercisePrompt: 'A prospect says: "We spent £4k last quarter on ads and barely got calls." Write a listening reflection + 1 follow-up question.', roleplayMode: 'discovery_lab', roleplayGoal: 'Reflect accurately at least 3 times.' },
  { day: 7, week: 1, weekTitle: 'Foundation', title: 'Weekly assessment', objective: 'Combine rapport, open questions, and listening in one full foundation drill.', lesson: 'Review Week 1 habits: zero premature pitching, one question per turn, sincere reflection, and calm composure when guarded answers arrive.', exercisePrompt: 'List 2 strengths and 1 mistake you noticed in your practice conversations this week.', roleplayMode: 'dm_setter', roleplayGoal: 'Score 60+ on a Beginner/Intermediate DM Setter session.' },

  // WEEK 2 – APPOINTMENT SETTING
  { day: 8, week: 2, weekTitle: 'Appointment Setting', title: 'DM Setter fundamentals', objective: 'Know the 5-step DM path: Open → Connect → Qualify → Bridge → Book.', lesson: 'A setter’s job is NOT to close a £4,000 deal in Instagram DMs. Your goal is to earn a sincere, qualified conversation on the calendar.', exercisePrompt: 'Briefly describe what makes a lead "qualified" versus merely "curious".', roleplayMode: 'dm_setter', roleplayGoal: 'Stay inside the setter role without over-explaining the offer.' },
  { day: 9, week: 2, weekTitle: 'Appointment Setting', title: 'Opening conversations', objective: 'Start warm and cold DMs with relevance and zero salesy tone.', lesson: 'Anchor every opener to something real (a comment, poll, profile detail, or specific industry trigger). Keep message #1 under 20 words when possible.', exercisePrompt: 'Write 2 short openers: one for an inbound guide download, one for a story poll.', roleplayMode: 'dm_setter', roleplayGoal: 'Get past the first 2 replies smoothly.' },
  { day: 10, week: 2, weekTitle: 'Appointment Setting', title: 'Qualification', objective: 'Check fit, urgency, and seriousness politely without sounding like a survey.', lesson: 'Qualifying respects both sides’ time. Explore current situation, target goal, timeline, and openness to investing in help.', exercisePrompt: 'Write a natural, polite question to check timeline without sounding pushy.', roleplayMode: 'discovery_lab', roleplayGoal: 'Qualify goal, timeline, and constraints naturally.' },
  { day: 11, week: 2, weekTitle: 'Appointment Setting', title: 'Pain discovery', objective: 'Move gently from surface complaints to real business or personal cost.', lesson: 'Surface pain is "leads are slow." Deeper impact is "we might miss rent or cut staff hours next quarter." Never exaggerate — ask calmly.', exercisePrompt: 'Turn "I want more clients" into 2 gentle impact discovery questions.', roleplayMode: 'discovery_lab', roleplayGoal: 'Uncover the hidden reason behind their stated goal.' },
  { day: 12, week: 2, weekTitle: 'Appointment Setting', title: 'Handling objections', objective: 'Respond to "Just send the link" and "How much?" calmly in DMs.', lesson: 'Defensiveness kills momentum. Agree first ("Happy to share"), give honest context, then check fit so you share the right details.', exercisePrompt: 'Draft a calm reply when a DM lead says: "Before we chat, just tell me the price."', roleplayMode: 'dm_setter', roleplayGoal: 'Handle 1 price or info objection without collapsing.' },
  { day: 13, week: 2, weekTitle: 'Appointment Setting', title: 'Booking appointments', objective: 'Bridge naturally to a call using low-pressure two-option scheduling.', lesson: 'Only invite to a call after the prospect acknowledges a real problem and wants clarity. Offer two concrete times and confirm timezone + email clearly.', exercisePrompt: 'Write a natural call-invitation message using the prospect’s own stated goal.', roleplayMode: 'dm_setter', roleplayGoal: 'Earn a realistic call booking or clear follow-up.' },
  { day: 14, week: 2, weekTitle: 'Appointment Setting', title: 'Weekly assessment', objective: 'Run an end-to-end DM setting conversation at Intermediate difficulty.', lesson: 'Assess whether you stayed patient, qualified genuinely, avoided copy-paste scripts, and handled hesitation respectfully.', exercisePrompt: 'Write a 3-point personal checklist for every DM conversation moving forward.', roleplayMode: 'dm_setter', roleplayGoal: 'Complete an Intermediate DM Setter session.' },

  // WEEK 3 – CLOSING
  { day: 15, week: 3, weekTitle: 'Closing', title: 'Sales call structure', objective: 'Follow a relaxed 5-part closing call map from intro to decision.', lesson: 'Opening → Deep Discovery → Tailored Offer → Calm Q&A/Objections → Clear Decision. Structure keeps calls relaxed instead of chaotic.', exercisePrompt: 'Write a 2-sentence relaxed agenda opener for the start of a discovery call.', roleplayMode: 'closer', roleplayGoal: 'Set a clear agenda in your first turn.' },
  { day: 16, week: 3, weekTitle: 'Closing', title: 'Deep discovery', objective: 'Connect past attempts, root problem, emotional impact, and future target.', lesson: 'Before pitching, confirm you have the full picture: "Did I capture that right — anything else holding this back?"', exercisePrompt: 'Write one gap-summary sentence connecting a prospect’s current state to their goal.', roleplayMode: 'discovery_lab', roleplayGoal: 'Complete an Advanced Discovery Lab exercise.' },
  { day: 17, week: 3, weekTitle: 'Closing', title: 'Offer presentation', objective: 'Present only the parts of the offer relevant to their exact problem.', lesson: 'Never dump a 12-module brochure. Share 3 clear pillars mapped to their goals, then pause and ask how it lands.', exercisePrompt: 'Write a concise 4-sentence offer summary for a coaching programme focused on accountability.', roleplayMode: 'closer', roleplayGoal: 'Keep offer presentation crisp and tailored.' },
  { day: 18, week: 3, weekTitle: 'Closing', title: 'Value communication', objective: 'Translate features into realistic outcomes and honest effort expectations.', lesson: 'Real value builds credibility when you state both what the client gains AND what effort is required from them.', exercisePrompt: 'Explain "weekly 1-on-1 review calls" in terms of practical buyer value.', roleplayMode: 'closer', roleplayGoal: 'Communicate value without hype or guaranteed-income claims.' },
  { day: 19, week: 3, weekTitle: 'Closing', title: 'Price objections', objective: 'Separate genuine budget limits from hidden trust doubts.', lesson: 'When someone says "It’s too expensive," pause calmly. Ask whether it is cash-flow timing or uncertainty about whether it will actually work for them.', exercisePrompt: 'Write two calm follow-up questions after hearing "I need to think about the price."', roleplayMode: 'live_call', roleplayGoal: 'Handle a price objection over live voice.' },
  { day: 20, week: 3, weekTitle: 'Closing', title: 'Negotiation', objective: 'Protect offer margin while exploring respectful payment options.', lesson: 'Instant discounting signals fake pricing. Hold value first; only discuss approved payment terms if genuine cash flow is the barrier.', exercisePrompt: 'Draft a respectful response when a prospect asks for 30% off right away.', roleplayMode: 'negotiation', roleplayGoal: 'Complete a Negotiation Lab session without breaching max discount.' },
  { day: 21, week: 3, weekTitle: 'Closing', title: 'Weekly assessment', objective: 'Complete a full closing simulation with honest evaluation.', lesson: 'Look at call control, listening balance, tailored offer framing, and whether your close respected the prospect’s autonomy.', exercisePrompt: 'Identify your weakest closing stage from Week 3 and why it happens.', roleplayMode: 'closer', roleplayGoal: 'Score 65+ on an Intermediate/Advanced Closer session.' },

  // WEEK 4 – PROFESSIONAL MASTERY
  { day: 22, week: 4, weekTitle: 'Professional Mastery', title: 'Difficult prospects', objective: 'Keep voice calm and posture grounded with blunt or skeptical buyers.', lesson: 'Matching anger or rushing under pressure loses respect immediately. Slow down, validate their concern plainly, and ask direct clarifying questions.', exercisePrompt: 'Write a calm reply to: "Look, you sound just like every other salesperson who calls me."', roleplayMode: 'no_mercy', roleplayGoal: 'Hold composure through a Difficult No Mercy call.' },
  { day: 23, week: 4, weekTitle: 'Professional Mastery', title: 'Cold calling', objective: 'Earn the first 30 seconds cleanly with respectful pattern interrupts.', lesson: 'Honesty beats fake familiarity ("How are you today?" sounds telemarketer-like). State who you are, why you called, and ask permission briefly.', exercisePrompt: 'Write a 20-second honest cold call opener for a SaaS tool.', roleplayMode: 'cold_calling', roleplayGoal: 'Complete a Cold Calling simulation without rambling.' },
  { day: 24, week: 4, weekTitle: 'Professional Mastery', title: 'Follow-up mastery', objective: 'Re-engage quiet leads naturally without guilt trips or spam.', lesson: 'Every follow-up should add context, respect their schedule, or offer a clean yes/no exit ("Still on your radar or better to revisit next quarter?").', exercisePrompt: 'Write a polite 1-sentence follow-up after someone went silent for 7 days.', roleplayMode: 'follow_up', roleplayGoal: 'Score 70+ on a Follow-up Mastery message.' },
  { day: 25, week: 4, weekTitle: 'Professional Mastery', title: 'Full closing simulation', objective: 'Run an end-to-end live voice closing call.', lesson: 'Combine opening, multi-layer discovery, concise offer presentation, objection investigation, and calm next-step confirmation.', exercisePrompt: 'Note the top 3 discovery questions you will make sure to ask on your call today.', roleplayMode: 'live_call', roleplayGoal: 'Complete a full Advanced Live Voice Call.' },
  { day: 26, week: 4, weekTitle: 'Professional Mastery', title: 'No Mercy challenge', objective: 'Survive an unforgiving buyer with zero hints.', lesson: 'No Mercy strips away hints and tests real resilience. Accept a lost deal honestly if trust wasn’t earned — analyse what broke it.', exercisePrompt: 'After your call, write the exact turning point where trust rose or dropped.', roleplayMode: 'no_mercy', roleplayGoal: 'Complete an Expert or Elite No Mercy session.' },
  { day: 27, week: 4, weekTitle: 'Professional Mastery', title: 'Setter audition', objective: 'Pass or diagnose gaps in a realistic 7-stage hiring audition.', lesson: 'Hiring managers grade written clarity, coachability, qualification discipline, and professionalism — not smooth hype.', exercisePrompt: 'Draft your 2-sentence answer to "Why should we hire you as a junior DM setter?"', roleplayMode: 'audition', roleplayGoal: 'Complete all 7 stages of Setter Audition Mode.' },
  { day: 28, week: 4, weekTitle: 'Professional Mastery', title: 'Closing audition', objective: 'Handle a high-stakes mock closing call like an employer evaluation.', lesson: 'Demonstrate ethical closing, composure under price pushback, and clean call summaries.', exercisePrompt: 'List 2 ethical lines you will never cross to force a close.', roleplayMode: 'closer', roleplayGoal: 'Complete an Expert Closer simulation.' },
  { day: 29, week: 4, weekTitle: 'Professional Mastery', title: 'Complete sales assessment', objective: 'Review your full Call Breakdown across stages.', lesson: 'Use the Full Call Breakdown tool on your latest call transcript to diagnose missed signals, weak transitions, and unresolved objections.', exercisePrompt: 'Paste or summarize 3 improvements spotted from your Call Breakdown report.', roleplayMode: 'discovery_lab', roleplayGoal: 'Complete an Expert Discovery Lab exercise.' },
  { day: 30, week: 4, weekTitle: 'Professional Mastery', title: 'Final evaluation & career readiness', objective: 'Synthesize your portfolio, resume, and interview readiness.', lesson: 'Finishing the 30-day bootcamp means you have documented practice discipline. Be transparent in real interviews about what is simulated training vs real work.', exercisePrompt: 'Write your honest 4-sentence career pitch highlighting your verified training skills.', roleplayMode: 'audition', roleplayGoal: 'Complete a final interview or audition check.' },
];

// ---------- DISCOVERY MASTERY LAB + HIDDEN AGENDA SCENARIOS ----------

export interface DiscoveryScenarioSpec {
  id: string;
  label: string;
  industry: string;
  market: MarketCountry;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | 'Elite';
  focusArea: string;
  publicGoal: string;
  underlyingMotivation: string;
  hiddenConcern: string;
  constraint: string;
  contradiction: string;
  openingLine: string;
}

export const DISCOVERY_SCENARIOS: DiscoveryScenarioSpec[] = [
  {
    id: 'disc-agency-burn',
    label: 'Wants growth, secretly afraid of losing money again',
    industry: 'Marketing Agency',
    market: 'UK',
    difficulty: 'Intermediate',
    focusArea: 'Problem & Impact discovery',
    publicGoal: 'Scale monthly leads by 40% this quarter.',
    underlyingMotivation: 'Feels embarrassed about wasting £6k on a previous agency in front of co-founder.',
    hiddenConcern: 'Cannot afford another failed experiment without risking trust with business partner.',
    constraint: 'Business partner must approve any spend above £2,500.',
    contradiction: 'Says "price is no issue if it works", yet reacts defensively when asked about past spend.',
    openingLine: 'We really just want to bring in more consistent enquiries this quarter — pretty straightforward.',
  },
  {
    id: 'disc-no-time',
    label: 'Claims no time, keeps asking detailed questions',
    industry: 'Business Coaching',
    market: 'US',
    difficulty: 'Advanced',
    focusArea: 'Motivation & Timeline qualification',
    publicGoal: 'Wants to systematise hiring later this year.',
    underlyingMotivation: 'Burnt out working 65-hour weeks and worried about missing family commitments.',
    hiddenConcern: 'Scared a coaching programme will add MORE work rather than relieve it.',
    constraint: 'Only has 2 hours per week free until next month.',
    contradiction: 'Repeatedly says "I barely have time to talk", yet keeps asking follow-up questions about support.',
    openingLine: 'Honestly I am slammed this week — just give me the quick headline on how this usually works.',
  },
  {
    id: 'disc-price-shield',
    label: 'Says price is the barrier, actually lacks trust',
    industry: 'Fitness Coaching',
    market: 'Australia',
    difficulty: 'Advanced',
    focusArea: 'Decision-making & Trust discovery',
    publicGoal: 'Drop 10kg before a family wedding.',
    underlyingMotivation: 'Frustrated after quitting 3 generic gym apps in the past 2 years.',
    hiddenConcern: 'Secretly doubts THEY can stick with it, not just the coach.',
    constraint: 'Comfortably able to afford the fee if convinced accountability actually works.',
    contradiction: 'Keeps asking for cheaper plans despite mentioning frequent travel and personal trainer past spend.',
    openingLine: 'I saw your post about 1-on-1 coaching, just wondering how much it runs before I get my hopes up.',
  },
  {
    id: 'disc-ready-no-authority',
    label: 'Sounds ready to buy, lacks decision authority',
    industry: 'SaaS Software',
    market: 'India',
    difficulty: 'Expert',
    focusArea: 'Budget & Authority qualification',
    publicGoal: 'Automate sales team reporting immediately.',
    underlyingMotivation: 'Wants to impress leadership ahead of annual performance review.',
    hiddenConcern: 'Needs CFO sign-off for anything above ₹1,00,000 and hasn’t raised it yet.',
    constraint: 'Cannot sign solo; CFO is skeptical of new SaaS tools.',
    contradiction: 'Says "I’m ready to move fast", yet avoids confirming who signs the invoice.',
    openingLine: 'The dashboard problem is urgent for us — walk me through what onboarding looks like.',
  },
  {
    id: 'disc-elite-multi',
    label: 'Guarded executive with layered hidden concerns',
    industry: 'AI Automation',
    market: 'UAE',
    difficulty: 'Elite',
    focusArea: 'All 8 discovery dimensions',
    publicGoal: 'Modernise customer follow-up speed across two branches.',
    underlyingMotivation: 'Quietly losing renewals to a faster regional rival.',
    hiddenConcern: 'Worried staff will resist automation and leak sensitive customer data.',
    constraint: 'Tight rollout window before peak seasonal quarter.',
    contradiction: 'Acts dismissive about competitors while repeatedly asking how quickly rivals adapt.',
    openingLine: 'We already have internal staff handling enquiries, so I’m just exploring what else exists.',
  },
];

export const DISCOVERY_FOCUS_AREAS = [
  'Situation questions',
  'Problem questions',
  'Impact questions',
  'Goal questions',
  'Decision-making questions',
  'Budget qualification',
  'Timeline qualification',
  'Motivation discovery',
];

// ---------- DEAL RESCUE SIMULATOR ----------

export interface DealRescueScenario {
  id: string;
  label: string;
  surfaceSituation: string;
  hiddenTrueReason: string;
  industry: string;
  market: MarketCountry;
  offerPrice: number;
  openingLine: string;
}

export const DEAL_RESCUE_SCENARIOS: DealRescueScenario[] = [
  { id: 'dr-cancel', label: 'Prospect wants to cancel before onboarding', surfaceSituation: 'Client emailed asking to cancel their deposit 48 hours after signing.', hiddenTrueReason: 'Spouse panicked about the credit card charge; client still wants results but felt guilty.', industry: 'Business Coaching', market: 'UK', offerPrice: 4000, openingLine: 'Hi — sorry for the short notice, I think I jumped in too quickly and need to cancel.' },
  { id: 'dr-silent', label: 'Prospect went silent after verbal yes', surfaceSituation: 'Qualified buyer agreed on Tuesday, then ignored 2 check-ins.', hiddenTrueReason: 'Caught an unexpected tax bill and felt embarrassed to bring up cash flow.', industry: 'Marketing Agency', market: 'US', offerPrice: 5500, openingLine: 'Hey, sorry been crazy busy — just saw your messages now.' },
  { id: 'dr-price', label: 'Last-minute price concern', surfaceSituation: 'Ready to sign, then suddenly emailed asking if it is really worth the price.', hiddenTrueReason: 'Read a negative comment online about online coaching generally and lost confidence.', industry: 'Fitness Coaching', market: 'Canada', offerPrice: 3200, openingLine: 'I liked our chat, I’m just struggling to justify spending that much right now.' },
  { id: 'dr-competitor', label: 'Comparing a cheaper competitor', surfaceSituation: 'Received a rival quote 35% cheaper right before signing.', hiddenTrueReason: 'Rival promised guaranteed results; prospect secretly wonders if ours is safer.', industry: 'AI Automation', market: 'UAE', offerPrice: 18000, openingLine: 'Another vendor quoted us quite a bit less for something similar. How should I compare you two?' },
  { id: 'dr-trust', label: 'Lost trust after slow reply', surfaceSituation: 'Onboarding link arrived late with a typo in their name.', hiddenTrueReason: 'Triggers fear of paying high-ticket fees only to be treated like a number.', industry: 'SaaS Software', market: 'Australia', offerPrice: 6000, openingLine: 'Honestly the onboarding email put me off a bit — feels a bit disorganised.' },
  { id: 'dr-partner', label: 'Decision-maker blocked the deal', surfaceSituation: 'Business partner pushed back sharply after reviewing the proposal.', hiddenTrueReason: 'Partner was left out of the original discovery call and feels bypassed.', industry: 'Real Estate Investing', market: 'India', offerPrice: 160000, openingLine: 'My co-founder looked at the PDF and is a firm no right now.' },
];

// ---------- SALARY NEGOTIATION TRAINER ----------

export const SALARY_INTERVIEWERS = ['Recruiter', 'Sales Manager', 'Agency Owner', 'Business Owner', 'Hiring Manager'];

export const SALARY_SCENARIOS = [
  'Negotiating base salary',
  'Negotiating commission percentage',
  'Asking about payment frequency',
  'Clarifying commission conditions & clawbacks',
  'Discussing probation period targets',
  'Discussing realistic monthly KPIs',
  'Negotiating remote work flexibility',
  'Full-time vs freelance contractor terms',
  'Evaluating a commission-only offer respectfully',
];

// ---------- INTERVIEW SIMULATOR (10 STAGES) ----------

export const INTERVIEW_ROLES: ResumeRolePreset[] = [
  'DM Setter',
  'Appointment Setter',
  'Sales Development Representative',
  'High Ticket Closer',
  'Junior Sales Representative',
];

export const INTERVIEW_ROLES_EXTENDED = [
  ...INTERVIEW_ROLES,
  'Remote Sales Executive',
];

export const INTERVIEW_STAGES = [
  'Introduction',
  'Background',
  'Why sales?',
  'Why high-ticket sales?',
  'Sales knowledge',
  'Objection handling',
  'Roleplay assessment',
  'Communication test',
  'Salary expectations',
  'Candidate questions',
];

// ---------- DEFAULTS ----------

export const DEFAULT_COMMISSION_SCENARIOS: CommissionScenario[] = [
  {
    id: 'comp-preset-1',
    name: 'Base + 10% Setter (Simulated Example)',
    currency: 'GBP',
    structure: 'percentage',
    baseSalaryMonthly: 1800,
    commissionRatePct: 10,
    flatPerDeal: 0,
    tierThresholdDeals: 8,
    tierBonusPct: 2,
    dealValue: 3500,
    monthlyDeals: 6,
    paymentFrequency: 'Monthly',
    refundClawbackPct: 5,
    notes: 'Example training model only — actual pay varies widely by employer and region.',
    createdAt: new Date().toISOString(),
  },
];

export const DEFAULT_SALES_COMPANY_STATE: SalesCompanyState = {
  activeCompanyId: 'apex_growth',
  rank: 'Junior Setter',
  shiftReports: [],
  managerMessages: [],
  joinedAt: new Date().toISOString(),
};

export function createDefaultResume(preset: ResumeRolePreset = 'DM Setter', name = ''): ResumeDocument {
  return {
    id: `res-${preset.toLowerCase().replace(/\s+/g, '-')}`,
    rolePreset: preset,
    fullName: name,
    email: '',
    phone: '',
    location: '',
    linkedinUrl: '',
    summary: '',
    education: '',
    workExperience: [],
    training: 'HumanSales AI Pro Edition — structured roleplay practice in DM setting, discovery, objection handling, and call breakdown review (simulated training environment).',
    skills: 'Discovery questions, Active listening, Objection handling, Written DM clarity, CRM hygiene, Follow-up sequencing',
    certifications: '',
    languages: 'English',
    jobPreferences: 'Remote or hybrid entry-level sales role',
    includeSimulatedPortfolio: true,
    updatedAt: new Date().toISOString(),
  };
}

export function createSeedActivities(): ActivityRecord[] {
  return [
    {
      id: 'act-welcome',
      type: 'crm_update',
      title: 'Workspace initialized with fictional demo leads',
      summary: '5 clearly labelled sample leads are ready in the CRM and Sales Floor so you can test pipelines immediately.',
      route: 'crm',
      createdAt: new Date().toISOString(),
    },
  ];
}

export function isBootcampDayComplete(p?: BootcampDayProgress): boolean {
  return Boolean(p && p.lessonRead && p.exerciseDone && p.roleplayDone && p.assessmentDone);
}

export function computeUnlockedRank(totalSessions: number, avgScore: number, appointments: number): CompanyRank {
  let unlocked: CompanyRank = 'Junior Setter';
  for (const tier of COMPANY_RANKS) {
    if (totalSessions >= tier.minSessions && avgScore >= tier.minAvgScore && appointments >= tier.minAppointments) {
      unlocked = tier.rank;
    }
  }
  return unlocked;
}
