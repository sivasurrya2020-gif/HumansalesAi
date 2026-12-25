import { AdaptiveRoleplayScenario, NegotiationLesson } from '../types/phase2Mastery';

export const NEGOTIATION_LESSONS: NegotiationLesson[] = [
  {
    id: 'neg-foundations',
    order: 1,
    tier: 'Beginner',
    title: 'Negotiation foundations',
    summary:
      'Effective negotiation is collaborative problem-solving around fit, risk, scope, and timing — not winning an argument.',
    keyConcepts: [
      'Separate the relationship from the commercial issue so you stay calm while staying firm.',
      'Only negotiate with a buyer who genuinely sees value; discounting before value feels cheap.',
      'Silence after stating terms gives the other party space to think honestly.',
    ],
    realExample:
      'Instead of defending your rate defensively, ask: "What part of the scope feels misaligned with the investment right now?"',
    doThis: [
      'Stay curious and composed under tension.',
      'Summarize shared goals before debating terms.',
    ],
    avoidThis: [
      'Treating every pushback as a personal challenge.',
      'Offering price cuts before asking a single clarifying question.',
    ],
  },
  {
    id: 'neg-interests-positions',
    order: 2,
    tier: 'Beginner',
    title: 'Interests versus positions',
    summary:
      'A position is what someone demands ("Take 25% off"); an interest is why they need it (cash-flow timing, risk protection, budget cap).',
    keyConcepts: [
      'Two parties with conflicting positions often have compatible underlying interests.',
      'Ask "What would that solve for you?" to uncover the interest beneath a rigid demand.',
      'Flexible payment timing or phased rollout often resolves budget interests without touching margin.',
    ],
    realExample:
      'Buyer asks for 30% off. Asking why reveals they have Q1 cash constraints — a phased start preserves total contract value.',
    doThis: [
      'Explore the motive behind every demand.',
      'Offer two or three structured options that address the underlying interest.',
    ],
    avoidThis: [
      'Debating their position head-on ("No, we cannot do 30%").',
      'Assuming every discount request is purely about total price.',
    ],
  },
  {
    id: 'neg-preparation',
    order: 3,
    tier: 'Beginner',
    title: 'Preparation',
    summary:
      'Most margin is protected before the call begins by defining your floor, tradables, and likely buyer constraints.',
    keyConcepts: [
      'Write down non-negotiables (legal, core margin, ethical limits) before entering the call.',
      'List low-cost, high-value tradables (onboarding timing, workshop seat, phased billing).',
      'Anticipate the buyer’s top three alternatives and internal approval hurdles.',
    ],
    realExample:
      'Before a renewal call, mapping a 12-month vs 24-month option and optional training seats prevents panicked ad-hoc concessions.',
    doThis: [
      'Define your walk-away point calmly in advance.',
      'Prepare questions to test assumptions rather than assumptions alone.',
    ],
    avoidThis: [
      'Improvising pricing rules live on a stressful call.',
      'Entering negotiation without knowing your true cost of delivery.',
    ],
  },
  {
    id: 'neg-batna',
    order: 4,
    tier: 'Beginner',
    title: 'BATNA (Best Alternative to a Negotiated Agreement)',
    summary:
      'Your real calm comes from knowing your realistic fallback if no deal happens — and honestly estimating the buyer’s fallback.',
    keyConcepts: [
      'A weak BATNA invites over-conceding; cultivating healthy pipeline strengthens calm composure.',
      'Never bluff about fake competing buyers or fake deadlines.',
      'Help the buyer compare your offer fairly against their true alternative — including doing nothing.',
    ],
    realExample:
      'If a prospect asks for an unsustainable discount, calmly accepting "it might be better to stay with your current approach for now" protects dignity.',
    doThis: [
      'Strengthen real pipeline so walking away stays emotionally easy.',
      'Evaluate the buyer’s real status-quo cost objectively.',
    ],
    avoidThis: [
      'Inventing fake rival offers to manufacture urgency.',
      'Chasing an unprofitable deal out of sunk-cost bias.',
    ],
  },
  {
    id: 'neg-zopa',
    order: 5,
    tier: 'Intermediate',
    title: 'ZOPA (Zone of Possible Agreement)',
    summary:
      'ZOPA is the overlap between the lowest terms you can accept and the highest terms the buyer is willing to pay.',
    keyConcepts: [
      'If no overlap exists, adjusting scope — not forcing pressure — is the respectful move.',
      'Explore non-price variables (duration, volume, payment terms) to widen the ZOPA.',
      'Recognize early when a buyer is outside your feasible range so neither side wastes weeks.',
    ],
    realExample:
      'A client with £6k cannot buy a £15k full rollout — scoping a £6k pilot creates an honest ZOPA without cheapening the core package.',
    doThis: [
      'Test scope flexibility before cutting unit value.',
      'Confirm constraints transparently to spot overlap early.',
    ],
    avoidThis: [
      'Assuming a ZOPA exists just because someone likes the demo.',
      'Slashing quality silently just to fit a tiny budget.',
    ],
  },
  {
    id: 'neg-anchoring',
    order: 6,
    tier: 'Intermediate',
    title: 'Anchoring',
    summary:
      'The first well-justified number sets the reference frame — anchor ethically to real outcomes and comparable investment, never arbitrary inflated numbers.',
    keyConcepts: [
      'Always anchor after establishing value and cost of the problem.',
      'Show a clear, honest breakdown of what the investment covers.',
      'Do not play fake "crossed-out MSRP" games; buyers spot inflated anchors immediately.',
    ],
    realExample:
      'Presenting a comprehensive annual plan alongside a focused core plan gives clean, transparent context without tricks.',
    doThis: [
      'Pair every price anchor with plain-language scope and logic.',
      'State the number evenly and pause without apologising.',
    ],
    avoidThis: [
      'Using fake original prices or deceptive countdown offers.',
      'Anchoring too early before discovery is complete.',
    ],
  },
  {
    id: 'neg-value-based',
    order: 7,
    tier: 'Intermediate',
    title: 'Value-based negotiation',
    summary:
      'Anchor commercial terms to the practical problem solved and risks reduced — not simply hours, features, or competitor minimums.',
    keyConcepts: [
      'Tie every key investment item to a priority the buyer explicitly stated.',
      'Compare cost against the buyer’s own estimates of delay, rework, or risk.',
      'Differentiate thoughtfully on implementation safety and outcomes rather than discounting to match bare-bones vendors.',
    ],
    realExample:
      'When asked to match a cheaper tool, ask calmly which support or onboarding pieces they are comfortable handling internally.',
    doThis: [
      'Use the buyer’s own numbers and priorities, never fabricated ROI multipliers.',
      'Be honest about where a cheaper alternative genuinely suffices.',
    ],
    avoidThis: [
      'Reciting generic feature lists when asked why it costs more.',
      'Guaranteeing unrealistic payback periods.',
    ],
  },
  {
    id: 'neg-pricing-conversations',
    order: 8,
    tier: 'Intermediate',
    title: 'Pricing conversations',
    summary:
      'Confidence and simplicity in stating pricing reduce anxiety on both sides far more than elaborate buildup.',
    keyConcepts: [
      'Give clear range guidance early if a buyer asks respectfully, rather than hiding pricing behind hoops.',
      'Deliver the figure cleanly, then stop talking and listen to their honest reaction.',
      'Watch tone: apologetic hesitation signals you doubt your own value.',
    ],
    realExample:
      '"For the 12-week rollout with weekly team coaching, the investment is £9,500. How does that sit with what you had in mind?"',
    doThis: [
      'State pricing plainly in one calm sentence.',
      'Invite honest feedback immediately afterward.',
    ],
    avoidThis: [
      'Over-explaining or offering a discount before they even respond.',
      'Hiding mandatory fees until the final contract.',
    ],
  },
  {
    id: 'neg-discount-requests',
    order: 9,
    tier: 'Intermediate',
    title: 'Discount requests',
    summary:
      'Pause before reacting to any discount request — test whether it reflects real budget limits, testing behavior, or perceived value gaps.',
    keyConcepts: [
      'Acknowledge calmly without sounding offended or eager to fold.',
      'Ask: "If we set price aside for a second, are you confident this solves the core problem?"',
      'Never grant unilateral discounts; always trade scope, term length, or timing transparently.',
    ],
    realExample:
      'Buyer asks "Can you knock 20% off?" → "Let’s check if we are aligned on scope first — if we trim the optional coaching workshops, we can bring it closer to your range."',
    doThis: [
      'Isolate whether price is the real blocker before proposing options.',
      'Protect pricing fairness for existing clients.',
    ],
    avoidThis: [
      'Saying "I’ll ask my manager" as fake theatre when you control pricing.',
      'Cutting price twice in a row with no change in commitment.',
    ],
  },
  {
    id: 'neg-budget-objections',
    order: 10,
    tier: 'Intermediate',
    title: 'Budget objections',
    summary:
      'Separate genuine cash-flow limits from unapproved priority before suggesting smaller scope or payment structures.',
    keyConcepts: [
      'Ask respectfully: "Is this a timing issue with cash flow, or is the total ROI case not clear enough yet?"',
      'Offer a smaller starter phase when a buyer truly has a capped budget and clear need.',
      'Accept "not right now" cleanly if financing it would put a buyer under harmful stress.',
    ],
    realExample:
      'Splitting onboarding into Phase 1 (core workflows) now and Phase 2 next quarter keeps quality intact and respects real cash flow.',
    doThis: [
      'Co-design smaller workable scope rather than slashing quality.',
      'Respect ethical limits — never push someone into unsafe debt.',
    ],
    avoidThis: [
      'Shaming someone with "If you valued growth you’d find the money."',
      'Ignoring real cash-flow reality.',
    ],
  },
  {
    id: 'neg-conditional-concessions',
    order: 11,
    tier: 'Advanced',
    title: 'Conditional concessions ("If / Then")',
    summary:
      'Every meaningful give should be paired with a clear, fair, mutual give so concessions feel structured rather than arbitrary.',
    keyConcepts: [
      'Frame trades cleanly: "If you are comfortable with an annual agreement, we can include onboarding at no extra fee."',
      'Decrease concession size over time to signal approaching firm limits honestly.',
      'Keep trades transparent — no surprise clawbacks later.',
    ],
    realExample:
      'Instead of giving free training just to keep momentum, pair it with confirming implementation owners and a mutually agreed kickoff date.',
    doThis: [
      'State the give and the get in one calm sentence.',
      'Use non-cash tradables (terms, seats, timing) before margin.',
    ],
    avoidThis: [
      'Giving away value upfront hoping reciprocity forces a signature.',
      'Making hidden promises you cannot operationally deliver.',
    ],
  },
  {
    id: 'neg-multi-party',
    order: 12,
    tier: 'Advanced',
    title: 'Multi-party negotiation',
    summary:
      'When Finance, Operations, Legal, and Leadership are involved, each stakeholder negotiates a different risk.',
    keyConcepts: [
      'Map each stakeholder’s personal success metric and top concern.',
      'Equip your internal advocate with concise, honest summary memos rather than hoping they pitch perfectly.',
      'Avoid pitting stakeholders against each other; build shared visibility.',
    ],
    realExample:
      'Finance checks payback risk, Ops checks rollout workload, Legal checks liability caps — tailor concise answers for each.',
    doThis: [
      'Ask directly whose sign-off matters and what usually worries them.',
      'Keep messages consistent across every stakeholder.',
    ],
    avoidThis: [
      'Promising one thing privately to a champion and putting something else in legal terms.',
      'Ignoring end-users until after signature.',
    ],
  },
  {
    id: 'neg-enterprise',
    order: 13,
    tier: 'Advanced',
    title: 'Enterprise negotiation',
    summary:
      'Enterprise procurement rewards discipline, clean documentation, calm patience, and respect for formal processes.',
    keyConcepts: [
      'Expect structured requests around SLAs, security, data handling, and payment cycles (e.g., Net 60).',
      'Never sign vague commitments or security claims you have not verified with engineering.',
      'Trade payment speed, multi-year terms, or case-study consent transparently where appropriate.',
    ],
    realExample:
      'If procurement requests Net 90 and a 12% discount, offer standard Net 30 with modest term-based savings or Net 60 at list price.',
    doThis: [
      'Track every redline in a clean single summary sheet.',
      'Partner constructively with procurement — it is their job to test terms.',
    ],
    avoidThis: [
      'Using consumer-style urgency tactics with enterprise legal teams.',
      'Over-promising unbuilt roadmap features to close quarter-end.',
    ],
  },
  {
    id: 'neg-deal-rescue',
    order: 14,
    tier: 'Expert',
    title: 'Deal rescue',
    summary:
      'Stalled deals usually reflect unspoken doubt, changing priorities, or lost internal sponsorship — not simply forgetting to reply.',
    keyConcepts: [
      'Lower pressure immediately so the buyer feels safe telling the truth.',
      'Name the pause neutrally and ask whether priorities shifted, concerns arose, or timing slipped.',
      'Never spam "just bumping this up!" messages.',
    ],
    realExample:
      '"It has been quiet since the proposal went over — totally fine if priorities shifted. Should we pause this, or is there a specific question sitting open?"',
    doThis: [
      'Give the buyer explicit permission to say no.',
      'Diagnose what changed since the last enthusiastic call.',
    ],
    avoidThis: [
      'Sending guilt-heavy check-ins or fake expiring quotes.',
      'Assuming silence means "send more features".',
    ],
  },
  {
    id: 'neg-deadlock',
    order: 15,
    tier: 'Expert',
    title: 'Deadlock resolution',
    summary:
      'When both sides stop moving on one clause or number, step back from that issue and redesign the frame collaboratively.',
    keyConcepts: [
      'Park the stuck item temporarily and confirm everything both sides already agree on.',
      'Introduce new neutral options: pilot period, milestone billing, shared success review, or narrowed scope.',
      'Use objective external benchmarks rather than power battles.',
    ],
    realExample:
      'Deadlocked on an annual lock-in: propose a 90-day scoped pilot with clearly written opt-out criteria and standard renewal pricing.',
    doThis: [
      'Summarize common ground visibly to lower defensive heat.',
      'Offer a clean short-term test that reduces mutual risk.',
    ],
    avoidThis: [
      'Issuing ultimatums you are unwilling to follow through on.',
      'Repeating the exact same argument louder.',
    ],
  },
  {
    id: 'neg-no-discounts',
    order: 16,
    tier: 'Expert',
    title: 'Negotiating without unnecessary discounts',
    summary:
      'Preserve trust and margin by trading clarity, phased value, risk-reduction structures, and terms instead of slicing rates.',
    keyConcepts: [
      'Non-price levers include start date, milestone billing, training depth, contract length, and advisory check-ins.',
      'Be ready to explain calmly why your fee supports the exact quality of delivery they are hiring you for.',
      'Fair consistent pricing builds long-term reputation and renewals.',
    ],
    realExample:
      '"I can’t reduce the core fee because that funds dedicated weekly coaching, though we can split it across three monthly milestones to ease cash flow."',
    doThis: [
      'Hold calm conviction in fair pricing.',
      'Offer structured options that protect both client outcomes and team sustainability.',
    ],
    avoidThis: [
      'Dropping price instantly when challenged once.',
      'Compensating for lost margin by cutting delivery quality.',
    ],
  },
];

export const NEGOTIATION_SCENARIOS: AdaptiveRoleplayScenario[] = [
  {
    id: 'neg-sc-discount',
    kind: 'negotiation',
    title: 'Aggressive 25% discount demand',
    tier: 'Beginner',
    industry: 'B2B SaaS Advisory',
    buyerName: 'Claire Bennett',
    buyerRole: 'Director of Operations',
    motivationLabel: 'Internal CFO scrutiny + testing flexibility',
    hiddenMotivation:
      'Claire actually has budget for £12,000, though her CFO told her to ask every vendor for 25% off. She respects calm composure and conditional scope/term trade-offs — and loses respect fast if you cave immediately.',
    context: '12-month sales enablement & coaching program quoted after a strong discovery call.',
    listedPrice: '£12,000 / year',
    openingLine:
      'We like the program, genuinely. That said, I need you at £9,000 to get this signed this week — otherwise I have to look at cheaper options.',
    goal: 'Protect margin by exploring the interest behind the request and using value + conditional non-price trade-offs.',
    adaptRules:
      'Push firmly on price first. Respect calm questions and structured If/Then options (e.g., phased start, billing terms, trimmed add-ons). Lose trust if the rep instantly slashes price, invents fake scarcity, or gets defensive.',
    starterHints: [
      'Ask neutrally what is driving the £9,000 target before quoting any adjustment.',
      'Isolate whether confidence in the scope is already there.',
      'Trade term length or scope rather than giving an unconditional discount.',
    ],
  },
  {
    id: 'neg-sc-budget',
    kind: 'negotiation',
    title: 'Genuine bootstrapped cash-flow cap',
    tier: 'Intermediate',
    industry: 'Independent Coaching Firm',
    buyerName: 'David Park',
    buyerRole: 'Founder',
    motivationLabel: 'Authentic cash-flow limit',
    hiddenMotivation:
      'David genuinely only has £3,000 available right now without putting payroll under strain. He values honesty, phased scope, or being told plainly to wait if full scope is too much.',
    context: 'Full 6-month growth advisory engagement.',
    listedPrice: '£8,000 total',
    openingLine:
      'I really believe this would help us, I just honestly only have £3,000 liquid right now. Is there any way we can make this work without stretching payroll?',
    goal: 'Navigate real budget constraints ethically — explore phased pilot or milestone fit without pressuring unsafe debt.',
    adaptRules:
      'Stay sincere and slightly stressed about payroll. Warm up strongly when the rep respects safety limits and proposes realistic smaller scope or waiting. Drop trust immediately if pressured into credit cards/debt or guilted.',
    starterHints: [
      'Acknowledge protecting payroll as completely sensible.',
      'Explore a smaller Phase 1 pilot or honest timing pause.',
    ],
  },
  {
    id: 'neg-sc-enterprise',
    kind: 'negotiation',
    title: 'Enterprise procurement & Net 90 terms',
    tier: 'Advanced',
    industry: 'Enterprise Software',
    buyerName: 'Nadia Al-Mansoor',
    buyerRole: 'Senior Procurement Lead',
    motivationLabel: 'Policy standardization & risk protection',
    hiddenMotivation:
      'Nadia is measured on payment terms, SLA clarity, and avoiding surprise vendor costs. She is not emotionally hostile — she expects organized, professional counter-offers with clear trade-offs.',
    context: 'Multi-team annual licensing rollout across 60 seats.',
    listedPrice: '£48,000 / year (Net 30)',
    openingLine:
      'Your product passed the team review. Standard vendor policy here is a 15% volume discount plus Net 90 payment terms, and we’ll need an unlimited liability cap.',
    goal: 'Hold commercial and risk boundaries professionally using calm multi-party trade-offs.',
    adaptRules:
      'Remain crisp, formal, and analytical. Respond positively to well-structured paired trade-offs (e.g., Net 60 vs Net 90, standard liability cap tied to contract value, modest multi-year incentive). Become wary of emotional appeals or unverified promises.',
    starterHints: [
      'Separate the three issues: discount, payment cycle, and liability cap.',
      'Address each issue calmly with clear, sustainable trade-offs.',
    ],
  },
  {
    id: 'neg-sc-rescue',
    kind: 'negotiation',
    title: 'Stalled deal rescue after radio silence',
    tier: 'Expert',
    industry: 'Consulting Services',
    buyerName: 'Martin Osei',
    buyerRole: 'VP of Revenue',
    motivationLabel: 'Fear of messy internal rollout',
    hiddenMotivation:
      'Martin stopped replying because two senior reps pushed back internally on adopting another process during a busy quarter. He is relieved if the rep lowers pressure and invites the real blocker into the open.',
    context: 'Proposal sent 18 days ago after an enthusiastic second call; no reply to two notes.',
    listedPrice: '£22,000 implementation',
    openingLine:
      'Hey, sorry I went quiet. Things just got hectic over here — we probably need to revisit this later in the year.',
    goal: 'Diagnose the hidden hesitation respectfully with zero guilt or fake urgency.',
    adaptRules:
      'Start polite and guarded. Open up about team pushback only if the rep genuinely makes it safe to say no and asks calm diagnostic questions.',
    starterHints: [
      'Give explicit permission to pause if priorities changed.',
      'Ask softly whether workload, rollout risk, or shifting goals caused the pause.',
    ],
  },
  {
    id: 'neg-sc-deadlock',
    kind: 'negotiation',
    title: 'Deadlocked on annual lock-in clause',
    tier: 'Expert',
    industry: 'B2B Analytics Platform',
    buyerName: 'Hannah Kowalski',
    buyerRole: 'Chief Financial Officer',
    motivationLabel: 'Burned by prior locked annual contract',
    hiddenMotivation:
      'Hannah was burned last year by a vendor who under-delivered after locking them into 12 months. She will sign if the rep suggests a fair scoped pilot or milestone checkpoint without defensive pushback.',
    context: 'Final stage stalled over minimum 12-month term.',
    listedPrice: '£30,000 / year',
    openingLine:
      'Everything else checks out, truly. I just cannot sign a 12-month lock-in with no exit protection. If you can’t move on that, we’re stuck.',
    goal: 'Break deadlock creatively by addressing risk protection instead of arguing policy.',
    adaptRules:
      'Stay firm on avoiding blind lock-in. Engage constructively when the rep surfaces why the clause scares her and proposes creative balanced safeguards (e.g., 90-day pilot, milestone review, fair break criteria).',
    starterHints: [
      'Acknowledge the deadlock calmly and ask what past experience informs the concern.',
      'Propose a balanced 90-day milestone structure rather than repeating "our policy is 12 months".',
    ],
  },
];
