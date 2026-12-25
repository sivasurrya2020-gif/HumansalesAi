import { TrackModule } from '../types/phase3English';

export const BRITISH_TRACK_MODULES: TrackModule[] = [
  {
    id: 'uk-pronunciation',
    order: 1,
    title: 'Contemporary British pronunciation',
    summary:
      'Clear, modern Southern/Standard British speech patterns as actually spoken in UK offices and client calls — relaxed and intelligible, never theatrical.',
    focusPoints: [
      'Non-rhotic "r": drop final "r" before consonants or pauses (e.g., "car", "quarter", "partner").',
      'Clear, crisp "t" sounds inside words like "water", "better", "meeting" (avoid over-forcing it).',
      'Long "ah" vowel in words like "can’t", "chance", "ask", "last", "fast".',
    ],
    examples: [
      { phrase: 'Let’s review the quarter’s numbers on Thursday.', note: 'Soft non-rhotic ending on "quarter" and "Thursday".' },
      { phrase: 'Could we ask for a quick update before Friday?', note: 'Long open vowel on "ask".' },
    ],
    practiceTip: 'Aim for steady clarity rather than imitating period-drama stiffness.',
  },
  {
    id: 'uk-expressions',
    order: 2,
    title: 'Natural British expressions',
    summary:
      'Everyday understated idioms and polite phrasing used comfortably in modern UK workplaces without sounding stereotyped.',
    focusPoints: [
      'Softening suggestions with "Shall we...", "Worth a quick look", "Happy to...", "Fair enough".',
      'Recognizing British understatement: "That might be slightly tricky" often means "That is a real problem."',
      'Using "diary" / "calendar", "ring you" / "call you", "sort out" naturally.',
    ],
    examples: [
      { phrase: 'Fair enough — let’s take a slightly simpler look at scope.', note: 'Warm, respectful acknowledgment.' },
      { phrase: 'Might be worth checking with finance before we lock that in.', note: 'Polite, non-pushy recommendation.' },
    ],
    practiceTip: 'Pick two natural phrases a week and use them in real sentences.',
  },
  {
    id: 'uk-connected',
    order: 3,
    title: 'Connected speech',
    summary:
      'Fluent speakers link words smoothly rather than pausing after every syllable.',
    focusPoints: [
      'Linking "r" between vowels: "far away", "better option", "for a minute".',
      'Weak forms for short function words: "to", "for", "and", "of" reduce smoothly ("tə", "fə").',
      'Consonant-to-vowel linking: "look at it" sounds like "loo-kə-tit".',
    ],
    examples: [
      { phrase: 'I’ll send over a summary for you in a minute.', note: '"send over" and "for you" glide cleanly.' },
      { phrase: 'That’s a much better option for everyone.', note: 'Linking "r" connects "better" and "option".' },
    ],
    practiceTip: 'Say the full clause on one breath without clipping gaps between small words.',
  },
  {
    id: 'uk-stress',
    order: 4,
    title: 'Word stress',
    summary:
      'Correct syllable stress helps international listeners understand you immediately — even more than individual vowel perfection.',
    focusPoints: [
      'Watch UK-specific stress such as adVERtisement, LAboRatory, SCHEduling ("SHED-yool").',
      'Distinguish noun vs verb stress: "PREsent" (noun) vs "preSENT" (verb), "REcord" vs "reCORD".',
      'Unstressed syllables soften to a relaxed neutral vowel ("schwa").',
    ],
    examples: [
      { phrase: 'Let’s double-check the schedule before the client call.', note: 'In UK English, "schedule" commonly begins with "SHED".' },
      { phrase: 'We’ll present the full proposal on Monday.', note: 'Stress falls on the second syllable of "preSENT".' },
    ],
    practiceTip: 'Clap lightly on the stressed syllable when drilling tricky multi-syllable words.',
  },
  {
    id: 'uk-rhythm',
    order: 5,
    title: 'Sentence rhythm',
    summary:
      'English is stress-timed: content words carry clear beats while helper words stay quick and light.',
    focusPoints: [
      'Lift nouns, main verbs, and key adjectives ("budget", "timeline", "agreed", "next week").',
      'Keep grammar glue light ("have", "been", "to", "the", "a").',
      'Pause briefly after natural thought groups to sound calm and executive.',
    ],
    examples: [
      { phrase: 'If we **trim** the **scope**, we can **keep** the **same** **launch** **date**.', note: 'Bold beats drive the rhythm.' },
      { phrase: 'Before we **wrap** **up**, what **feels** most **urgent** on **your** **side**?', note: 'Clear, unhurried cadence.' },
    ],
    practiceTip: 'Slow down on key nouns and dates; glide through filler glue.',
  },
  {
    id: 'uk-intonation',
    order: 6,
    title: 'Intonation',
    summary:
      'Melody conveys openness, politeness, confidence, and whether you are truly finished speaking.',
    focusPoints: [
      'Gentle fall on clear statements and "wh-" questions signals calm composure.',
      'Light rise on polite check-ins ("Would Tuesday work for you?").',
      'Avoid constant upward inflection on every statement ("uptalk") during pricing calls.',
    ],
    examples: [
      { phrase: 'That covers the main scope. How does that sound to you?', note: 'Statement settles downward; question opens softly.' },
      { phrase: 'Thank you for flagging that — I completely understand.', note: 'Warm downward settle builds trust.' },
    ],
    practiceTip: 'Listen for downward settles when stating prices, timelines, or recommendations.',
  },
  {
    id: 'uk-everyday',
    order: 7,
    title: 'Everyday conversation',
    summary:
      'Natural small talk, warm greetings, polite interruptions, and relaxed transitions in everyday UK settings.',
    focusPoints: [
      'Keep openers light and genuine ("How’s your week been so far?", "Hope you had a good weekend").',
      'Use contractions naturally ("I’m", "we’ve", "doesn’t", "I’d").',
      'Close warmly without stiffness ("Cheers, have a good rest of the day", "Lovely catching up").',
    ],
    examples: [
      { phrase: 'Hope the week’s treating you well — thanks for making a quick ten minutes.', note: 'Relaxed and respectful opener.' },
      { phrase: 'No rush at all, drop me a note whenever you’ve had a look.', note: 'Natural low-pressure close.' },
    ],
    practiceTip: 'Use brief genuine warmth — UK small talk prefers ease over overly loud enthusiasm.',
  },
  {
    id: 'uk-workplace',
    order: 8,
    title: 'Professional workplace English',
    summary:
      'Crisp, courteous phrasing for stand-ups, Slack messages, emails, and cross-functional UK team calls.',
    focusPoints: [
      'Signal structure cleanly: "Two quick points from my side — first... second..."',
      'Disagree diplomatically without hedging into confusion ("I see the upside; my one concern is...").',
      'Confirm owners and dates politely before hanging up.',
    ],
    examples: [
      { phrase: 'Just to make sure we’re aligned — I’ll share the revised draft by four o’clock.', note: 'Clear accountability with soft tone.' },
      { phrase: 'Could I jump in briefly on that point?', note: 'Polite, confident turn-taking.' },
    ],
    practiceTip: 'Keep updates concise; British teams appreciate direct clarity wrapped in courtesy.',
  },
  {
    id: 'uk-sales',
    order: 9,
    title: 'British sales conversations',
    summary:
      'Consultative, understated selling tailored to UK buyers who typically dislike pushy hype and appreciate calm honesty.',
    focusPoints: [
      'Dial back superlatives ("game-changing", "insane ROI") in favor of measured facts.',
      'Ask respectful permission before proposing next steps ("Would it be helpful if...").',
      'Read polite hesitation accurately ("We’ll have a think" often hides an unanswered concern).',
    ],
    examples: [
      { phrase: 'I’m not sure it’s necessarily the right fit yet — shall we look at what matters most first?', note: 'Builds immediate UK credibility.' },
      { phrase: 'If timing isn’t quite right this quarter, I’m very happy to leave it there for now.', note: 'Zero-pressure professionalism.' },
    ],
    practiceTip: 'Understatement plus sharp logic wins more UK trust than loud urgency.',
  },
  {
    id: 'uk-interview',
    order: 10,
    title: 'British interview communication',
    summary:
      'Present achievements confidently yet modestly using grounded evidence and clear structure.',
    focusPoints: [
      'Balance "we" (team collaboration) with clear "I" (your specific contribution).',
      'Use crisp STAR answers without sounding memorized or boastful.',
      'Ask thoughtful closing questions about team habits, expectations, and coaching.',
    ],
    examples: [
      { phrase: 'The team was stretched thin, so I introduced a shorter discovery checklist and we cut prep time by roughly a third.', note: 'Confident, grounded, and credible.' },
      { phrase: 'What usually separates someone who settles in well here in the first six months?', note: 'Strong interview closing question.' },
    ],
    practiceTip: 'Let concrete numbers carry the weight so your tone stays calm and authentic.',
  },
];

export const AMERICAN_TRACK_MODULES: TrackModule[] = [
  {
    id: 'us-pronunciation',
    order: 1,
    title: 'General American pronunciation',
    summary:
      'Clear, modern General American pronunciation widely understood across North America and global remote teams.',
    focusPoints: [
      'Rhotic "r": pronounce the "r" clearly at the end of syllables ("car", "quarter", "partner").',
      'Flapped "t" between vowels: "water", "better", "meeting" sound softly like a quick light "d".',
      'Short flat "a" vowel in "can’t", "ask", "last", "fast".',
    ],
    examples: [
      { phrase: 'Let’s go over the quarter’s numbers on Thursday.', note: 'Pronounced rhotic "r" on "quarter" and "Thursday".' },
      { phrase: 'We can grab a quick meeting later this afternoon.', note: 'Soft flap on "meeting" and "later".' },
    ],
    practiceTip: 'Keep the tongue relaxed — General American "r" should never feel harsh or pinched.',
  },
  {
    id: 'us-expressions',
    order: 2,
    title: 'Natural American expressions',
    summary:
      'Direct, upbeat, practical expressions heard daily in US startups, SaaS teams, and client calls.',
    focusPoints: [
      'Everyday transitions: "Sounds good", "Fair enough", "Walk me through", "Circle back", "Keep you posted".',
      'Common vocabulary: "calendar" (not diary), "reach out" / "call", "figure out", "on the same page".',
      'Use direct, warm clarity without piling on corporate clichés.',
    ],
    examples: [
      { phrase: 'Sounds good — walk me through what’s working well today.', note: 'Warm, action-oriented opener.' },
      { phrase: 'I’ll follow up with a short recap so we’re all on the same page.', note: 'Clear, helpful close.' },
    ],
    practiceTip: 'Keep idioms light and natural; never force heavy slang into client meetings.',
  },
  {
    id: 'us-connected',
    order: 3,
    title: 'Connected speech',
    summary:
      'Smooth natural linking and reductions keep your delivery easy to follow at normal conversational speed.',
    focusPoints: [
      'Reduced common chunks: "going to" → "gonna" (casual only), "want to" → "wanna" (keep crisp in formal pitches).',
      'Consonant-to-vowel glides: "figure it out" flows smoothly across all three words.',
      'Unstressed helper words shorten naturally ("can" sounds like "kən" in positive statements).',
    ],
    examples: [
      { phrase: 'Let’s figure it out before the end of the week.', note: 'Smooth linking across "figure-it-out".' },
      { phrase: 'We can send that over right after our call.', note: 'Unstressed "can" contrasts with clear "send".' },
    ],
    practiceTip: 'Use relaxed reductions in casual chats, then slightly crisper endings in formal presentations.',
  },
  {
    id: 'us-stress',
    order: 4,
    title: 'Word stress',
    summary:
      'Clear syllable stress makes your ideas pop effortlessly on Zoom and phone calls.',
    focusPoints: [
      'US stress patterns such as ADvertisement, LABoratory, SKED-jool ("schedule").',
      'Consistent stress on key compounds: "PRICE tag", "SALES team", "FOLLOW-up".',
      'Drop volume and length on unstressed syllables.',
    ],
    examples: [
      { phrase: 'Let’s get a quick follow-up on the schedule for next week.', note: 'US pronunciation: "SKED-jool".' },
      { phrase: 'We want to address your main concern right away.', note: 'Clear stress on "main conCERN".' },
    ],
    practiceTip: 'Highlight one focal word per short phrase so listeners stay locked in.',
  },
  {
    id: 'us-rhythm',
    order: 5,
    title: 'Sentence rhythm',
    summary:
      'Confident, crisp pacing driven by meaningful verbs, numbers, and outcome words.',
    focusPoints: [
      'Lean beats on concrete nouns and verbs ("cut", "save", "team", "launch", "budget").',
      'Trim extra preambles so you get to the point quickly.',
      'Hold a clean half-second pause after an important takeaway.',
    ],
    examples: [
      { phrase: 'If we **tighten** the **handoff**, your **team** saves **four** **hours** a **week**.', note: 'Crisp forward rhythm.' },
      { phrase: 'What’s **getting** in the **way** of **hitting** that **target** right **now**?', note: 'Direct, natural pace.' },
    ],
    practiceTip: 'Short, punchy clauses land stronger in US business calls than winding run-ons.',
  },
  {
    id: 'us-intonation',
    order: 6,
    title: 'Intonation',
    summary:
      'Warm, grounded melody balances approachability with confident leadership.',
    focusPoints: [
      'Warm mid-to-high start when greeting shows genuine energy without shouting.',
      'Firm downward drop at the end of clear recommendations and pricing statements.',
      'Neutral open rise only on genuine yes/no questions.',
    ],
    examples: [
      { phrase: 'Great meeting you today. What prompted you to take a look now?', note: 'Warm greet, calm descending "what" question.' },
      { phrase: 'The annual plan is twelve thousand. How does that fit your budget?', note: 'Steady, confident pitch.' },
    ],
    practiceTip: 'Energy works best when paired with calm, grounded pitch endings.',
  },
  {
    id: 'us-everyday',
    order: 7,
    title: 'Everyday conversation',
    summary:
      'Friendly, approachable openings, natural reactions, and relaxed transitions.',
    focusPoints: [
      'Natural openers: "Hey, how’s your day going?", "Good to connect!"',
      'Short active responses: "Makes sense", "Got it", "Appreciate that", "That’s helpful."',
      'Clear, upbeat sign-offs: "Thanks for the time — talk soon!"',
    ],
    examples: [
      { phrase: 'Hey, thanks for hopping on — how’s the week looking so far?', note: 'Friendly and natural without fluff.' },
      { phrase: 'Appreciate you sharing that — let’s keep this super practical.', note: 'Warm transition to agenda.' },
    ],
    practiceTip: 'Be warmly direct; US listeners appreciate clarity right from minute one.',
  },
  {
    id: 'us-workplace',
    order: 8,
    title: 'Professional workplace English',
    summary:
      'Action-focused language for remote stand-ups, executive updates, Slack threads, and cross-team alignment.',
    focusPoints: [
      'Lead with the headline first ("Bottom line: we’re on track for Tuesday, with one open item.").',
      'Name owners and clear deadlines directly ("I’ll take the draft; can you check numbers by Thursday?").',
      'Give respectful, candid feedback directly.',
    ],
    examples: [
      { phrase: 'Quick headline first — two parts are ready, and legal is reviewing the last clause.', note: 'Efficient executive clarity.' },
      { phrase: 'I’d love your take on whether this timeline feels realistic.', note: 'Collaborative and crisp.' },
    ],
    practiceTip: 'Put your takeaway in sentence one, then share supporting detail only as needed.',
  },
  {
    id: 'us-sales',
    order: 9,
    title: 'American sales conversations',
    summary:
      'Direct, outcome-oriented consultative selling suited to US buyers who value speed, transparency, and respect for time.',
    focusPoints: [
      'State the agenda and ask upfront whether it fits ("We have 20 minutes — anything specific you want to make sure we cover?").',
      'Tie features directly to clear business outcomes and practical effort.',
      'Be candid when you are not a fit; US buyers respect blunt honesty.',
    ],
    examples: [
      { phrase: 'Let’s make sure this is worth your time. What’s the main thing you’re hoping to solve this quarter?', note: 'Direct, respectful discovery opener.' },
      { phrase: 'Honestly, if you only need basic tracking right now, a lighter tool will save you money.', note: 'Straight-shooting credibility.' },
    ],
    practiceTip: 'Directness plus zero pushiness earns fast trust with North American buyers.',
  },
  {
    id: 'us-interview',
    order: 10,
    title: 'American interview communication',
    summary:
      'Clear ownership of results, concise impact storytelling, and proactive curiosity about team goals.',
    focusPoints: [
      'Clearly name the problem, your exact action, and measurable result.',
      'Keep answers under 90 seconds unless asked to dive deeper.',
      'Show calm confidence and curiosity about how success is measured.',
    ],
    examples: [
      { phrase: 'I noticed renewals were slipping late, so I started 45-day check-ins — that cut surprise churn in half over two quarters.', note: 'Clear ownership and measurable outcome.' },
      { phrase: 'What does a strong first 90 days look like for whoever steps into this role?', note: 'Practical, high-signal question.' },
    ],
    practiceTip: 'Own your results cleanly with concrete facts — no exaggeration needed.',
  },
];
