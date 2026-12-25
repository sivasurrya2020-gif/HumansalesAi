import { AdaptiveRoleplayScenario } from '../types/phase2Mastery';

export const OBJECTION_CATEGORIES = [
  'I need to think about it.',
  "It's too expensive.",
  'I need to speak with my partner.',
  "I'm already working with someone.",
  "I don't have time.",
  'Can you guarantee results?',
  'Send me more information.',
  "I'm not ready yet.",
] as const;

export const OBJECTION_SCENARIOS: AdaptiveRoleplayScenario[] = [
  // 1. "I need to think about it."
  {
    id: 'obj-think-fear',
    kind: 'objection',
    objectionLabel: 'I need to think about it.',
    title: 'Think about it — Fear of a wrong bet',
    tier: 'Beginner',
    industry: 'B2B Coaching',
    buyerName: 'Rachel Lim',
    buyerRole: 'Agency Founder',
    motivationLabel: 'Fear of picking the wrong partner again',
    hiddenMotivation:
      'Rachel spent £9k last year on a program that her team never adopted. "Think about it" means she likes you but quietly worries history will repeat.',
    context: 'Post-walkthrough call; fit looks strong on paper.',
    openingLine: 'This all sounds good — I just need to think about it for a bit.',
    goal: 'Lower pressure and gently uncover whether uncertainty is around fit, execution, or past risk.',
    adaptRules:
      'Do not reveal the past bad purchase immediately. Only share it if the rep calmly makes it safe to express doubts without rushing.',
    starterHints: ['Normalize taking time to decide.', 'Ask softly what part deserves the closest look.'],
  },
  {
    id: 'obj-think-buyin',
    kind: 'objection',
    objectionLabel: 'I need to think about it.',
    title: 'Think about it — Quiet internal resistance',
    tier: 'Intermediate',
    industry: 'SaaS Operations',
    buyerName: 'Owen Pritchard',
    buyerRole: 'Sales Manager',
    motivationLabel: 'Unsure his top reps will buy in',
    hiddenMotivation:
      'Owen actually believes in the system himself, though he worries two veteran reps will resist structured feedback.',
    context: 'End of discovery & demo call with a 14-rep team.',
    openingLine: 'Appreciate the walkthrough. I’ll think it over and come back to you.',
    goal: 'Surface the hidden internal stakeholder concern instead of launching into a pitch.',
    adaptRules:
      'Stay politely vague until asked about how the team itself would react to rollout.',
    starterHints: ['Ask what questions might come up from his team as he reviews it.'],
  },

  // 2. "It's too expensive."
  {
    id: 'obj-price-roi',
    kind: 'objection',
    objectionLabel: "It's too expensive.",
    title: 'Too expensive — ROI case not clear yet',
    tier: 'Beginner',
    industry: 'Sales Training SaaS',
    buyerName: 'Tariq Hassan',
    buyerRole: 'VP of Sales',
    motivationLabel: 'Unconvinced of practical payback',
    hiddenMotivation:
      'Tariq actually has the £10k budget, though he has not yet connected the cost to concrete time saved or improved deal discipline.',
    context: 'Price shared cleanly at £10,000/year.',
    openingLine: 'Honestly, that’s more than I expected — it feels pretty expensive for what it is.',
    goal: 'Pause before discounting; clarify whether the objection is cash flow or unclear value.',
    adaptRules:
      'Warm up when the rep explores value calmly using his team’s actual numbers. Push harder if the rep immediately drops the price.',
    starterHints: ['Ask gently whether it is a budget ceiling or whether the value case feels unclear.'],
  },
  {
    id: 'obj-price-cash',
    kind: 'objection',
    objectionLabel: "It's too expensive.",
    title: 'Too expensive — Real cash-flow ceiling',
    tier: 'Intermediate',
    industry: 'Small Business Advisory',
    buyerName: 'Mei Chen',
    buyerRole: 'Owner, Design Studio',
    motivationLabel: 'Tight seasonal cash reserves',
    hiddenMotivation:
      'Mei truly respects the price fairness, yet two client invoices are overdue and committing full cash upfront would feel unsafe.',
    context: '6-month consulting offer quoted at £6,000 upfront.',
    openingLine: 'I like working with you, I just can’t justify £6,000 right now — it’s too expensive for us this month.',
    goal: 'Diagnose authentic cash-flow reality respectfully and explore phased options or waiting.',
    adaptRules:
      'Stay firm against debt or high-pressure financing. Respond warmly to flexible phasing or honoring a safe pause.',
    starterHints: ['Separate timing/cash-flow from disagreement on total value.'],
  },

  // 3. "I need to speak with my partner."
  {
    id: 'obj-partner-align',
    kind: 'objection',
    objectionLabel: 'I need to speak with my partner.',
    title: 'Speak with partner — Genuine co-founder alignment',
    tier: 'Beginner',
    industry: 'Consulting',
    buyerName: 'Samira Patel',
    buyerRole: 'Co-Founder',
    motivationLabel: 'True shared decision culture',
    hiddenMotivation:
      'Samira genuinely decides every purchase over £2k jointly with her co-founder Ben, who cares heavily about implementation hours.',
    context: 'Great chemistry during a solo discovery call.',
    openingLine: 'I’m interested, though I never commit to anything like this without speaking with my business partner first.',
    goal: 'Respect the partnership genuinely and help her brief her partner clearly and accurately.',
    adaptRules:
      'React negatively to lines like "What if they say no?" or pressure to sign alone. Open up when the rep asks what her partner cares most about.',
    starterHints: ['Respect the decision process immediately.', 'Offer a concise brief tailored to her partner’s concerns.'],
  },
  {
    id: 'obj-partner-shield',
    kind: 'objection',
    objectionLabel: 'I need to speak with my partner.',
    title: 'Speak with partner — Polite safety exit',
    tier: 'Intermediate',
    industry: 'Executive Coaching',
    buyerName: 'Daniela Ruiz',
    buyerRole: 'Managing Partner',
    motivationLabel: 'Still privately undecided herself',
    hiddenMotivation:
      'Daniela uses her partner as a gentle buffer because she personally isn’t yet confident the coaching will fit her schedule.',
    context: 'High-ticket leadership coaching offer.',
    openingLine: 'I should really run this past my partner before making any calls.',
    goal: 'Respect her partner while warmly checking where she personally stands.',
    adaptRules:
      'Only admit her personal schedule hesitation if the rep asks neutrally with zero accusation or pressure.',
    starterHints: ['Ask kindly where she personally sits with it before she loops her partner in.'],
  },

  // 4. "I'm already working with someone."
  {
    id: 'obj-vendor-happy',
    kind: 'objection',
    objectionLabel: "I'm already working with someone.",
    title: 'Already working with someone — Genuinely satisfied',
    tier: 'Beginner',
    industry: 'B2B Services',
    buyerName: 'Lucas Meyer',
    buyerRole: 'Head of Growth',
    motivationLabel: 'Happy incumbent relationship',
    hiddenMotivation:
      'Lucas actually likes his current agency and has no urgent pain. If the rep respects that gracefully, he will remember them and agree to stay lightly in touch.',
    context: 'Warm outbound follow-up.',
    openingLine: 'Thanks for reaching out, though we’re already working with a great partner and aren’t looking to switch.',
    goal: 'Demonstrate professionalism and credibility without bashing competitors or forcing a pitch.',
    adaptRules:
      'Become defensive if the rep attacks his current agency. Stay open and appreciative if respected gracefully.',
    starterHints: ['Congratulate him on having a solid partner.', 'Leave a low-pressure door open.'],
  },
  {
    id: 'obj-vendor-stuck',
    kind: 'objection',
    objectionLabel: "I'm already working with someone.",
    title: 'Already working with someone — Frustrated but switching feels risky',
    tier: 'Advanced',
    industry: 'Revenue Enablement',
    buyerName: 'Priya Nair',
    buyerRole: 'Director of Enablement',
    motivationLabel: 'Quiet dissatisfaction + high switching friction',
    hiddenMotivation:
      'Priya’s current vendor gives generic feedback her reps ignore, yet migrating historical notes feels exhausting.',
    context: 'Referral conversation.',
    openingLine: 'We already have a vendor in place this year, so switching isn’t really on my radar.',
    goal: 'Explore calmly whether anything is missing without trashing the incumbent.',
    adaptRules:
      'Share the real friction only if the rep asks curious, non-pushy questions about what is working and what could be sharper.',
    starterHints: ['Ask what they love about the current setup and what, if anything, feels missing.'],
  },

  // 5. "I don't have time."
  {
    id: 'obj-time-overload',
    kind: 'objection',
    objectionLabel: "I don't have time.",
    title: "Don't have time — Overwhelmed onboarding capacity",
    tier: 'Beginner',
    industry: 'Mid-Market SaaS',
    buyerName: 'Kevin Gallagher',
    buyerRole: 'Sales Director',
    motivationLabel: 'Fear of heavy rollout workload',
    hiddenMotivation:
      'Kevin truly wants better coaching, yet Q2 product launch leaves him with barely two spare hours a week.',
    context: 'Follow-up after initial interest.',
    openingLine: 'I honestly don’t have time to take on another rollout right now.',
    goal: 'Respect his calendar and clarify whether setup burden or timing is the main concern.',
    adaptRules:
      'Push back hard against dismissive "It only takes 5 minutes!" exaggeration. Respond well to honest time estimates and lightweight phasing.',
    starterHints: ['Acknowledge Q2 workload honestly.', 'Give realistic weekly time commitment without minimizing effort.'],
  },
  {
    id: 'obj-time-priority',
    kind: 'objection',
    objectionLabel: "I don't have time.",
    title: "Don't have time — Polite low priority signal",
    tier: 'Intermediate',
    industry: 'B2B Outbound',
    buyerName: 'Sophie Laurent',
    buyerRole: 'VP of Marketing',
    motivationLabel: 'Not yet convinced it outranks current priorities',
    hiddenMotivation:
      'Sophie is not literally unable to spare 20 minutes; she just hasn’t heard anything relevant enough to move it up her list.',
    context: 'Warm email reply.',
    openingLine: 'Crazy week — I really don’t have time for this right now.',
    goal: 'Respect her time completely and test calmly whether the topic itself matters later or not at all.',
    adaptRules:
      'Shut down if chased aggressively. Open briefly if asked one concise, respectful question with an easy no.',
    starterHints: ['Offer a clean pause or confirm whether this topic is worth revisiting next quarter.'],
  },

  // 6. "Can you guarantee results?"
  {
    id: 'obj-guarantee-pressure',
    kind: 'objection',
    objectionLabel: 'Can you guarantee results?',
    title: 'Guarantee request — Leadership demanding certainty',
    tier: 'Intermediate',
    industry: 'Enterprise Sales Coaching',
    buyerName: 'Marcus Reid',
    buyerRole: 'Chief Revenue Officer',
    motivationLabel: 'Accountable to the board for budget',
    hiddenMotivation:
      'Marcus understands nobody can guarantee human rep behavior — he is testing whether you lie to close or speak like a mature partner.',
    context: 'Late-stage executive evaluation.',
    openingLine: 'My board is tight this year. Can you guarantee our close rate climbs by 20% in 90 days?',
    goal: 'Decline false guarantees honestly while offering measurable leading indicators and accountable milestones.',
    adaptRules:
      'Lose major trust instantly if you promise guaranteed revenue outcomes. Gain strong respect for honesty paired with concrete process accountability.',
    starterHints: ['Be clear about what you can and cannot control.', 'Offer realistic leading indicators and check-in milestones.'],
  },
  {
    id: 'obj-guarantee-burn',
    kind: 'objection',
    objectionLabel: 'Can you guarantee results?',
    title: 'Guarantee request — Burned by over-promisers',
    tier: 'Advanced',
    industry: 'Local Services Growth',
    buyerName: 'Elena Novak',
    buyerRole: 'Clinic Director',
    motivationLabel: 'Protection after misleading agency promise',
    hiddenMotivation:
      'Elena previously paid for a "guaranteed bookings" contract stuffed with bad-fit leads and fine print. She actually prefers plain honesty over flashy guarantees.',
    context: 'Discovery call.',
    openingLine: 'Look, the last company guaranteed results and disappointed us. What guarantee are you offering?',
    goal: 'Acknowledge her frustration with misleading guarantees and explain honest expectations transparently.',
    adaptRules:
      'Grow suspicious of bold slogans. Warm up noticeably when the rep explains what creates real results and mutual responsibilities.',
    starterHints: ['Validate why fine-print guarantees feel frustrating.', 'Focus on transparent expectations instead.'],
  },

  // 7. "Send me more information."
  {
    id: 'obj-info-specific',
    kind: 'objection',
    objectionLabel: 'Send me more information.',
    title: 'Send info — Specific unspoken question',
    tier: 'Beginner',
    industry: 'B2B Tech',
    buyerName: 'Jonas Lindholm',
    buyerRole: 'Head of Ops',
    motivationLabel: 'Checking data privacy & integration fit',
    hiddenMotivation:
      'Jonas does not want a 20-page brochure — he wants a two-line answer on whether this works cleanly with his current CRM and privacy rules.',
    context: 'Mid-call check-in.',
    openingLine: 'Could you just email me some more information and I’ll take a look?',
    goal: 'Agree warmly to send info while asking one short question so you send something genuinely useful.',
    adaptRules:
      'Reveal the CRM/privacy question naturally only when the rep offers to tailor what they send.',
    starterHints: ['Say yes immediately — then ask what single topic would be most useful to highlight.'],
  },
  {
    id: 'obj-info-team',
    kind: 'objection',
    objectionLabel: 'Send me more information.',
    title: 'Send info — Preparing to brief finance',
    tier: 'Intermediate',
    industry: 'Corporate Training',
    buyerName: 'Amara Okafor',
    buyerRole: 'L&D Lead',
    motivationLabel: 'Needs clean summary for internal sponsor',
    hiddenMotivation:
      'Amara is genuinely interested, just busy writing a brief for her CFO and wants a crisp one-pager she doesn’t have to translate.',
    context: 'After a productive walkthrough.',
    openingLine: 'Send over some more info when you have a moment, thanks.',
    goal: 'Help her succeed internally by confirming what makes the summary easy for her stakeholder to review.',
    adaptRules:
      'Become enthusiastic if asked who else will read the doc and what they usually scrutinize.',
    starterHints: ['Offer a short tailored summary rather than a heavy generic deck.'],
  },

  // 8. "I'm not ready yet."
  {
    id: 'obj-ready-budget',
    kind: 'objection',
    objectionLabel: "I'm not ready yet.",
    title: 'Not ready yet — Waiting on next budget cycle',
    tier: 'Beginner',
    industry: 'SaaS Platform',
    buyerName: 'Benita Gomez',
    buyerRole: 'Operations VP',
    motivationLabel: 'Budget locked until next quarter',
    hiddenMotivation:
      'Benita truly cannot sign until the new fiscal quarter opens in six weeks, though she welcomes sensible preparation beforehand.',
    context: 'End of positive scoping call.',
    openingLine: 'Everything looks solid, I’m just not ready to pull the trigger yet.',
    goal: 'Clarify respectfully what makes the timing right so you align on a realistic revisit point.',
    adaptRules:
      'Push back against fake expiring discounts. Appreciate calm curiosity about timing.',
    starterHints: ['Ask neutrally whether it’s budget timing, internal readiness, or uncertainty about fit.'],
  },
  {
    id: 'obj-ready-confidence',
    kind: 'objection',
    objectionLabel: "I'm not ready yet.",
    title: 'Not ready yet — Nervous about personal commitment',
    tier: 'Advanced',
    industry: 'Sales Career Coaching',
    buyerName: 'Jordan Lee',
    buyerRole: 'Account Executive',
    motivationLabel: 'Self-doubt about staying consistent',
    hiddenMotivation:
      'Jordan worries he will pay for coaching and fall off after three weeks like he did with a gym or course before.',
    context: 'Individual high-ticket inquiry.',
    openingLine: 'I know I probably need help, I just don’t feel ready to start yet.',
    goal: 'Explore hesitation gently without pressuring or shaming; focus on realistic, sustainable pacing.',
    adaptRules:
      'Shrink back if pressured with "Successful people take action now!". Open honestly if met with warmth and realistic accountability.',
    starterHints: ['Give full permission to wait.', 'Ask gently what "feeling ready" would actually look like for him.'],
  },
];
