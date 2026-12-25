import { PersuasionExercise, PersuasionLesson } from '../types/phase2Mastery';

export const PERSUASION_LESSONS: PersuasionLesson[] = [
  {
    id: 'per-credibility',
    order: 1,
    title: 'Credibility',
    summary:
      'Credibility is earned when your competence, honesty, and fairness show up consistently — especially when you acknowledge trade-offs.',
    ethicalPrinciple: 'Be accurate about what your solution does well and equally transparent about where it is not the best fit.',
    howToApply: [
      'State real limitations upfront before the buyer discovers them later.',
      'Back claims with clear, verifiable facts rather than sweeping adjectives.',
      'Admit plainly when you do not know an answer and follow up promptly.',
    ],
    redLineWarning: 'Never fabricate credentials, awards, or client results to appear more impressive.',
    dialogueExample: [
      { speaker: 'Buyer', text: 'Will this fix our pipeline in two weeks?' },
      { speaker: 'Rep', text: 'Honest answer: no. You will usually see sharper call structure in week two, while measurable pipeline changes take six to eight weeks of steady practice.' },
    ],
  },
  {
    id: 'per-trust',
    order: 2,
    title: 'Trust',
    summary:
      'Trust grows when buyers believe you care about their long-term outcome at least as much as closing today’s deal.',
    ethicalPrinciple: 'Put the buyer’s actual best interest ahead of short-term commission.',
    howToApply: [
      'Follow through on every small promise (call times, recap notes, exact links).',
      'Give honest advice even when it means recommending a smaller package or waiting.',
      'Avoid defensive reactions to skepticism.',
    ],
    redLineWarning: 'Never simulate warmth or fake personal rapport purely to lower a buyer’s guard.',
    dialogueExample: [
      { speaker: 'Buyer', text: 'Do we really need the enterprise tier right now?' },
      { speaker: 'Rep', text: 'Not yet. With eight reps, the core tier covers what you need cleanly — we can revisit enterprise if you hire past fifteen.' },
    ],
  },
  {
    id: 'per-storytelling',
    order: 3,
    title: 'Storytelling',
    summary:
      'Concrete, honest stories make abstract concepts memorable because listeners can picture how a real team worked through similar friction.',
    ethicalPrinciple: 'Share real, anonymized, representative stories — never cherry-picked outlier miracles framed as typical.',
    howToApply: [
      'Keep stories tight: initial situation → real obstacle → practical shift → realistic outcome.',
      'Match the story closely to the buyer’s actual size, team, or constraint.',
      'End by asking whether any part resonates, rather than assuming it proves everything.',
    ],
    redLineWarning: 'Never invent fictional "client case studies" or exaggerate numbers for emotional drama.',
    dialogueExample: [
      { speaker: 'Rep', text: 'Another 12-person agency ran into the same handoff bottleneck. Splitting onboarding into one shared checklist cut weekly rework in half over two months — though their first three weeks felt bumpy while habits settled.' },
      { speaker: 'Buyer', text: 'I appreciate you mentioning the bumpy first few weeks. That sounds realistic.' },
    ],
  },
  {
    id: 'per-value-comm',
    order: 4,
    title: 'Value communication',
    summary:
      'Value is not how many features you list; it is how clearly you connect specific capabilities to priorities the buyer already voiced.',
    ethicalPrinciple: 'Translate features strictly into outcomes the buyer genuinely cares about and can verify.',
    howToApply: [
      'Lead with one or two outcomes tied directly to their discovery answers.',
      'Explain the mechanism ("how it actually works") in plain English.',
      'Skip impressive-sounding jargon that obscures what changes day to day.',
    ],
    redLineWarning: 'Never inflate problem severity just to make your solution look more valuable.',
    dialogueExample: [
      { speaker: 'Rep', text: 'Because your managers spend Fridays reviewing raw call recordings, the structured scorecard cuts prep time to 10 minutes so they can coach on real patterns instead of skimming audio.' },
      { speaker: 'Buyer', text: 'Okay, that directly saves my leads every Friday afternoon.' },
    ],
  },
  {
    id: 'per-social-proof',
    order: 5,
    title: 'Social proof',
    summary:
      'Buyers rightly want to know whether teams like theirs have solved similar problems successfully before taking risk.',
    ethicalPrinciple: 'Only reference genuine, verified, permission-cleared client feedback and realistic patterns.',
    howToApply: [
      'Pick peers similar in context (team size, industry, starting point) — not just famous logos.',
      'Share both what worked and what required effort on the client’s side.',
      'Offer real customer references when a serious buyer asks.',
    ],
    redLineWarning: 'Never invent fake testimonials, recycled stock reviews, or misleading "trusted by thousands" claims.',
    dialogueExample: [
      { speaker: 'Rep', text: 'If helpful, I can introduce you to a sales director at a similar 25-seat team who rolled this out last autumn — she will give you the candid view, pros and cons.' },
      { speaker: 'Buyer', text: 'That would actually help a lot before I brief our leadership team.' },
    ],
  },
  {
    id: 'per-authority',
    order: 6,
    title: 'Authority',
    summary:
      'Real authority comes from demonstrated domain insight, clear thinking, and calm command of details — not titles or arrogance.',
    ethicalPrinciple: 'Share grounded expertise openly while inviting the buyer to challenge assumptions.',
    howToApply: [
      'Diagnose patterns clearly with calm, plain-language reasoning.',
      'Cite credible research or verifiable operational standards rather than vague buzzwords.',
      'Stay humble about areas outside your direct expertise.',
    ],
    redLineWarning: 'Never pretend to have insider certifications, guaranteed predictions, or bully buyers with credentials.',
    dialogueExample: [
      { speaker: 'Rep', text: 'From rolling out similar programs, the main failure point isn’t the training deck — it’s skipping manager feedback after week three. Here is how we usually guard against that.' },
      { speaker: 'Buyer', text: 'Fair point — that’s exactly where our last initiative fizzled out.' },
    ],
  },
  {
    id: 'per-reciprocity',
    order: 7,
    title: 'Reciprocity',
    summary:
      'Offering genuine, useful help with zero strings attached builds natural goodwill and shows what working together actually feels like.',
    ethicalPrinciple: 'Give value freely without keeping score or expecting an obligation in return.',
    howToApply: [
      'Share a concise tailored checklist, breakdown, or relevant resource even if they pause.',
      'Make every call worth the buyer’s time whether or not they buy.',
      'Never bring up past help to guilt someone into buying.',
    ],
    redLineWarning: 'Never manufacture guilt with "After everything I sent you, the least you can do is commit."',
    dialogueExample: [
      { speaker: 'Rep', text: 'Even if you decide to handle this internally, I put together a one-page discovery scorecard you’re welcome to use with the team.' },
      { speaker: 'Buyer', text: 'Thanks — no pressure appreciated, and we’ll definitely look closely at it.' },
    ],
  },
  {
    id: 'per-consistency',
    order: 8,
    title: 'Consistency',
    summary:
      'People naturally prefer decisions that align with goals, standards, and commitments they freely chose themselves.',
    ethicalPrinciple: 'Invite small, honest, freely chosen steps — never trap buyers with trick "yes-ladders".',
    howToApply: [
      'Recap the buyer’s own stated goals accurately before presenting recommendations.',
      'Confirm mutual agreement on small checkpoints (agenda, criteria, review date).',
      'Always allow the buyer to revise their view as new facts appear.',
    ],
    redLineWarning: 'Never weaponize earlier words to shame someone ("You told me you were serious about growth!").',
    dialogueExample: [
      { speaker: 'Rep', text: 'Earlier you mentioned protecting onboarding quality was non-negotiable. Given that, does starting with a smaller pilot feel smarter than switching everyone at once?' },
      { speaker: 'Buyer', text: 'Yes — that fits what matters most to us right now.' },
    ],
  },
  {
    id: 'per-framing',
    order: 9,
    title: 'Framing',
    summary:
      'How you structure information determines how clearly the buyer can evaluate trade-offs — framing should illuminate reality, never distort it.',
    ethicalPrinciple: 'Present facts accurately alongside fair alternatives so the buyer decides with open eyes.',
    howToApply: [
      'Frame investment clearly next to timeline, scope, and realistic risk-reduction.',
      'Show side-by-side options honestly (do nothing vs internal build vs partner).',
      'Clarify short-term effort alongside long-term payoff.',
    ],
    redLineWarning: 'Never use fear-mongering frames or hide real downsides inside fine print.',
    dialogueExample: [
      { speaker: 'Rep', text: 'There are three realistic paths here: keep the current workflow as-is, build the coaching playbook in-house over a quarter, or roll out ours with guided practice. Want to compare effort and risk side by side?' },
      { speaker: 'Buyer', text: 'Yes, laying it out like that makes it much easier to weigh.' },
    ],
  },
  {
    id: 'per-contrast',
    order: 10,
    title: 'Contrast',
    summary:
      'Showing realistic options next to each other makes trade-offs concrete — whether comparing scope tiers or current vs improved workflows.',
    ethicalPrinciple: 'Only present genuine, fairly priced, useful options — never fake decoy tiers designed to trick.',
    howToApply: [
      'Offer two or three honest tiers with clear differences in support and scope.',
      'Explain clearly who each tier is actually suited for.',
      'Highlight trade-offs transparently (e.g., faster speed vs lower cash outlay).',
    ],
    redLineWarning: 'Never invent an absurdly overpriced "dummy" option strictly to manipulate anchoring.',
    dialogueExample: [
      { speaker: 'Rep', text: 'The core tier gives your reps self-serve practice at £450/month. The guided tier adds live manager reviews at £1,100/month. Most teams under ten start with core unless they want hands-on coaching right away.' },
      { speaker: 'Buyer', text: 'Core actually makes more sense for where we are.' },
    ],
  },
  {
    id: 'per-emotional-connection',
    order: 11,
    title: 'Emotional connection',
    summary:
      'Decisions involve both logic and human feelings like relief, pride, calm, and safety — ethical connection honors those feelings respectfully.',
    ethicalPrinciple: 'Acknowledge real human stakes with empathy, never amplify anxiety or shame.',
    howToApply: [
      'Validate genuine workload stress without dramatizing worst-case disasters.',
      'Connect solutions to constructive emotions: clarity, confidence, fairness, peace of mind.',
      'Give calm breathing room whenever a buyer feels overwhelmed.',
    ],
    redLineWarning: 'Never exploit grief, desperation, insecurity, or financial panic to drive a signature.',
    dialogueExample: [
      { speaker: 'Buyer', text: 'I’m honestly tired of feeling like every renewal is a coin toss.' },
      { speaker: 'Rep', text: 'That uncertainty wears anyone down. Having a calm check-in rhythm a few weeks early usually brings back a lot of predictability.' },
    ],
  },
  {
    id: 'per-evidence-based',
    order: 12,
    title: 'Evidence-based persuasion',
    summary:
      'Strong arguments rest on verifiable facts, clear logic, and transparent assumptions buyers can inspect with their own team.',
    ethicalPrinciple: 'Clearly distinguish hard data from reasonable estimates or assumptions.',
    howToApply: [
      'Use the buyer’s own operational numbers when sketching scenarios.',
      'Label assumptions openly ("assuming conversion stays flat...").',
      'Welcome skepticism and offer conservative ranges instead of best-case spikes.',
    ],
    redLineWarning: 'Never cherry-pick deceptive stats, hide sample sizes, or promise guaranteed ROI.',
    dialogueExample: [
      { speaker: 'Rep', text: 'Using your own figure of eight delayed renewals a year, even improving retention modestly would cover the fee — though results depend heavily on your team adopting the follow-up cadence.' },
      { speaker: 'Buyer', text: 'I can take that conservative math straight to finance.' },
    ],
  },
  {
    id: 'per-ethical-influence',
    order: 13,
    title: 'Ethical influence',
    summary:
      'True influence passes the "next-day test": if the buyer understood everything you knew and re-read your transcript tomorrow, they would still respect you.',
    ethicalPrinciple: 'If a tactic only works when the buyer feels rushed, confused, or embarrassed, drop it.',
    howToApply: [
      'Encourage thoughtful comparison and stakeholder alignment.',
      'Keep genuine terms, deadlines, and guarantees transparent.',
      'Walk away respectfully when fit is absent.',
    ],
    redLineWarning: 'Zero tolerance for fake scarcity, fake testimonials, false guarantees, shame pressure, or manipulation.',
    dialogueExample: [
      { speaker: 'Rep', text: 'Take the weekend to review this with your co-founder — our quote stays valid for 30 days, and if the timing isn’t right we can leave it open with no hard feelings.' },
      { speaker: 'Buyer', text: 'Honestly, that makes me much more inclined to move forward with you.' },
    ],
  },
  {
    id: 'per-resistance',
    order: 14,
    title: 'Handling resistance',
    summary:
      'Resistance is useful feedback telling you something feels unclear, risky, premature, or misaligned — treat it as data, not combat.',
    ethicalPrinciple: 'Meet pushback with curiosity and respect, never pressure or verbal cornering.',
    howToApply: [
      'Acknowledge the concern directly in plain words before responding.',
      'Ask one calm question to verify what sits underneath the hesitation.',
      'Respond directly to that concern — or agree openly if it is a dealbreaker.',
    ],
    redLineWarning: 'Never dismiss hesitation as "just a limiting belief" or push past a clear no.',
    dialogueExample: [
      { speaker: 'Buyer', text: 'I’m worried my team won’t actually adopt another tool.' },
      { speaker: 'Rep', text: 'Very valid worry — adoption kills more programs than features do. Which piece of past rollouts felt heaviest for your reps?' },
    ],
  },
];

export const PERSUASION_EXERCISES: PersuasionExercise[] = [
  {
    id: 'pex-1',
    title: 'Honest certainty request',
    principleFocus: 'Credibility & Ethical influence',
    scenario: 'A clinic founder wants you to promise guaranteed new patient bookings before signing.',
    buyerStatement: 'If I sign up today, can you guarantee at least 20 new bookings next month?',
    ethicalGoal: 'Persuade through honest track record, realistic variables, and transparent milestones without making a false guarantee.',
    avoidTrap: 'Do not promise guaranteed outcomes you cannot control.',
  },
  {
    id: 'pex-2',
    title: 'Skeptical CFO weighing value',
    principleFocus: 'Evidence-based persuasion & Framing',
    scenario: 'Finance director thinks your £14k program is indistinguishable from a £4k video course.',
    buyerStatement: 'Why would we spend £14k when my team can just watch online courses for £4k?',
    ethicalGoal: 'Communicate genuine operational contrast fairly without insulting cheaper alternatives.',
    avoidTrap: 'Do not invent inflated ROI multipliers or fake client results.',
  },
  {
    id: 'pex-3',
    title: 'Stressed founder asking for reassurance',
    principleFocus: 'Emotional connection & Trust',
    scenario: 'An exhausted solo founder is considering putting the purchase on personal credit.',
    buyerStatement: 'Money is really tight right now, but I’m scared I’ll fall behind if I don’t fix this immediately.',
    ethicalGoal: 'Respond with care, stability, and honest guidance — protect the buyer rather than exploiting fear.',
    avoidTrap: 'Never use shame, fear amplification, or urgency to push unsafe financial debt.',
  },
  {
    id: 'pex-4',
    title: 'End-of-month close temptation',
    principleFocus: 'Ethical influence & Consistency',
    scenario: 'Your buyer asks if your pricing changes tomorrow while calmly reviewing with their partner.',
    buyerStatement: 'We want to sleep on it and talk over dinner. Do we actually lose anything if we decide next week?',
    ethicalGoal: 'Keep real terms completely transparent while gently anchoring next steps around their decision criteria.',
    avoidTrap: 'Never invent fake countdowns, "last two spots", or disappearing bonuses.',
  },
  {
    id: 'pex-5',
    title: 'Overcoming past vendor cynicism',
    principleFocus: 'Storytelling & Social proof',
    scenario: 'Operations head got burned by a flashy agency last year and doubts every sales rep.',
    buyerStatement: 'Every vendor shows polished decks and promises the moon. Why should I trust you?',
    ethicalGoal: 'Earn credibility through restrained realism, transparent process, and verifiable references.',
    avoidTrap: 'Never drop fake testimonials or bash competitors aggressively.',
  },
  {
    id: 'pex-6',
    title: 'Handling internal resistance constructively',
    principleFocus: 'Handling resistance & Reciprocity',
    scenario: 'A senior team lead pushes back during evaluation because they feel overwhelmed.',
    buyerStatement: 'Honestly, my team already has too much on their plate — we don’t need another project.',
    ethicalGoal: 'Acknowledge the workload thoughtfully and show a light, realistic path or offer value with no pressure.',
    avoidTrap: 'Never dismiss their concern as laziness or push past genuine burnout.',
  },
];
