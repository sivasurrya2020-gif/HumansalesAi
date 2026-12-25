import { PsychologyLesson } from '../types/psychologyAcademy';

export const BEGINNER_PSYCHOLOGY_LESSONS: PsychologyLesson[] = [
  {
    id: 'beg-human-psychology',
    order: 1,
    tier: 'Beginner',
    title: 'Human psychology in sales',
    summary: 'Why buyers respond to safety, clarity, and relevance rather than pressure.',
    estimatedMinutes: 10,
    skillFocus: 'Buyer Empathy',
    detailedExplanation: [
      'Sales psychology is not about persuading someone to buy what they do not need. It is the practical study of how humans weigh risk, evaluate effort, process unfamiliar information, and decide whether a change feels safe enough to commit to.',
      'When a prospect appears guarded, defensive, or slow to reply, they are rarely rejecting you personally. Most of the time their brain is protecting limited time, reputation, and budget against an uncertain outcome. Understanding that shifts your role from pitching features to reducing confusion and building clarity.',
      'Effective salespeople earn influence by creating psychological safety first: demonstrating they understand the buyer’s world, asking calm questions, acknowledging constraints, and allowing the buyer to retain agency throughout the decision.',
    ],
    simpleExplanation:
      'People do not resist buying good solutions; they resist feeling rushed, misunderstood, or exposed to a mistake.',
    businessExample:
      'A B2B HR software team lowered cold-demo drop-off by replacing a 20-minute slide pitch with three upfront questions about the buyer’s current onboarding frustrations and timeline.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Send me the brochure and I will take a look when I have a spare moment.', note: 'Polite distance — likely low urgency or concern about being pushed.' },
      { speaker: 'Rep', text: 'Happy to send it. So I highlight only what is relevant, is your main focus cutting manual admin or improving new-hire retention right now?' },
      { speaker: 'Buyer', text: 'Honestly, manual admin is taking our coordinator half a day every Friday.' },
    ],
    practicalExercise: {
      title: 'Rewrite a pushy opener into a safe one',
      prompt: 'Take one opener you currently use ("Are you free for a quick call to see how we can double your leads?") and rewrite it to respect the buyer’s autonomy and clarify relevance.',
      guidance: 'Keep it under 35 words. Remove hype claims and end with a low-pressure question.',
    },
    roleplayBrief: {
      buyerTypeId: 'skeptical_analyst',
      scenario: 'A busy operations manager opens the conversation guarded and asks for a brief summary.',
      objective: 'Lower pressure, ask one relevant diagnostic question, and earn permission to explore.',
      openingLine: 'I have a few minutes — just tell me what you do so I can decide if this applies.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'What is the most common reason a prospect sounds defensive early in a sales conversation?',
        options: [
          'They dislike all salespeople as a rule.',
          'They are protecting limited time, budget, and reputation from uncertainty.',
          'They have already chosen a competitor.',
        ],
        correctIndex: 1,
        explanation: 'Guardedness usually reflects risk and time protection rather than personal hostility.',
      },
      {
        id: 'q2',
        question: 'Which approach best supports psychological safety during discovery?',
        options: [
          'Urgent countdowns to create momentum.',
          'Talking through the full feature deck quickly.',
          'Letting the buyer retain choice while asking calm, relevant questions.',
        ],
        correctIndex: 2,
        explanation: 'Autonomy and curiosity lower defensiveness and invite honest sharing.',
      },
    ],
    assessmentCriteria: [
      'Explain why buyer hesitation often reflects risk protection rather than rudeness.',
      'Rewrite a pressure-based opener into an autonomy-respecting question.',
      'Avoid assuming you know a prospect’s private feelings from one brief remark.',
    ],
    commonMistakes: [
      'Treating psychology as manipulation tactics or scripted tricks.',
      'Answering a guarded message with more hype and urgency.',
      'Pitching before knowing whether the problem matters to the buyer.',
    ],
    resources: [
      { title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', note: 'Foundational research on intuitive vs. analytical human judgment.' },
      { title: 'To Sell Is Human', author: 'Daniel H. Pink', note: 'Evidence-based look at modern non-manipulative influence.' },
    ],
  },
  {
    id: 'beg-how-decisions-work',
    order: 2,
    tier: 'Beginner',
    title: 'How people make decisions',
    summary: 'Understanding attention, framing, comparison, and commitment in buying.',
    estimatedMinutes: 12,
    skillFocus: 'Decision Clarity',
    detailedExplanation: [
      'Human decision-making rarely follows a straight line from "fact" to "yes." Behavioural scientists commonly distinguish between fast, intuitive evaluation (pattern recognition, comfort, perceived ease) and slower, deliberate reasoning (comparing numbers, checking risk, building a business case).',
      'In commercial purchases, buyers move through overlapping steps: noticing a gap, deciding the gap is worth addressing, exploring options, evaluating downside risk, and justifying the choice to themselves or colleagues. Skipping any step causes the conversation to stall later.',
      'A classic mistake is presenting proof and pricing while the buyer is still in step one ("is this problem really worth solving?"). Matching your message to the buyer’s actual decision stage creates effortless momentum.',
    ],
    simpleExplanation:
      'People decide in stages: first "does this matter?", then "can this work?", then "is it safe to say yes?"',
    businessExample:
      'An IT security vendor stopped sending ROI spreadsheets after initial cold calls and instead helped prospects quantify downtime risk with a 5-minute impact checklist.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Your pricing seems reasonable, let me think about it.', note: 'Usually means an earlier stage (problem urgency or internal justification) is still unresolved.' },
      { speaker: 'Rep', text: 'Of course. When teams pause at this point it is usually either timing or not being sure the problem is big enough to fix right now. Which side is closer for you?' },
      { speaker: 'Buyer', text: 'Timing mostly — we have to get our Q2 budget sign-off from finance first.' },
    ],
    practicalExercise: {
      title: 'Map a stalled deal to its decision stage',
      prompt: 'Describe a real or practice conversation that stalled and identify which decision step was skipped (gap recognition, priority, option fit, risk comfort, or justification).',
      guidance: 'Write the one question you would ask next to resolve that specific step.',
    },
    roleplayBrief: {
      buyerTypeId: 'overwhelmed_owner',
      scenario: 'A business owner agrees your service looks good but has not decided whether the problem is urgent.',
      objective: 'Slow down, check decision stage, and clarify what makes solving this worth their focus now.',
      openingLine: 'Everything looks nice on paper, I am just not sure whether we need to jump on it right now.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'If a buyer asks for pricing before agreeing the problem matters, what is the risk of jumping straight to a quote?',
        options: [
          'Pricing looks expensive because there is no clear value anchor yet.',
          'The buyer will always hang up immediately.',
          'Legal compliance prevents sharing quotes early.',
        ],
        correctIndex: 0,
        explanation: 'Without an agreed problem and outcome, any price is evaluated purely as a cost.',
      },
      {
        id: 'q2',
        question: 'When a buyer says "I need to think about it," which question is most diagnostic?',
        options: [
          '"What would it take for you to start today?"',
          '"Is it mainly fit, risk, or timing that you want to weigh carefully?"',
          '"Do you want a 10% discount to decide this week?"',
        ],
        correctIndex: 1,
        explanation: 'Offering clear neutral categories helps uncover the unresolved decision stage without pressure.',
      },
    ],
    assessmentCriteria: [
      'Identify the five overlapping decision stages in a sample conversation.',
      'Spot when a conversation jumps to solution or price too early.',
      'Ask a stage-appropriate question without pressuring commitment.',
    ],
    commonMistakes: [
      'Confusing polite interest with readiness to decide.',
      'Presenting complex ROI sheets to someone who has not acknowledged a pain.',
      'Pushing for a close when the buyer still lacks internal justification.',
    ],
    resources: [
      { title: 'SPIN Selling', author: 'Neil Rackham', note: 'Empirical study of how complex B2B buyers move through problem awareness.' },
    ],
  },
  {
    id: 'beg-needs-wants-motivations',
    order: 3,
    tier: 'Beginner',
    title: 'Needs, wants and motivations',
    summary: 'Separating surface requests from the practical and personal drivers underneath.',
    estimatedMinutes: 10,
    skillFocus: 'Discovery Depth',
    detailedExplanation: [
      'A "want" is the solution a buyer asks for on the surface ("we want more Instagram leads" or "we want a cheaper CRM"). A "need" is the functional problem behind that request (unpredictable cash flow or lost follow-ups). A "motivation" is why resolving that problem matters to them personally or professionally (less weekend work, hitting a team target, keeping credibility with leadership).',
      'Rep-centered conversations stop at the want and immediately quote features. Human-centered conversations politely ask one layer deeper so the recommendation actually solves what matters most.',
      'Always treat motivations as hypotheses to confirm with the buyer—never assume a prospect’s private goal without asking them directly.',
    ],
    simpleExplanation:
      'Wants are what they ask for; needs are what is broken; motivations are why fixing it matters to them.',
    businessExample:
      'A prospect asked a marketing agency for "cheaper ads." Discovery revealed the real issue was a slow sales follow-up process wasting 40% of existing enquiries.',
    conversationExample: [
      { speaker: 'Buyer', text: 'We just want to double our lead volume next quarter.' },
      { speaker: 'Rep', text: 'Good goal — what happens once enquiries arrive today, and what prompted aiming for double right now?' },
      { speaker: 'Buyer', text: 'Our pipeline dropped after losing our biggest retainer, and we need steady monthly bookings before hiring.' },
    ],
    practicalExercise: {
      title: 'Peel back three layers',
      prompt: 'Start with "We want a faster website." Write one likely functional need and two open questions that help verify the underlying business motivation.',
      guidance: 'Frame questions with "what" or "how" so the buyer can answer in their own words.',
    },
    roleplayBrief: {
      buyerTypeId: 'busy_founder',
      scenario: 'A founder requests a specific deliverable without explaining the broader business context.',
      objective: 'Acknowledge their request and uncover both the functional need and the motivating goal.',
      openingLine: 'Can you just quote me for 20 qualified appointments a month?',
    },
    quiz: [
      {
        id: 'q1',
        question: 'In "We want a cheaper phone system so my team stops missing client calls during lunch," what is the need?',
        options: ['A cheaper phone system.', 'Not missing client calls during lunch.', 'Switching vendors quickly.'],
        correctIndex: 1,
        explanation: 'Missed calls are the functional gap; the cheaper system is the surface request.',
      },
      {
        id: 'q2',
        question: 'How should you verify a buyer’s underlying motivation?',
        options: [
          'Assume every buyer only cares about price.',
          'Ask open questions about why the issue matters now and confirm their answer.',
          'Tell them what their real motivation must be.',
        ],
        correctIndex: 1,
        explanation: 'Direct, respectful questions let the buyer tell you accurately.',
      },
    ],
    assessmentCriteria: [
      'Distinguish wants, functional needs, and motivating outcomes clearly.',
      'Ask at least two non-leading follow-up questions before proposing a solution.',
    ],
    commonMistakes: [
      'Quoting the exact surface request without checking whether it fixes the root gap.',
      'Guessing personal motivations and sounding presumptuous.',
    ],
    resources: [
      { title: 'Competing Against Luck', author: 'Clayton M. Christensen', note: 'Jobs-to-be-Done framework for understanding true customer motivation.' },
    ],
  },
  {
    id: 'beg-emotional-rational',
    order: 4,
    tier: 'Beginner',
    title: 'Emotional and rational decision-making',
    summary: 'How confidence, relief, and logic reinforce each other in commercial choices.',
    estimatedMinutes: 11,
    skillFocus: 'Balanced Framing',
    detailedExplanation: [
      'Neuroscience and behavioural economics research shows that purely logical evaluation rarely produces decisive action on its own. Emotion helps weight what matters (stress reduction, pride, peace of mind, confidence), while rational evidence defends and validates the decision afterward.',
      'Selling only with emotion creates buyer’s remorse once excitement fades. Selling only with spreadsheets creates analysis paralysis because numbers rarely tell someone whether change feels safe.',
      'Strong communicators weave both together honestly: acknowledge the human stakes of staying stuck, then anchor the recommendation in clear, verifiable facts and realistic expectations.',
    ],
    simpleExplanation:
      'People care with their feelings and double-check with their logic. A trustworthy sale respects both.',
    businessExample:
      'A payroll migration firm paired a clear ROI timeline with a dedicated parallel-run guarantee, addressing both the CFO’s spreadsheet review and the payroll manager’s fear of missing staff pay.',
    conversationExample: [
      { speaker: 'Buyer', text: 'On paper the savings look solid, I am just wary of disrupting the team again.' },
      { speaker: 'Rep', text: 'That makes complete sense after a rough rollout last year. Logically the numbers save about six hours a week, and operationally we run a side-by-side pilot first so nothing live breaks. Would seeing that rollout checklist help?' },
    ],
    practicalExercise: {
      title: 'Balance logic and relief',
      prompt: 'Write a 3-sentence response to a buyer who agrees with your ROI math yet feels uneasy about switching providers.',
      guidance: 'Sentence 1: validate their hesitation. Sentence 2: link a verifiable fact. Sentence 3: offer a safe verification step.',
    },
    roleplayBrief: {
      buyerTypeId: 'risk_averse',
      scenario: 'The buyer likes the metrics but had a stressful vendor switch last year.',
      objective: 'Respect the emotional concern while giving realistic, concrete implementation clarity.',
      openingLine: 'The numbers look fine honestly, I just dread going through another messy migration.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'What typically happens when a proposal relies solely on hype and emotional urgency?',
        options: [
          'Faster long-term retention.',
          'Higher cancellation and buyer’s remorse once logic kicks back in.',
          'Stronger CFO approval.',
        ],
        correctIndex: 1,
        explanation: 'Decisions without rational grounding feel fragile once the moment passes.',
      },
      {
        id: 'q2',
        question: 'Why do spreadsheets alone sometimes fail to close deals?',
        options: [
          'Buyers cannot read numbers.',
          'Numbers do not automatically resolve fear of disruption or personal risk.',
          'Finance teams ignore written data.',
        ],
        correctIndex: 1,
        explanation: 'Operational confidence and emotional reassurance are also required to act.',
      },
    ],
    assessmentCriteria: [
      'Spot whether a buyer’s pause leans more logical (proof needed) or emotional (safety needed).',
      'Combine honest evidence with calm reassurance in one short reply.',
    ],
    commonMistakes: [
      'Dismissing emotional concerns with "the math says it works."',
      'Using exaggerated fear-mongering instead of grounded realism.',
    ],
    resources: [
      { title: 'Descartes’ Error', author: 'Antonio Damasio', note: 'Classic neuroscience research on emotion’s role in practical decision-making.' },
    ],
  },
  {
    id: 'beg-trust-credibility',
    order: 5,
    tier: 'Beginner',
    title: 'Trust and credibility',
    summary: 'How consistency, specificity, and honest limits build fast professional trust.',
    estimatedMinutes: 10,
    skillFocus: 'Credibility',
    detailedExplanation: [
      'Trust in business conversations rests on three pillars: competence (do you genuinely know your domain?), reliability (do you do what you say, accurately and on time?), and benevolence (are you willing to recommend against yourself if it is not a fit?).',
      'Unexpectedly, admitting a genuine limitation or clarifying who your product is NOT ideal for increases credibility far more than claiming perfection. Buyers immediately become cautious when every answer sounds suspiciously smooth.',
      'Small micro-commitments—sending the promised recap within an hour, quoting exact figures, naming realistic timelines—compound faster than grand promises.',
    ],
    simpleExplanation:
      'Trust grows fastest when you know your stuff, keep small promises, and tell the truth even when it costs you a pitch.',
    businessExample:
      'A SaaS account executive told a prospect upfront that a key ERP integration would not ship for 4 months. The prospect waited and signed a two-year deal specifically because of that transparency.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Can your platform replace our custom warehouse ERP right out of the box?' },
      { speaker: 'Rep', text: 'No, honestly — replacing custom warehouse logic out of the box is not what we are built for. Where teams use us successfully is alongside the ERP to speed up quoting and approvals.' },
      { speaker: 'Buyer', text: 'Appreciate the straight answer. Two other vendors swore they could replace it in a week.' },
    ],
    practicalExercise: {
      title: 'Practice an honest limitation statement',
      prompt: 'Write one clear, confident sentence stating what your offer is NOT the best fit for, followed by what it IS strongest at.',
      guidance: 'Keep your tone calm and matter-of-fact — never apologetic.',
    },
    roleplayBrief: {
      buyerTypeId: 'skeptical_analyst',
      scenario: 'A skeptical buyer asks an edge-case question testing whether you will overpromise.',
      objective: 'Answer honestly with boundaries and pivot naturally to where genuine value fits.',
      openingLine: 'Be honest — can you guarantee results in the first 14 days?',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Which behaviour most rapidly increases perceived credibility with an experienced buyer?',
        options: [
          'Saying yes to every feature request during the call.',
          'Honestly stating clear limitations and who the offer is not right for.',
          'Listing every award your company has won.',
        ],
        correctIndex: 1,
        explanation: 'Balanced honesty signals competence and genuine concern for fit.',
      },
      {
        id: 'q2',
        question: 'Which three elements make up practical sales trust?',
        options: ['Speed, charm, persistence.', 'Competence, reliability, benevolence.', 'Urgency, authority, scarcity.'],
        correctIndex: 1,
        explanation: 'Buyers trust people who are capable, consistent, and act in good faith.',
      },
    ],
    assessmentCriteria: [
      'Demonstrate willingness to state boundaries or "not a fit" calmly.',
      'Follow through on concrete expectations (timeline, recap, pricing transparency).',
    ],
    commonMistakes: [
      'Promising guaranteed results outside your control.',
      'Hiding pricing, onboarding effort, or known constraints until late.',
    ],
    resources: [
      { title: 'The Trusted Advisor', author: 'David Maister, Charles Green & Robert Galford', note: 'Practical trust equation: credibility, reliability, intimacy vs. self-orientation.' },
    ],
  },
  {
    id: 'beg-pain-desired-outcomes',
    order: 6,
    tier: 'Beginner',
    title: 'Pain points and desired outcomes',
    summary: 'Connecting measurable current friction to a realistic future state.',
    estimatedMinutes: 10,
    skillFocus: 'Value Framing',
    detailedExplanation: [
      'Value lives inside the gap between where the buyer is today (current pain or friction) and where they want to be (desired outcome). If you only describe your product’s features, buyers struggle to measure what the solution is actually worth.',
      'Pain becomes actionable only when it is specific. "Our CRM is messy" is vague; "Three reps forgot to follow up on £18k of warm quotes last month" is concrete and easy to compare against the investment.',
      'Similarly, keep desired outcomes believable and realistic. Grounding the target state in the buyer’s own words prevents sounding exaggerated.',
    ],
    simpleExplanation:
      'People measure value by the size of the gap between what frustrates them today and where they realistically want to be.',
    businessExample:
      'A coaching business stopped quoting "12 weekly calls" and asked prospects to quantify their current close rate vs. target monthly revenue. Prospects immediately understood the programme’s economics.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Our lead follow-up is just a bit inconsistent right now.' },
      { speaker: 'Rep', text: 'When it gets inconsistent, roughly how many good enquiries slip through each month — and what would steady follow-up look like for your team?' },
      { speaker: 'Buyer', text: 'Probably five or six solid ones a month. Even recovering two would pay for a better workflow.' },
    ],
    practicalExercise: {
      title: 'Quantify the gap',
      prompt: 'Convert this vague complaint ("Our reporting takes forever") into three crisp discovery questions covering frequency, cost/effort, and desired outcome.',
      guidance: 'Avoid leading numbers; let the buyer supply their own estimates.',
    },
    roleplayBrief: {
      buyerTypeId: 'busy_founder',
      scenario: 'The buyer describes their problem vaguely and quickly asks for features.',
      objective: 'Help them define the concrete cost of the gap and their target outcome.',
      openingLine: 'We just need something better than spreadsheets — what features do you include?',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Why does a specific pain matter more than a general complaint?',
        options: [
          'It allows you to scare the buyer.',
          'It lets both sides objectively compare the cost of the gap with the investment.',
          'It shortens contracts automatically.',
        ],
        correctIndex: 1,
        explanation: 'Concrete impact gives both buyer and seller an honest yardstick for value.',
      },
      {
        id: 'q2',
        question: 'Whose words should define the desired outcome whenever possible?',
        options: ['Marketing brochure slogans.', 'The buyer’s own realistic words and benchmarks.', 'Your highest-performing case study.'],
        correctIndex: 1,
        explanation: 'Buyer-owned outcomes feel realistic and trustworthy.',
      },
    ],
    assessmentCriteria: [
      'Turn a vague complaint into concrete frequency, impact, and desired state.',
      'Summarize the gap accurately in the buyer’s own phrasing.',
    ],
    commonMistakes: [
      'Inventing fake ROI math instead of asking the buyer for their real baseline.',
      'Exaggerating pain to force drama.',
    ],
    resources: [
      { title: 'Gap Selling', author: 'Keenan', note: 'Practical guide to connecting current-state gaps to future outcomes.' },
    ],
  },
  {
    id: 'beg-risk-perception',
    order: 7,
    tier: 'Beginner',
    title: 'Risk perception',
    summary: 'Understanding financial, operational, time, and reputational risk in buying.',
    estimatedMinutes: 11,
    skillFocus: 'Risk Reduction',
    detailedExplanation: [
      'When salespeople hear "it’s too risky," they often think strictly about money. Yet buyers actually evaluate at least four distinct risks: financial risk (wasted budget), operational risk (disrupted workflows), time risk (months spent implementing), and reputational risk (looking foolish to a boss, partner, or team).',
      'Reducing only price leaves the other three risks completely intact. In fact, steep unexpected discounts can sometimes increase perceived risk by raising doubts about quality.',
      'Strong advisors proactively name the likeliest risk, clarify realistic safeguards (pilot scope, phased rollout, clear milestones, honest exit terms), and verify what would make moving forward feel genuinely safe.',
    ],
    simpleExplanation:
      'Price is only one kind of risk. Buyers also worry about wasting time, breaking what works, or looking bad to others.',
    businessExample:
      'A consulting firm replaced a 20% discount offer with a scoped 30-day diagnostic phase. Close rates rose because buyers could verify collaboration before committing to a full retainer.',
    conversationExample: [
      { speaker: 'Buyer', text: 'I like the idea, it just feels like a big leap right now.' },
      { speaker: 'Rep', text: 'Totally fair. Out of budget, team time, implementation disruption, or getting buy-in internally, which one feels like the biggest risk to protect against?' },
      { speaker: 'Buyer', text: 'Mostly team time — my managers are already stretched thin.' },
    ],
    practicalExercise: {
      title: 'Diagnose all four risks',
      prompt: 'For your product or service, write one real safeguard that reduces financial, operational, time, and reputational risk respectively.',
      guidance: 'Only include safeguards you could genuinely deliver without overpromising.',
    },
    roleplayBrief: {
      buyerTypeId: 'risk_averse',
      scenario: 'A prospect stalls after seeing the investment amount because of rollout uncertainty.',
      objective: 'Identify the true dominant risk before discussing price concessions.',
      openingLine: 'It feels like a big commitment for us to take on right now.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Which four categories make up most B2B and high-ticket perceived risk?',
        options: [
          'Speed, brand, colour, location.',
          'Financial, operational, time, and reputational.',
          'Urgency, authority, price, discount.',
        ],
        correctIndex: 1,
        explanation: 'Understanding all four keeps you from defaulting to unnecessary discounting.',
      },
      {
        id: 'q2',
        question: 'What is a smarter alternative to cutting price when implementation risk is the real blocker?',
        options: [
          'Offer a bigger discount.',
          'Propose a phased rollout, pilot, or clear milestone check-in.',
          'Add more pressure to decide today.',
        ],
        correctIndex: 1,
        explanation: 'Lowering rollout exposure solves the actual concern while preserving value.',
      },
    ],
    assessmentCriteria: [
      'Separate financial objections from time, operational, and reputational risk.',
      'Suggest a proportionate, realistic safeguard tailored to the named risk.',
    ],
    commonMistakes: [
      'Assuming every hesitation is about money.',
      'Offering discounts before identifying the actual perceived risk.',
    ],
    resources: [
      { title: 'The Jolt Effect', author: 'Matthew Dixon & Ted McKenna', note: 'Research into indecision driven by fear of making a mistake.' },
    ],
  },
  {
    id: 'beg-buyer-hesitation',
    order: 8,
    tier: 'Beginner',
    title: 'Buyer hesitation',
    summary: 'Responding calmly to pauses, ambiguity, and "let me think about it."',
    estimatedMinutes: 10,
    skillFocus: 'Calm Composure',
    detailedExplanation: [
      'Buyer hesitation is normal, healthy, and informative. People pause before meaningful commitments to verify details, consult others, check cash flow, or protect themselves from regret. Treating hesitation as an enemy triggers defensive pushback.',
      'The most productive move when hesitation appears is to slow down slightly, acknowledge it neutrally, and invite clarity without demanding an immediate yes or no. Sometimes the healthiest outcome is scheduling a specific review date once a concrete question is answered.',
      'Remember: one pause or vague reply never proves a buyer is dishonest or uninterested. Stay curious and let them clarify what they need.',
    ],
    simpleExplanation:
      'Hesitation is just a buyer asking for clarity or safety—not a battle you need to win on the spot.',
    businessExample:
      'Instead of pushing for same-call signatures, a rep asked hesitant prospects to rate their comfort from 1–10 and name the one thing holding back a 9. Conversion rose while no-shows fell.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Let me sleep on it and get back to you next week.' },
      { speaker: 'Rep', text: 'No rush at all. Before we wrap up, what is the main question you will be weighing over the next few days so I can send the right detail rather than cluttering your inbox?' },
      { speaker: 'Buyer', text: 'Whether my team can realistically keep up with the weekly reviews.' },
    ],
    practicalExercise: {
      title: 'Respond neutrally to hesitation',
      prompt: 'Write two calm, respectful responses to "Let me talk it over with my partner and circle back."',
      guidance: 'One response should clarify what the partner will care about; the other should set a low-pressure follow-up step.',
    },
    roleplayBrief: {
      buyerTypeId: 'polite_delayer',
      scenario: 'A warm, polite prospect wants to think it over without naming a concrete reason.',
      objective: 'Keep rapport intact while gently inviting clarity on what still feels uncertain.',
      openingLine: 'This all sounds really great, I just need to think it over for a bit.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'What is usually the worst response to "I need to think about it"?',
        options: [
          'Asking neutrally what main question they will be weighing.',
          'Saying "What specifically is stopping you from paying today?" in a pressured tone.',
          'Agreeing on a clear date and sharing useful summary notes.',
        ],
        correctIndex: 1,
        explanation: 'Confrontational pressure increases defensiveness and ghosting.',
      },
      {
        id: 'q2',
        question: 'What does a single pause or delay reliably tell you?',
        options: [
          'The prospect is definitely dishonest.',
          'The prospect will never buy.',
          'Something is likely still unresolved, busy, or needs confirming — ask neutrally.',
        ],
        correctIndex: 2,
        explanation: 'Never over-interpret a single pause as certainty about intent or honesty.',
      },
    ],
    assessmentCriteria: [
      'Respond calmly to vague delays without urgency pressure.',
      'Uncover at least one concrete open question before agreeing on a next step.',
    ],
    commonMistakes: [
      'Taking hesitation personally or becoming sarcastic.',
      'Ending the call with "Okay, call me whenever" and zero clear next step.',
    ],
    resources: [
      { title: 'Never Split the Difference', author: 'Chris Voss', note: 'Tactical empathy and calibrated questioning for reducing tension.' },
    ],
  },
];
