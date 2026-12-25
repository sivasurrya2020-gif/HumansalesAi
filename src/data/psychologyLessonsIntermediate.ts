import { PsychologyLesson } from '../types/psychologyAcademy';

export const INTERMEDIATE_PSYCHOLOGY_LESSONS: PsychologyLesson[] = [
  {
    id: 'int-buyer-motivation',
    order: 9,
    tier: 'Intermediate',
    title: 'Buyer motivation',
    summary: 'Distinguishing approach goals (gain) from avoidance goals (relief and stability).',
    estimatedMinutes: 11,
    skillFocus: 'Motivation Discovery',
    detailedExplanation: [
      'Psychologists distinguish two broad motivational orientations: moving toward a positive gain (growth, recognition, new capability) and moving away from friction or loss (stress, risk, rework, embarrassment). Most real buyers carry a blend of both, often weighted unevenly.',
      'When your message speaks only to aggressive growth to a buyer whose primary concern is stabilizing chaos, the pitch feels disconnected. Conversely, focusing solely on pain reduction can bore an ambitious operator pursuing expansion.',
      'Listen closely to the verbs buyers choose ("stop losing," "protect," "avoid" vs. "scale," "launch," "unlock") and confirm your interpretation neutrally.',
    ],
    simpleExplanation:
      'Some buyers act to chase growth; others act to escape stress. Match your message to the one driving them right now.',
    businessExample:
      'A B2B recruiter noticed finance directors responded better to "avoiding bad-hire rework" while founders responded better to "shipping product roadmap milestones sooner."',
    conversationExample: [
      { speaker: 'Buyer', text: 'We just need to stop firefighting customer tickets every evening.' },
      { speaker: 'Rep', text: 'Sounds like breathing room and predictability matter more right now than chasing new features — is that fair?' },
      { speaker: 'Buyer', text: 'Exactly. I just want weekends back without worrying the queue exploded.' },
    ],
    practicalExercise: {
      title: 'Reframe for both motivations',
      prompt: 'Write one value statement for a product framed around moving away from friction, and one framed around moving toward upside.',
      guidance: 'Notice which words change while staying strictly honest.',
    },
    roleplayBrief: {
      buyerTypeId: 'overwhelmed_owner',
      scenario: 'A burned-out owner wants stability rather than dramatic scaling promises.',
      objective: 'Notice avoidance language and align your framing to predictability and relief.',
      openingLine: 'I honestly do not want aggressive growth plans right now — I just want fewer fires.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'A prospect says "I cannot afford another missed audit deadline." Which motivation cue appears here?',
        options: ['Avoidance of loss or risk.', 'Prestige seeking.', 'Pure curiosity.'],
        correctIndex: 0,
        explanation: 'Preventing a costly failure is an avoidance-oriented priority.',
      },
      {
        id: 'q2',
        question: 'How should you verify whether growth or stability matters more to a buyer?',
        options: ['Guess from their job title.', 'Reflect the phrase you heard and ask them to confirm.', 'Pitch both at maximum volume.'],
        correctIndex: 1,
        explanation: 'Reflecting and checking lets the buyer clarify accurately.',
      },
    ],
    assessmentCriteria: [
      'Spot approach vs. avoidance cues in transcript wording.',
      'Tailor value framing without assuming certainty.',
    ],
    commonMistakes: ['Pitching explosive growth to a buyer asking for calm stability.'],
    resources: [{ title: 'Drive', author: 'Daniel H. Pink', note: 'Research on autonomy, mastery, and purpose in human motivation.' }],
  },
  {
    id: 'int-buying-triggers',
    order: 10,
    tier: 'Intermediate',
    title: 'Buying triggers',
    summary: 'Recognizing the real-world events that shift a problem from "later" to "now."',
    estimatedMinutes: 10,
    skillFocus: 'Timing Intelligence',
    detailedExplanation: [
      'People rarely change comfortable habits without a triggering event. Triggers can be internal (new leadership, a missed quarterly goal, rapid hiring, a costly error) or external (regulation changes, market shifts, competitor moves, renewal windows).',
      'Knowing a buyer’s trigger separates genuine opportunities from casual research. It also prevents wasting a buyer’s time pitching urgency where no real catalyst exists.',
      'A gentle question such as "What changed recently that put this on your radar now?" reveals real context without interrogation.',
    ],
    simpleExplanation:
      'A buying trigger is the real moment that turns "we should fix that someday" into "let’s look at it this quarter."',
    businessExample:
      'An accounting platform segmented outreach around contract-renewal dates and recent headcount surges rather than generic cold blasts, tripling reply relevance.',
    conversationExample: [
      { speaker: 'Rep', text: 'You mentioned you have used the current system for three years — what prompted exploring alternatives this month?' },
      { speaker: 'Buyer', text: 'Our compliance auditor flagged manual approval logs, and the next review is in September.' },
    ],
    practicalExercise: {
      title: 'List five real triggers in your industry',
      prompt: 'Identify five concrete internal or external events that typically prompt prospects in your niche to evaluate change.',
      guidance: 'Pair each trigger with one respectful opening question.',
    },
    roleplayBrief: {
      buyerTypeId: 'busy_founder',
      scenario: 'A prospect is casually browsing options before explaining their real catalyst.',
      objective: 'Uncover what changed recently that made them look now.',
      openingLine: 'We are just gathering a few ideas for our systems this year.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Which of the following is a genuine buying trigger?',
        options: ['The rep’s end-of-month quota.', 'An upcoming compliance audit deadline.', 'A random Tuesday cold email.'],
        correctIndex: 1,
        explanation: 'Real triggers come from the buyer’s world, not the seller’s calendar.',
      },
      {
        id: 'q2',
        question: 'Why ask "Why now?" politely during discovery?',
        options: ['To test whether the conversation deserves both sides’ time.', 'To pressure an immediate sale.', 'To catch the buyer lying.'],
        correctIndex: 0,
        explanation: 'Understanding real catalysts clarifies priority and prevents misaligned follow-ups.',
      },
    ],
    assessmentCriteria: ['Identify real vs. seller-manufactured urgency.', 'Ask "why now" calmly without sounding confrontational.'],
    commonMistakes: ['Confusing seller quota deadlines with buyer buying triggers.'],
    resources: [{ title: 'Predictably Irrational', author: 'Dan Ariely', note: 'Context and timing effects on human choices.' }],
  },
  {
    id: 'int-decision-biases',
    order: 11,
    tier: 'Intermediate',
    title: 'Decision-making biases',
    summary: 'Spotting status-quo bias, confirmation bias, and availability bias ethically.',
    estimatedMinutes: 12,
    skillFocus: 'Cognitive Awareness',
    detailedExplanation: [
      'Mental shortcuts (heuristics) help busy people make thousands of decisions each day, yet they also distort complex evaluations. Status-quo bias makes the familiar option feel safer than change even when it costs more. Confirmation bias filters new data to match existing beliefs. Availability bias overweights recent vivid stories.',
      'Crucially, salespeople suffer from these biases too — assuming a prospect "loves it" because of one enthusiastic remark, or ignoring clear red flags in a deal.',
      'Ethical practitioners use awareness of biases to *improve* decision quality: offering balanced trade-offs, encouraging comparisons with doing nothing, and checking assumptions instead of exploiting blind spots.',
    ],
    simpleExplanation:
      'Shortcuts help busy brains move fast, yet can hide the real cost of staying put—for both buyers and sellers.',
    businessExample:
      'A logistics consultant helped buyers compare the exact cost of "keeping current freight routes" alongside switching, neutralizing status-quo bias transparently.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Staying on spreadsheets is clunky, at least we know how it works.' },
      { speaker: 'Rep', text: 'Familiarity is a real advantage. If you weigh keeping spreadsheets for another year against the cost of switching, what would need to stay true for staying put to feel like the smarter move?' },
    ],
    practicalExercise: {
      title: 'Audit your own bias',
      prompt: 'Describe one assumption you recently made about a prospect based on one comment, and list two alternative explanations.',
      guidance: 'Focus on humility and objective evidence.',
    },
    roleplayBrief: {
      buyerTypeId: 'risk_averse',
      scenario: 'A buyer prefers a flawed familiar tool strictly because switching feels unfamiliar.',
      objective: 'Respectfully compare the status quo against realistic change without criticizing their past choice.',
      openingLine: 'Look, our current setup is not ideal, we just know it inside out.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Preferring an inefficient familiar tool solely because change feels uncomfortable illustrates:',
        options: ['Status-quo bias.', 'Social proof.', 'Price anchoring.'],
        correctIndex: 0,
        explanation: 'Status-quo bias gives undue weight to the current baseline.',
      },
      {
        id: 'q2',
        question: 'How should ethical reps apply cognitive bias knowledge?',
        options: ['Hide downsides to exploit buyer blind spots.', 'Improve clarity and check both buyer and seller assumptions.', 'Rush decisions before buyers reflect.'],
        correctIndex: 1,
        explanation: 'Awareness should sharpen fair decision-making, not exploit people.',
      },
    ],
    assessmentCriteria: ['Name status-quo, confirmation, and availability bias accurately.', 'Avoid assuming bias solely explains a buyer’s caution.'],
    commonMistakes: ['Criticizing the buyer’s current system and triggering defensiveness.'],
    resources: [{ title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', note: 'Comprehensive research on heuristics and judgment biases.' }],
  },
  {
    id: 'int-loss-aversion',
    order: 12,
    tier: 'Intermediate',
    title: 'Loss aversion',
    summary: 'Why avoiding downside typically outweighs pursuing an equal upside.',
    estimatedMinutes: 10,
    skillFocus: 'Value Economics',
    detailedExplanation: [
      'Prospect theory shows that humans generally feel the sting of a loss more intensely than the pleasure of an equivalent gain. In sales, that cuts both ways: buyers weigh the pain of spending money and risking failure heavily against promised upside.',
      'To address loss aversion honestly, help buyers inspect two balanced numbers: the realistic cost of leaving the current problem unresolved, and the bounded downside of trying your solution.',
      'Never fabricate panic or fake impending catastrophe. Measured, verifiable reality outperforms fear tactics every time.',
    ],
    simpleExplanation:
      'People usually try harder not to lose £1,000 than to gain £1,000 — so show clearly what staying stuck costs and how downside is capped.',
    businessExample:
      'An ecommerce agency showed store owners their measured cart-abandonment leakage alongside a phased 60-day trial, reducing perceived downside honestly.',
    conversationExample: [
      { speaker: 'Buyer', text: 'I am hesitant to spend £4,000 on something new.' },
      { speaker: 'Rep', text: 'Makes total sense. What helps most here is putting two real numbers side by side: roughly what leaving those missed quotes unresolved costs over a quarter, and the smallest pilot scope that lets you verify results before committing more.' },
    ],
    practicalExercise: {
      title: 'Frame downside honestly',
      prompt: 'Write a calm 2-sentence explanation of the real cost of inaction in your offer, without using scare tactics.',
      guidance: 'Cite only metrics the buyer themselves can observe.',
    },
    roleplayBrief: {
      buyerTypeId: 'skeptical_analyst',
      scenario: 'A buyer fixates entirely on the upfront fee without comparing the cost of inaction.',
      objective: 'Help them evaluate both downside exposure and the cost of doing nothing calmly.',
      openingLine: 'Spending that upfront right now feels hard to justify.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'In prospect theory, why does spending money often feel heavier than an equal future gain?',
        options: ['Losses are felt more intensely than equivalent gains.', 'People ignore future savings completely.', 'Price is always too high.'],
        correctIndex: 0,
        explanation: 'Loss aversion explains why protecting downside is central to buyer comfort.',
      },
      {
        id: 'q2',
        question: 'What distinguishes ethical loss framing from fear-mongering?',
        options: ['Using bigger percentages.', 'Grounding cost of inaction strictly in verifiable buyer facts.', 'Adding countdown timers.'],
        correctIndex: 1,
        explanation: 'Honest trade-offs respect the buyer’s judgment.',
      },
    ],
    assessmentCriteria: ['Quantify realistic cost of inaction using buyer inputs.', 'Pair it with a bounded downside safeguard.'],
    commonMistakes: ['Exaggerating doom scenarios to scare hesitant buyers.'],
    resources: [{ title: 'Prospect Theory (1979)', author: 'Daniel Kahneman & Amos Tversky', note: 'Original behavioural economics paper on loss aversion.' }],
  },
  {
    id: 'int-anchoring',
    order: 13,
    tier: 'Intermediate',
    title: 'Anchoring',
    summary: 'How initial reference points shape how fair and proportionate price feels.',
    estimatedMinutes: 10,
    skillFocus: 'Pricing Clarity',
    detailedExplanation: [
      'Humans rarely assess value in a vacuum; they compare every figure against an initial reference point (an anchor). In commercial discussions, natural anchors include the cost of hiring someone full-time, the cost of the unresolved problem, or alternative vendor categories.',
      'Unanchored pricing feels arbitrary. Transparently anchoring against relevant real-world alternatives helps buyers judge fairly whether an investment makes economic sense.',
      'Avoid gimmicky fake inflated prices ("Normally £20,000, today £1,997!"). Experienced buyers see through artificial anchors immediately and lose trust.',
    ],
    simpleExplanation:
      'People decide whether a price is fair by comparing it to something real—like the cost of hiring, doing nothing, or an alternative.',
    businessExample:
      'An outbound agency framed its £3k/month service accurately beside the fully loaded salary, tools, and ramp time of a dedicated SDR hire before quoting.',
    conversationExample: [
      { speaker: 'Rep', text: 'Before sharing our fee, you mentioned hiring internally would run roughly £45k plus onboarding. Our managed team is £2.5k monthly with no recruitment lock-in — how does that compare in your planning?' },
    ],
    practicalExercise: {
      title: 'Create three honest anchors',
      prompt: 'List three real, verifiable benchmarks buyers in your market already understand when evaluating your fee.',
      guidance: 'Avoid fake "crossed-out list prices."',
    },
    roleplayBrief: {
      buyerTypeId: 'price_focused',
      scenario: 'A prospect compares your solution unfairly to a low-cost DIY tool.',
      objective: 'Reset the comparison fairly around scope, time saved, and real alternatives.',
      openingLine: 'Why would I pay you when I can buy a £29 app to do this?',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Which anchor builds credibility with a savvy buyer?',
        options: ['A fake inflated "regular price" crossed out.', 'A real alternative cost such as hiring internally or outsourcing scope.', 'Refusing to mention any price until contract signing.'],
        correctIndex: 1,
        explanation: 'Real comparative benchmarks support fair economic reasoning.',
      },
      {
        id: 'q2',
        question: 'Why do gimmick anchors often backfire?',
        options: ['They make buyers question honesty across your entire proposal.', 'They are illegal in every country.', 'They always seem too cheap.'],
        correctIndex: 0,
        explanation: 'Artificial inflated prices signal sales tricks to informed buyers.',
      },
    ],
    assessmentCriteria: ['Use realistic market comparisons prior to quoting.', 'Avoid inflated or deceptive reference prices.'],
    commonMistakes: ['Dropping a number without context, or using fake "worth £50k" claims.'],
    resources: [{ title: 'Influence', author: 'Robert Cialdini', note: 'Chapter on perceptual contrast and ethical framing.' }],
  },
  {
    id: 'int-social-proof',
    order: 14,
    tier: 'Intermediate',
    title: 'Social proof',
    summary: 'Using relevant peer evidence honestly instead of generic trophy walls.',
    estimatedMinutes: 9,
    skillFocus: 'Evidence Storytelling',
    detailedExplanation: [
      'When uncertain, buyers look at what credible peers facing similar constraints decided and experienced. Relevance beats fame: a small local clinic cares far more about another clinic’s realistic outcome than a logo of a multinational conglomerate.',
      'Honest social proof also mentions starting conditions and effort required—not just polished end metrics. That makes the outcome feel achievable and credible.',
      'Never invent, exaggerate, or generalize testimonials beyond what actually happened.',
    ],
    simpleExplanation:
      'Stories about people just like your buyer matter way more than flashy unrelated logos.',
    businessExample:
      'A bookkeeping firm replaced a homepage logo slider with three short peer examples matched by company size, tool stack, and starting mess.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Has this worked for small teams like ours, or mainly big companies?' },
      { speaker: 'Rep', text: 'Fair question. A six-person consultancy with a similar setup switched last quarter — it took them three weeks to migrate, and after that their monthly close dropped from five days to two.' },
    ],
    practicalExercise: {
      title: 'Structure a relevant proof story',
      prompt: 'Outline one honest 4-line peer story: similar starting situation, main hesitation, realistic effort/timeline, and measured outcome.',
      guidance: 'Keep it grounded and verifiable.',
    },
    roleplayBrief: {
      buyerTypeId: 'skeptical_analyst',
      scenario: 'A prospect doubts your case studies apply to their smaller team.',
      objective: 'Share relevant peer context including starting hurdles and realistic timeline.',
      openingLine: 'Those enterprise case studies look nice, but we only have eight people.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'What makes a case study feel believable to a hesitant buyer?',
        options: ['Only showing the largest possible percentage gain.', 'Matching the buyer’s context and mentioning realistic effort and timeline.', 'Claiming zero risk and instant perfection.'],
        correctIndex: 1,
        explanation: 'Similarity and realism turn proof into trust.',
      },
      {
        id: 'q2',
        question: 'What should you never do with customer proof?',
        options: ['Mention starting challenges.', 'Generalize outliers as guaranteed typical results.', 'Use plain language.'],
        correctIndex: 1,
        explanation: 'Presenting outliers as typical destroys credibility.',
      },
    ],
    assessmentCriteria: ['Match proof to buyer size/context.', 'Include starting friction and honest timeline.'],
    commonMistakes: ['Name-dropping huge brands that make smaller prospects feel out of place.'],
    resources: [{ title: 'Influence', author: 'Robert Cialdini', note: 'Empirical overview of similarity-based social proof.' }],
  },
  {
    id: 'int-authority',
    order: 15,
    tier: 'Intermediate',
    title: 'Authority',
    summary: 'Earning quiet domain authority through clarity, insight, and composure.',
    estimatedMinutes: 9,
    skillFocus: 'Executive Presence',
    detailedExplanation: [
      'True authority in sales is not loud bragging or dominating airtime. It shows up as calm domain clarity: asking sharp questions, spotting trade-offs the buyer missed, explaining complex topics simply, and respecting boundaries.',
      'Buyers quickly distinguish borrowed hype ("we are #1!") from earned authority (calm, accurate diagnosis). A rep who pauses thoughtfully before answering projects far more confidence than one who rushes to fill silence.',
    ],
    simpleExplanation:
      'People respect calm experts who simplify hard decisions—not people who brag about being number one.',
    businessExample:
      'A cybersecurity advisor earned executive trust by drawing a clear 3-box risk map in plain English instead of burying the board in acronyms.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Should we move everything over at once to save time?' },
      { speaker: 'Rep', text: 'I would actually advise against a full cutover on day one. Doing billing first gives you a clean proof point in two weeks without risking active client accounts.' },
    ],
    practicalExercise: {
      title: 'Simplify one jargon-heavy concept',
      prompt: 'Take one technical aspect of what you sell and explain it in two plain-English sentences a busy non-specialist would immediately grasp.',
      guidance: 'Avoid buzzwords and acronyms.',
    },
    roleplayBrief: {
      buyerTypeId: 'direct_executive',
      scenario: 'A sharp executive challenges your recommendation directly.',
      objective: 'Hold calm, grounded composure and explain the trade-off simply without defensiveness.',
      openingLine: 'Why would I do it your way instead of launching everything next Monday?',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Which behaviour signals calm professional authority most clearly?',
        options: ['Talking faster to show energy.', 'Advising against a risky shortcut with clear reasoning.', 'Dismissing competitor names aggressively.'],
        correctIndex: 1,
        explanation: 'Balanced judgment demonstrates real expertise and care for the client.',
      },
      {
        id: 'q2',
        question: 'What undermines executive credibility quickly?',
        options: ['Using plain English.', 'Overusing jargon and defensive excuses.', 'Asking clarifying questions.'],
        correctIndex: 1,
        explanation: 'Clarity communicates mastery; jargon often masks uncertainty.',
      },
    ],
    assessmentCriteria: ['Explain complex trade-offs in plain language.', 'Maintain composure when challenged.'],
    commonMistakes: ['Confusing dominance or interrupting with authority.'],
    resources: [{ title: 'The Challenger Sale', author: 'Matthew Dixon & Brent Adamson', note: 'How insight-led teaching builds peer-level authority.' }],
  },
  {
    id: 'int-perceived-value',
    order: 16,
    tier: 'Intermediate',
    title: 'Perceived value',
    summary: 'How outcome likelihood, clarity, speed, and effort shape what feels worthwhile.',
    estimatedMinutes: 11,
    skillFocus: 'Value Architecture',
    detailedExplanation: [
      'Two offers with identical deliverables can feel wildly different in value. Perceived value rises when the buyer sees a meaningful outcome, believes it is genuinely achievable for *them*, understands how quickly useful progress starts, and sees lower personal effort and friction.',
      'Lowering price is rarely the highest-leverage lever. Clarifying onboarding support, removing unnecessary busywork, and setting realistic early milestones often increase perceived value far more cleanly.',
    ],
    simpleExplanation:
      'Value feels higher when the result matters, feels realistic, starts sooner, and demands less painful effort from the buyer.',
    businessExample:
      'A B2B software vendor added a guided 45-minute setup session instead of dropping prices, immediately increasing trial-to-paid conversions by removing setup friction.',
    conversationExample: [
      { speaker: 'Buyer', text: 'Your software looks strong, I just worry nobody on my team will set it up properly.' },
      { speaker: 'Rep', text: 'That is the exact hurdle we designed onboarding around. We handle the initial template migration with you in two short calls so your team opens a working workspace on day three.' },
    ],
    practicalExercise: {
      title: 'Reduce buyer effort',
      prompt: 'Identify the single hardest or most time-consuming step a new customer must do after buying from you, and design one realistic way to make it simpler.',
      guidance: 'Check that your idea is sustainable for your team.',
    },
    roleplayBrief: {
      buyerTypeId: 'overwhelmed_owner',
      scenario: 'A buyer values the outcome yet worries the implementation effort will overwhelm their team.',
      objective: 'Address effort and time-to-first-value honestly.',
      openingLine: 'This looks useful, I just do not have the bandwidth to learn another complex platform.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'Besides price, which factor strongly boosts perceived value?',
        options: ['Making onboarding clearer and reducing buyer effort.', 'Sending longer slide decks.', 'Adding more complex jargon.'],
        correctIndex: 0,
        explanation: 'Lower friction and realistic achievability directly increase perceived worth.',
      },
      {
        id: 'q2',
        question: 'Why do unrealistic "instant results" claims lower perceived value for serious buyers?',
        options: ['They lower perceived likelihood and credibility.', 'Buyers dislike fast results.', 'They raise tax rates.'],
        correctIndex: 0,
        explanation: 'If a promise sounds too good to be true, buyers discount it completely.',
      },
    ],
    assessmentCriteria: ['Improve value framing using effort, realism, and milestones—not hype.'],
    commonMistakes: ['Piling on bloated bonus lists instead of reducing friction.'],
    resources: [{ title: 'Pricing with Confidence', author: 'Reed Holden & Mark Burton', note: 'Practical commercial value-based pricing mechanics.' }],
  },
  {
    id: 'int-fear-wrong-decision',
    order: 17,
    tier: 'Intermediate',
    title: 'Fear of making the wrong decision',
    summary: 'Understanding FOBO (Fear of Messing Up) — the hidden driver of "no decision."',
    estimatedMinutes: 11,
    skillFocus: 'Indecision Coaching',
    detailedExplanation: [
      'Research across tens of thousands of recorded B2B calls found that roughly half of stalled deals are not lost to competitors—they are lost to indecision. Buyers fear committing to the wrong vendor, overlooking a better option, or failing after sticking their neck out.',
      'Adding urgency pressure actually *worsens* fear of making a mistake. What unlocks movement is calm guidance: narrowing overwhelming choices, providing honest recommendations, clarifying what could go wrong and how it is handled, and proposing bounded next steps.',
    ],
    simpleExplanation:
      'Most stalled deals are not "no, I prefer a competitor"—they are "I am scared of picking wrong and regretting it."',
    businessExample:
      'Instead of presenting 4 feature tiers, an enterprise team recommended 1 clear best-fit scope plus a documented rollback plan. Indecision stalls dropped noticeably.',
    conversationExample: [
      { speaker: 'Buyer', text: 'I keep bouncing between Option A, Option B, and just waiting until next quarter.' },
      { speaker: 'Rep', text: 'Totally understandable when all three seem close. Based on what you shared about needing simplicity first, Option A fits cleanly and lets you review performance at day 30 before expanding. Would it help to walk through what could go wrong and how we handle it?' },
    ],
    practicalExercise: {
      title: 'Recommend calmly',
      prompt: 'Write a short, transparent recommendation comparing two options for a hesitant buyer, including one honest trade-off.',
      guidance: 'Focus on helping them feel safe making a well-informed decision.',
    },
    roleplayBrief: {
      buyerTypeId: 'polite_delayer',
      scenario: 'A buyer is stuck comparing endless options and defaulting to waiting.',
      objective: 'Help simplify the choice and transparently discuss safety nets rather than pushing.',
      openingLine: 'We have three quotes sitting here and I am worried about picking the wrong one.',
    },
    quiz: [
      {
        id: 'q1',
        question: 'What often causes a deal to stall in "no decision" even when the buyer likes your product?',
        options: ['Fear of making a costly or embarrassing mistake.', 'Lack of glossy PDF brochures.', 'Not receiving enough follow-up emails.'],
        correctIndex: 0,
        explanation: 'Indecision is frequently driven by fear of error rather than lack of interest.',
      },
      {
        id: 'q2',
        question: 'What helps a buyer overcome fear of choosing wrong?',
        options: ['Scarcity countdowns.', 'A clear recommendation, honest trade-offs, and bounded risk protections.', 'More feature options to compare.'],
        correctIndex: 1,
        explanation: 'Clarity and safety lower decision anxiety.',
      },
    ],
    assessmentCriteria: ['Address fear of error directly without aggressive urgency.', 'Narrow choices down to one honest recommendation.'],
    commonMistakes: ['Responding to indecision with daily "just checking in" emails or louder discounts.'],
    resources: [{ title: 'The Jolt Effect', author: 'Matthew Dixon & Ted McKenna', note: 'Empirical framework for resolving buyer indecision.' }],
  },
  {
    id: 'int-decision-fatigue',
    order: 18,
    tier: 'Intermediate',
    title: 'Decision fatigue',
    summary: 'Reducing cognitive overload with crisp structure, fewer options, and clear next steps.',
    estimatedMinutes: 9,
    skillFocus: 'Clarity & Structure',
    detailedExplanation: [
      'Every unanswered question, confusing pricing matrix, and 14-item feature toggle drains mental energy. When overwhelmed, people default to the easiest action available: postponing the decision.',
      'High-performing reps act like editors. They present one clear recommendation with at most two sensible comparisons, summarize decisions in three concise bullets, and end every meeting with one small, unmistakable next step.',
    ],
    simpleExplanation:
      'Too many options make busy brains shut down and say "later." Keep choices simple and next steps small.',
    businessExample:
      'A SaaS sales team cut its proposal from 18 pages and 5 plans down to 3 crisp pages and 2 recommended scopes. Average sales cycle length shortened noticeably.',
    conversationExample: [
      { speaker: 'Rep', text: 'Rather than sending five different pricing permutations, I put together the core rollout that matches what we discussed plus one optional add-on if you decide you want analytics later.' },
      { speaker: 'Buyer', text: 'Thank you — that is far easier to share with my co-founder.' },
    ],
    practicalExercise: {
      title: 'Edit down a bloated follow-up',
      prompt: 'Rewrite a messy follow-up email containing 5 links, 4 attachments, and 3 asks into a clear 5-line recap with ONE clear next step.',
      guidance: 'Check readability on a phone screen.',
    },
    roleplayBrief: {
      buyerTypeId: 'busy_founder',
      scenario: 'A distracted founder sounds mentally drained and asks you to "just tell me the bottom line."',
      objective: 'Deliver a calm, structured 3-point summary and propose one easy next step.',
      openingLine: 'I have been on six calls today — can you give me the short version?',
    },
    quiz: [
      {
        id: 'q1',
        question: 'When a buyer feels overwhelmed by options, what is the most common outcome?',
        options: ['They immediately buy the highest tier.', 'They postpone the decision.', 'They read every footnote carefully.'],
        correctIndex: 1,
        explanation: 'Postponing is the brain’s default relief valve under cognitive overload.',
      },
      {
        id: 'q2',
        question: 'How many clear options usually balance autonomy with low fatigue?',
        options: ['One clear recommendation, optionally paired with one sensible comparison.', 'Seven customizable tiers.', 'Twelve spreadsheets of permutations.'],
        correctIndex: 0,
        explanation: 'Thoughtful curation helps busy decision-makers act confidently.',
      },
    ],
    assessmentCriteria: ['Replace sprawling proposals with concise, phone-friendly recaps and one next step.'],
    commonMistakes: ['Dumping every resource, video, and pricing tier into one follow-up email.'],
    resources: [{ title: 'The Paradox of Choice', author: 'Barry Schwartz', note: 'Research on how excessive choice reduces satisfaction and stalls action.' }],
  },
];
