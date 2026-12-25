import {
  DiscoveryFrameworkDef,
  DiscoveryPrincipleLesson,
  EmotionalQuestionItem,
  QuestionBuilderPrompt,
  QuestionCategoryDef,
} from '../types/phase2Mastery';

export const OPEN_ENDED_LESSONS: DiscoveryPrincipleLesson[] = [
  {
    id: 'disc-open-vs-closed',
    title: 'Open-ended vs closed-ended questions',
    summary:
      'Closed questions verify a fact in one word; open-ended questions invite stories, priorities, and hidden constraints.',
    points: [
      'Use closed questions sparingly to confirm exact facts, dates, or decision steps.',
      'Start discovery questions with "How", "What", "Walk me through", or "Tell me about".',
      'Watch out for disguised closed questions like "Does that make sense?" or "Do you struggle with churn?"',
    ],
    weakExample: 'Do you currently have a problem with onboarding speed?',
    strongExample: 'How is your onboarding process holding up when a few new clients join in the same week?',
    whyItWorks:
      'Instead of inviting a defensive "no", it asks for a concrete picture of how the process behaves under real pressure.',
  },
  {
    id: 'disc-natural-start',
    title: 'Starting natural conversations',
    summary:
      'Strong discovery feels like a thoughtful peer conversation, not a script read off a screen.',
    points: [
      'Anchor your opener in a real observation or the reason they agreed to speak.',
      'Set a calm agenda upfront so the buyer knows you will respect their time.',
      'Lead with curiosity about their context before mentioning your offer.',
    ],
    weakExample: 'Thanks for jumping on. Can I ask you 10 quick qualifying questions about your business?',
    strongExample:
      'Thanks for making time, Sarah. I saw your note about tightening follow-up speed — how is that showing up for your team right now?',
    whyItWorks:
      'It removes checklist anxiety and connects immediately to the topic the buyer cares about.',
  },
  {
    id: 'disc-explore-answers',
    title: 'Exploring answers instead of jumping ahead',
    summary:
      'Most valuable insights appear on the second or third question after an initial surface answer.',
    points: [
      'When a buyer says "it is inconsistent" or "it is expensive", ask what they mean in practice.',
      'Reflect one key phrase in their own words before asking the next question.',
      'Resist pitching the moment you hear the first pain point.',
    ],
    weakExample: 'Got it, delays are hurting you. Let me show you our automation dashboard.',
    strongExample:
      'You mentioned reviews are taking too long. Where in that chain does a typical deal usually get stuck?',
    whyItWorks:
      'You uncover the real bottleneck instead of pitching a feature that solves the wrong symptom.',
  },
  {
    id: 'disc-avoid-interrogation',
    title: 'Avoiding interrogation mode',
    summary:
      'Rapid-fire questioning without acknowledgment makes buyers shut down and give guarded short answers.',
    points: [
      'Use a brief buffer before asking: acknowledge what they said, add context, then ask one question.',
      'Never stack two or three questions in a single turn.',
      'If a buyer gives a brief reply, soften your pace and ask permission to zoom in.',
    ],
    weakExample: 'What is your budget? Who approves it? When do you need it live? Have you looked at competitors?',
    strongExample:
      'That makes sense given Q2 is already packed. So we scope this realistically, how do projects like this usually get funded on your side?',
    whyItWorks:
      'Adding why you are asking turns an intrusive checkpoint into a collaborative planning question.',
  },
  {
    id: 'disc-follow-up',
    title: 'Asking grounded follow-up questions',
    summary:
      'Great follow-ups prove you were actually listening by building directly on the buyer’s last sentence.',
    points: [
      'Ask for the last time the issue happened ("Walk me through the most recent example").',
      'Ask about contrast ("What makes this quarter different from six months ago?").',
      'Test both sides fairly ("What is working well today that you definitely want to protect?").',
    ],
    weakExample: 'Okay, next question — what are your top three goals for the year?',
    strongExample:
      'Earlier you mentioned two reps left after burning out on manual follow-ups. How did that change the workload for everyone who stayed?',
    whyItWorks:
      'It connects a detail they volunteered to its broader operational impact.',
  },
  {
    id: 'disc-sound-natural',
    title: 'Making questions sound genuinely human',
    summary:
      'Simple, relaxed phrasing builds far more candour than robotic jargon or textbook templates.',
    points: [
      'Replace stiff phrasing like "What is the business impact of that inefficiency?" with plain English.',
      'Trim filler words and ask one clear thing at a time.',
      'Match the buyer’s pace and energy — calm with analytical buyers, concise with busy executives.',
    ],
    weakExample: 'Could you quantify the negative revenue implications associated with your current workflow?',
    strongExample: 'Roughly what does a slow week like that end up costing you in missed deals or extra hours?',
    whyItWorks:
      'Plain phrasing invites an honest estimate rather than a guarded corporate answer.',
  },
];

export const EMOTIONAL_DISCOVERY_QUESTIONS: EmotionalQuestionItem[] = [
  {
    question: 'How has that been affecting you?',
    whenToUse: 'After a buyer voluntarily describes an ongoing strain, overload, or recurring setback.',
    whyItFeelsSafe: 'Open, gentle, and lets the buyer decide whether to stay practical or share personal strain.',
  },
  {
    question: "What's been the most frustrating part?",
    whenToUse: 'When several symptoms are on the table and you want to hear what matters most to them.',
    whyItFeelsSafe: 'Normalises frustration in everyday business without dramatising or pushing.',
  },
  {
    question: 'What have you already tried?',
    whenToUse: 'Early-to-mid discovery before recommending anything.',
    whyItFeelsSafe: 'Respects their effort and prevents repeating solutions they already tested.',
  },
  {
    question: 'What would a successful outcome look like?',
    whenToUse: 'Once the challenge is clear and you are aligning on realistic expectations.',
    whyItFeelsSafe: 'Shifts energy toward constructive progress in the buyer’s own terms.',
  },
  {
    question: 'Why is solving this important to you?',
    whenToUse: 'After trust is established and the buyer is actively exploring change.',
    whyItFeelsSafe: 'Clarifies genuine priority and distinguishes urgent needs from casual curiosity.',
  },
  {
    question: 'What would you like to change?',
    whenToUse: 'When a buyer sounds stuck between keeping the status quo and making a shift.',
    whyItFeelsSafe: 'Gives full agency back to the buyer rather than prescribing what they should want.',
  },
];

export const EMOTIONAL_BOUNDARIES: {
  title: string;
  guidance: string;
}[] = [
  {
    title: 'Before trust is earned',
    guidance:
      'In the first two minutes of a cold call or first DM, stay focused on practical context. Deep "why does this matter to you emotionally?" questions feel intrusive before rapport exists.',
  },
  {
    title: 'Sensitive personal, health, family, or crisis disclosures',
    guidance:
      'Never probe bereavement, illness, relationship conflict, debt distress, or mental health to create urgency. Acknowledge with brief warmth and keep business strictly optional and low-pressure.',
  },
  {
    title: 'When the buyer explicitly keeps it analytical',
    guidance:
      'If a CFO or technical buyer stays focused on numbers and processes, respect their lane. Do not force emotional language on someone who prefers structured facts.',
  },
  {
    title: 'Never weaponise emotion for closing',
    guidance:
      'Emotional discovery exists to understand fit and reduce friction — never to guilt, shame, or push a vulnerable person into buying.',
  },
];

export const QUESTION_CATEGORIES: QuestionCategoryDef[] = [
  {
    id: 'situation',
    label: 'Situation',
    purpose: 'Understand the buyer’s current setup without wasting time on details you could research beforehand.',
    weakExample: 'How many people work at your company?',
    strongExamples: [
      'How do leads currently move from inquiry to a booked call on your side?',
      'Which tools are your reps actually using day to day versus ignoring?',
    ],
    tip: 'Keep situation questions lean — research public facts first and ask only what affects fit.',
  },
  {
    id: 'problem',
    label: 'Problem',
    purpose: 'Uncover specific friction, bottlenecks, or gaps inside their current approach.',
    weakExample: 'Are you happy with your close rate?',
    strongExamples: [
      'Where do promising conversations most often stall out right now?',
      'What feels hardest to stay consistent on when the team gets busy?',
    ],
    tip: 'Ask about specific moments and patterns rather than broad satisfaction labels.',
  },
  {
    id: 'impact',
    label: 'Impact',
    purpose: 'Explore the practical, financial, operational, or team consequences of leaving the issue unchanged.',
    weakExample: 'Is that costing you a lot of money?',
    strongExamples: [
      'When that handoff slips, what ends up happening downstream for delivery or renewals?',
      'How much time is management spending each week patching around that gap?',
    ],
    tip: 'Help the buyer think clearly through real consequences — do not exaggerate them.',
  },
  {
    id: 'need_payoff',
    label: 'Need-payoff',
    purpose: 'Help the buyer articulate the value of solving the problem in their own words.',
    weakExample: 'Wouldn’t it be great if your team closed 20% more?',
    strongExamples: [
      'If that bottleneck were gone next quarter, what would that free your team up to focus on?',
      'How would your day-to-day look different if forecasts were reliable two weeks earlier?',
    ],
    tip: 'The best need-payoff questions let the buyer convince themselves of realistic value.',
  },
  {
    id: 'clarification',
    label: 'Clarification',
    purpose: 'Ensure shared understanding whenever a buyer uses vague or overloaded words.',
    weakExample: 'Okay, makes sense.',
    strongExamples: [
      'When you say "better quality leads", what specifically separates a good one from a poor one?',
      'Just to make sure I am picturing this right — do you mean initial speed to reply or follow-up after the demo?',
    ],
    tip: 'Words like "fast", "flexible", "affordable", and "simple" mean different things to every buyer.',
  },
  {
    id: 'probing',
    label: 'Probing',
    purpose: 'Go one level beneath a symptom to verify root causes and real constraints.',
    weakExample: 'Why haven’t you fixed it?',
    strongExamples: [
      'What has made this tricky to solve internally up to now?',
      'Can you walk me through the last time that issue actually slowed a deal down?',
    ],
    tip: 'Replace "why didn’t you" (which sounds judgmental) with "what made it tricky" (curious).',
  },
  {
    id: 'priority',
    label: 'Priority',
    purpose: 'Understand where this problem ranks relative to every other demand on the buyer’s calendar.',
    weakExample: 'Is this a top priority for you?',
    strongExamples: [
      'Alongside everything else on your plate this quarter, where does fixing this realistically sit?',
      'If nothing changed until next year, would that be manageable or create a real problem?',
    ],
    tip: 'Asking honestly if doing nothing is acceptable builds immediate trust and exposes false urgency.',
  },
  {
    id: 'decision_making',
    label: 'Decision-making',
    purpose: 'Map how decisions are evaluated, approved, and implemented without sounding pushy.',
    weakExample: 'Are you the decision maker?',
    strongExamples: [
      'Outside of your perspective, who else would care most about how this affects their workflow?',
      'What does a smart evaluation process usually look like before you commit to a change like this?',
    ],
    tip: 'Respect stakeholders early so deals do not stall at the final step.',
  },
  {
    id: 'qualification',
    label: 'Qualification',
    purpose: 'Verify genuine mutual fit — budget range, readiness, constraints, and non-negotiables.',
    weakExample: 'Do you have £10k to spend today?',
    strongExamples: [
      'Have you already set aside resources for this, or would it need to earn budget from another line?',
      'What would make a solution definitely not right for your team right now?',
    ],
    tip: 'Welcoming a "no fit" signal keeps both sides honest and sharpens your credibility.',
  },
  {
    id: 'next_step',
    label: 'Next-step',
    purpose: 'End every conversation with a clear, mutually chosen action rather than vague drift.',
    weakExample: 'I will check back in soon, okay?',
    strongExamples: [
      'Given what we covered, would a 20-minute scope review with your ops lead next Tuesday make sense, or should we pause here?',
      'What is the single most useful piece of information I should send before you talk with finance?',
    ],
    tip: 'Always offer a respectful exit option alongside the proposed next step.',
  },
];

export const DISCOVERY_FRAMEWORKS: DiscoveryFrameworkDef[] = [
  {
    id: 'fw-spin',
    name: 'SPIN Selling (Neil Rackham)',
    summary:
      'Moves calmly from factual context to felt problem, real-world consequence, and buyer-stated upside — especially strong in consultative and complex sales.',
    bestFor: 'Consultative calls, high-ticket coaching, B2B services, and multi-call SaaS deals.',
    stages: [
      {
        label: 'Situation',
        focus: 'Establish essential current-state context.',
        exampleQuestion: 'How are new client requests routed and tracked right now?',
      },
      {
        label: 'Problem',
        focus: 'Surface concrete difficulties or dissatisfaction.',
        exampleQuestion: 'Where does that handoff break down when volume spikes?',
      },
      {
        label: 'Implication',
        focus: 'Examine ripple effects on cost, time, morale, or risk.',
        exampleQuestion: 'When those replies slip a day or two, how does that affect conversion and team stress?',
      },
      {
        label: 'Need-payoff',
        focus: 'Invite the buyer to describe the value of fixing it.',
        exampleQuestion: 'How would a smoother handoff help your team hit next quarter’s goals without working weekends?',
      },
    ],
    sampleExchange: [
      { speaker: 'Rep', text: 'How are your reps currently preparing for renewal calls?' },
      { speaker: 'Buyer', text: 'Mostly digging through old emails and spreadsheets the night before.' },
      { speaker: 'Rep', text: 'When details are scattered like that, what tends to slip through during the actual call?' },
      { speaker: 'Buyer', text: 'We miss early warning signs and end up reacting to discount demands at the last minute.' },
    ],
  },
  {
    id: 'fw-gap',
    name: 'GAP Selling (Keenan)',
    summary:
      'Frames discovery around the measurable distance between where the buyer is today (Current State) and where they genuinely need to be (Future State).',
    bestFor: 'Diagnosing root causes when a buyer knows something is wrong but has not quantified the gap.',
    stages: [
      {
        label: 'Current State',
        focus: 'Facts, environment, problems, and root causes today.',
        exampleQuestion: 'What happens step by step when a qualified lead asks for pricing?',
      },
      {
        label: 'Impact',
        focus: 'What the current gap costs in real terms.',
        exampleQuestion: 'Over the last quarter, roughly how many deals stayed stuck in that stage?',
      },
      {
        label: 'Future State',
        focus: 'What concrete outcome changes make investment worthwhile.',
        exampleQuestion: 'What would need to look measurably different six months from now for this to be worth doing?',
      },
    ],
    sampleExchange: [
      { speaker: 'Rep', text: 'You want fewer stalled proposals. Where are they sitting longest today?' },
      { speaker: 'Buyer', text: 'Usually right after the first quote goes out — radio silence for two weeks.' },
      { speaker: 'Rep', text: 'If you got clear answers within 48 hours instead, what would that change for planning?' },
      { speaker: 'Buyer', text: 'We could forecast accurately instead of scrambling on the last Friday of the month.' },
    ],
  },
  {
    id: 'fw-sandler',
    name: 'Sandler Pain Funnel',
    summary:
      'Layers softly from broad symptom to concrete example, emotional weight, and attempted fixes — ensuring you only proceed when genuine pain exists.',
    bestFor: 'Preventing wasted demos and uncovering whether a buyer truly wants change.',
    stages: [
      {
        label: 'Surface Concern',
        focus: 'Open with the issue they raised.',
        exampleQuestion: 'Tell me more about what you meant by "inconsistent pipeline".',
      },
      {
        label: 'Concrete Example',
        focus: 'Anchor the issue in reality.',
        exampleQuestion: 'Can you share a recent month where that really stood out?',
      },
      {
        label: 'Duration & Attempts',
        focus: 'Learn how long it persisted and what failed.',
        exampleQuestion: 'How long has it felt like this, and what have you already tried to steady it?',
      },
      {
        label: 'Personal & Operational Stakes',
        focus: 'Check calmly if solving it truly matters.',
        exampleQuestion: 'Have you thought about leaving things as they are, or is this something you really want fixed?',
      },
    ],
    sampleExchange: [
      { speaker: 'Rep', text: 'You mentioned sales meetings feel scattered. Can you give me an example from last week?' },
      { speaker: 'Buyer', text: 'Two deals slipped because no one confirmed budget ownership before sending the deck.' },
      { speaker: 'Rep', text: 'What have you already tried to tighten that up?' },
      { speaker: 'Buyer', text: 'We built a checklist, though half the team skips it when calls run back to back.' },
    ],
  },
  {
    id: 'fw-meddic',
    name: 'MEDDPICC (Enterprise Qualification)',
    summary:
      'Structured checklist for complex multi-stakeholder deals so you discover metrics, buyers, paper process, and real competition early.',
    bestFor: 'Mid-market and enterprise deals with procurement, legal, security, or committees.',
    stages: [
      {
        label: 'Metrics',
        focus: 'Concrete outcome numbers that justify spend.',
        exampleQuestion: 'Which metric will leadership review to judge whether this paid off?',
      },
      {
        label: 'Economic Buyer & Criteria',
        focus: 'Who holds budget sign-off and how options are scored.',
        exampleQuestion: 'What trade-offs will the VP of Finance look closest at when comparing approaches?',
      },
      {
        label: 'Decision & Paper Process',
        focus: 'Security, legal, and approval steps.',
        exampleQuestion: 'Once a team picks a partner here, what review steps usually sit between yes and kickoff?',
      },
      {
        label: 'Champion & Competition',
        focus: 'Internal advocate and alternative paths (including doing nothing).',
        exampleQuestion: 'Who else internally feels this gap most strongly, and what are you weighing this against?',
      },
    ],
    sampleExchange: [
      { speaker: 'Rep', text: 'Before we draft a proposal, how do security and finance usually review new vendors?' },
      { speaker: 'Buyer', text: 'InfoSec takes about two weeks, and anything over £25k goes to our CFO.' },
      { speaker: 'Rep', text: 'Good to know upfront. Which metric would help make the CFO’s review straightforward?' },
      { speaker: 'Buyer', text: 'Cutting onboarding hours per customer by at least a third.' },
    ],
  },
];

export const QUESTION_BUILDER_PROMPTS: QuestionBuilderPrompt[] = [
  {
    id: 'qb-1',
    title: 'Vague growth goal',
    context: 'First discovery call with a SaaS founder (20-person team).',
    prospectStatement: 'We just need more leads this quarter so sales picks back up.',
    recommendedCategory: 'clarification',
    focusHint: 'Test whether lead volume or conversion is the real bottleneck without sounding skeptical.',
  },
  {
    id: 'qb-2',
    title: 'Hidden onboarding strain',
    context: 'Operations manager at a marketing agency.',
    prospectStatement: 'Every time we sign two or three clients in the same month, things get pretty chaotic.',
    recommendedCategory: 'impact',
    focusHint: 'Explore what "chaotic" actually looks like and how it ripples downstream.',
  },
  {
    id: 'qb-3',
    title: 'Past vendor disappointment',
    context: 'Small business owner hesitant after an earlier investment.',
    prospectStatement: 'Honestly, we hired a consultant last year and barely saw anything change.',
    recommendedCategory: 'probing',
    focusHint: 'Respond respectfully without bashing the old vendor; learn what was missing.',
  },
  {
    id: 'qb-4',
    title: 'Early price sensitivity',
    context: 'Ten minutes into a consultative call.',
    prospectStatement: 'Before we keep going, I just don’t want to waste time if this is way over our budget.',
    recommendedCategory: 'qualification',
    focusHint: 'Respect their time, share realistic transparency, and check context without defensiveness.',
  },
  {
    id: 'qb-5',
    title: 'Status-quo comfort',
    context: 'HR director using manual spreadsheets for recruiting.',
    prospectStatement: 'Our spreadsheet system is messy, sure, but we’ve managed with it for three years.',
    recommendedCategory: 'priority',
    focusHint: 'Explore whether change is actually worth the effort rather than forcing pain.',
  },
  {
    id: 'qb-6',
    title: 'Unstated stakeholder',
    context: 'VP of Marketing interested after a good walkthrough.',
    prospectStatement: 'I really like how clean this looks — I just need to run it past our team.',
    recommendedCategory: 'decision_making',
    focusHint: 'Learn what the team will care about most so the buyer feels prepared, not policed.',
  },
  {
    id: 'qb-7',
    title: 'Emotional burnout cue',
    context: 'Mid-call with a coaching founder managing every sales call alone.',
    prospectStatement: 'I’m exhausted. I feel like if I step away for three days, revenue just stops.',
    recommendedCategory: 'problem',
    focusHint: 'Use warm, respectful emotional discovery without exaggerating fear or pushing urgency.',
  },
  {
    id: 'qb-8',
    title: 'Ambiguous timeline',
    context: 'Enterprise buyer discussing Q3 rollout.',
    prospectStatement: 'We want to fix this fairly soon, maybe sometime in the next few months.',
    recommendedCategory: 'next_step',
    focusHint: 'Clarify whether there is a real anchor event driving timing or if exploring casually is fine.',
  },
  {
    id: 'qb-9',
    title: 'High expectations',
    context: 'Clinic owner exploring a patient follow-up service.',
    prospectStatement: 'We need something that basically guarantees our calendar stays full.',
    recommendedCategory: 'clarification',
    focusHint: 'Stay honest about guarantees while clarifying what a realistic success target looks like.',
  },
  {
    id: 'qb-10',
    title: 'Competitor mention',
    context: 'Head of Sales comparing two training platforms.',
    prospectStatement: 'We’re already testing another platform that seems cheaper on paper.',
    recommendedCategory: 'decision_making',
    focusHint: 'Explore their real evaluation criteria calmly without attacking the competitor.',
  },
  {
    id: 'qb-11',
    title: 'Sensitive personal mention',
    context: 'Founder briefly mentions a family health issue slowing them down.',
    prospectStatement: 'Sorry I missed our last email — my dad’s been in the hospital so work has been a blur.',
    recommendedCategory: 'next_step',
    focusHint: 'Practice boundary awareness: warmth and flexibility, zero probing or pressure.',
  },
  {
    id: 'qb-12',
    title: 'Defining future value',
    context: 'Mid-discovery with a B2B sales director.',
    prospectStatement: 'If we could stop reps discounting blindly at quarter-end, that would be huge.',
    recommendedCategory: 'need_payoff',
    focusHint: 'Help them articulate the concrete upside in their own words.',
  },
];
