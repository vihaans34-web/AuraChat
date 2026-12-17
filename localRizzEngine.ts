export interface SlangBreakdownItem {
  term: string;
  meaning: string;
}

export interface RizzBreakdownScores {
  wit: number;
  confidence: number;
  engagement: number;
  originality: number;
}

export interface LocalChatPayload {
  reply: string;
  rizzDelta: number;
  verdict: string;
  feedbackTip: string;
  scores: RizzBreakdownScores;
  topicTag: string;
  slangBreakdown: SlangBreakdownItem[];
  engine: 'local';
}

interface HistoryTurn {
  role: 'user' | 'bot';
  text: string;
}

interface UserMemory {
  name: string | null;
  interests: string[];
  recentUserMessages: string[];
  lastBotQuestionTopic: string | null;
}

const SLANG_DICTIONARY: Record<string, string> = {
  aura: 'Invisible coolness and charisma points gained for smooth moves or lost for awkward ones.',
  rizz: 'Effortless charm, wit, or conversational pull.',
  'locked in': '100% focused, dialed in, and performing at your best.',
  cooked: 'Doomed, exhausted, or out of options after a rough move.',
  'let him cook': 'Give someone room to finish what they started because it might turn out brilliant.',
  'no cap': 'For real, honestly, without exaggerating.',
  fr: 'Short for "for real" — used to agree or emphasize sincerity.',
  mid: 'Average, uninspiring, or underwhelming.',
  'fanum tax': 'Playfully stealing a bite or share of someone else’s food.',
  glazing: 'Over-praising or hyping someone up way too much.',
  sigma: 'An effortlessly confident, independent person doing their own thing.',
  skibidi: 'Absurd, chaotic internet energy; can mean cool, weird, or wild depending on context.',
  ohio: 'A running meme shorthand for chaotic, bizarre, or unexplainable happenings.',
  delulu: 'Playfully delusional or overly optimistic.',
  valid: 'Respectable, relatable, and socially approved.',
  'crash out': 'Overreacting dramatically or losing your cool.',
  bussin: 'Exceptionally good, especially about food or vibes.',
  npc: 'Someone acting scripted, repetitive, or lacking originality.',
  'main character': 'Carrying confident, standout energy like the lead in a movie.',
  "it's giving": 'It strongly resembles or radiates a specific vibe.',
  bet: 'Got it, agreed, or sounds like a plan.',
  'say less': 'Understood immediately; no extra explanation needed.',
  mewing: 'A viral jawline-posture meme often joked about when someone looks locked in.',
  sus: 'Suspicious, sketchy, or questionable.',
  ratio: 'Getting publicly outvoted or out-clapped by someone else’s comeback.',
  'touch grass': 'A playful reminder to step outside and unplug from the internet.',
  'w': 'A win, success, or great move.',
  'l': 'A loss, miss, or awkward moment.',
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been',
  'to', 'of', 'in', 'on', 'at', 'for', 'with', 'about', 'that', 'this', 'it', 'you',
  'i', 'me', 'my', 'your', 'we', 'they', 'he', 'she', 'what', 'how', 'why', 'when',
  'who', 'do', 'does', 'did', 'can', 'could', 'would', 'should', 'will', 'just',
  'really', 'very', 'so', 'like', 'have', 'has', 'had', 'get', 'got', 'make', 'made',
  'think', 'know', 'want', 'need', 'say', 'said', 'tell', 'rate', 'give', 'explain', 'scenario',
]);

function extractUserMemory(history: HistoryTurn[]): UserMemory {
  let name: string | null = null;
  const interests: string[] = [];
  const recentUserMessages: string[] = [];

  for (const turn of history) {
    if (turn.role !== 'user') continue;
    recentUserMessages.push(turn.text.trim().toLowerCase());

    const nameMatch = turn.text.match(
      /\b(?:my name is|i'm|i am|call me)\s+([A-Z][a-z]{1,15}|[a-z]{2,15})\b/i
    );
    if (nameMatch) {
      const candidate = nameMatch[1];
      const skip = new Set(['good', 'fine', 'tired', 'hungry', 'cooking', 'cooked', 'locked', 'here', 'ready', 'back', 'just', 'not', 'trying']);
      if (!skip.has(candidate.toLowerCase())) {
        name = candidate.charAt(0).toUpperCase() + candidate.slice(1).toLowerCase();
      }
    }

    const interestMatch = turn.text.match(
      /\b(?:i love|i like|i play|i'm into|into|studying|working on|building)\s+([a-z0-9\s]{3,24})/i
    );
    if (interestMatch) {
      const cleaned = interestMatch[1].split(/[.,!?]/)[0].trim();
      if (cleaned && !interests.includes(cleaned)) {
        interests.push(cleaned);
      }
    }
  }

  return {
    name,
    interests: interests.slice(-3),
    recentUserMessages,
    lastBotQuestionTopic: null,
  };
}

function extractFocusPhrase(message: string): string | null {
  const words = message
    .replace(/[^a-zA-Z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w.toLowerCase()));

  if (words.length === 0) return null;
  if (words.length === 1) return words[0].toLowerCase();
  return words.slice(0, 2).join(' ').toLowerCase();
}

function extractSlangBreakdown(replyText: string): SlangBreakdownItem[] {
  const lower = replyText.toLowerCase();
  const matches: SlangBreakdownItem[] = [];

  for (const [term, meaning] of Object.entries(SLANG_DICTIONARY)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    if (regex.test(lower)) {
      const displayTerm =
        term === 'w' || term === 'l' || term === 'npc'
          ? term.toUpperCase()
          : term === 'ohio'
            ? 'Ohio'
            : term.charAt(0).toUpperCase() + term.slice(1);
      matches.push({ term: displayTerm, meaning });
    }
    if (matches.length >= 3) break;
  }

  if (matches.length === 0) {
    matches.push({
      term: 'Aura',
      meaning: SLANG_DICTIONARY.aura,
    });
  }

  return matches;
}

function pickFreshResponse(candidates: string[], history: HistoryTurn[]): string {
  const recentBotTexts = new Set(
    history.filter((h) => h.role === 'bot').slice(-8).map((h) => h.text)
  );
  const unused = candidates.filter((c) => !recentBotTexts.has(c));
  const pool = unused.length > 0 ? unused : candidates;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}

function scoreConversationTurn(
  message: string,
  history: HistoryTurn[],
  persona: 'chill' | 'critic' | 'brainrot',
  chatMode: 'free' | 'roast' | 'scenario'
): {
  rizzDelta: number;
  verdict: string;
  feedbackTip: string;
  scores: RizzBreakdownScores;
  tier: 'rude' | 'repeat' | 'dry' | 'good' | 'great';
} {
  const trimmed = message.trim();
  const lower = trimmed.toLowerCase();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const prevUserMsgs = history
    .filter((h) => h.role === 'user')
    .slice(-5)
    .map((h) => h.text.trim().toLowerCase());

  if (prevUserMsgs.includes(lower)) {
    return {
      rizzDelta: -4,
      verdict: 'Copy-Paste Penalty',
      feedbackTip: 'You already sent that exact line—originality just took an L.',
      scores: { wit: 2, confidence: 4, engagement: 3, originality: 1 },
      tier: 'repeat',
    };
  }

  const toxicPatterns = /\b(shut up|stupid|dumb|idiot|loser|hate you|trash bot|kys|ugly)\b/i;
  if (toxicPatterns.test(lower) && chatMode !== 'roast') {
    return {
      rizzDelta: persona === 'critic' ? -10 : -6,
      verdict: 'Negative Aura',
      feedbackTip: 'Hostility outside a roast battle drains aura—switch to Roast Battle or keep it witty.',
      scores: { wit: 2, confidence: 4, engagement: 3, originality: 3 },
      tier: 'rude',
    };
  }

  const dryWords = new Set([
    'hi', 'hey', 'hello', 'yo', 'sup', 'ok', 'okay', 'k', 'lol', 'idk',
    'bruh', 'wyd', 'yes', 'no', 'nah', 'ye', 'cool', 'nice', 'hm', 'hmm',
  ]);
  if (wordCount <= 2 && (dryWords.has(lower.replace(/[!?.]/g, '')) || trimmed.length <= 7)) {
    const delta = persona === 'critic' ? -4 : 3;
    return {
      rizzDelta: delta,
      verdict: persona === 'critic' ? 'Dry Text Penalty' : 'NPC Energy',
      feedbackTip: 'One-worders starve the convo. Give a bold take, comeback, or story hook.',
      scores: { wit: 3, confidence: 4, engagement: 2, originality: 2 },
      tier: 'dry',
    };
  }

  // 4-axis rubric (0–10 each)
  let wit = 5;
  let confidence = 5;
  let engagement = 5;
  let originality = 5;

  // Wit signals: slang fluency, humor markers, contrast/twist words
  if (/\b(aura|rizz|sigma|locked in|cooked|fanum|ohio|skibidi|no cap|fr|delulu|valid|mid|bussin|bet|mewing|ratio|glazing|npc)\b/i.test(lower)) {
    wit += 2;
    originality += 1;
  }
  if (/\b(honestly|plot twist|technically|literally|imagine|meanwhile|lowkey|highkey|convince|guarantee|defend)\b/i.test(lower)) {
    wit += 2;
  }
  if (/[!?]/.test(trimmed)) {
    confidence += 1;
    engagement += 1;
  }
  if (/\?/.test(trimmed)) {
    engagement += 3;
  }

  // Confidence signals: decisive phrasing vs hedging
  if (/\b(i guarantee|watch me|easy|obviously|no doubt|first try|cleared|locked in|bet)\b/i.test(lower)) {
    confidence += 3;
  }
  if (/\b(maybe|i guess|sorry|idk|kind of|sort of|um|uh)\b/i.test(lower)) {
    confidence -= 2;
  }

  // Depth & originality signals
  if (wordCount >= 7) {
    engagement += 2;
    originality += 2;
  }
  if (wordCount >= 14) {
    wit += 1;
    originality += 2;
  }
  if (chatMode === 'roast' && /\b(ringtone|sleep|cooked|ratio|aura|mid|npc|default|haircut|wifi|battery)\b/i.test(lower)) {
    wit += 2;
    confidence += 2;
  }
  if (chatMode === 'scenario' && wordCount >= 8) {
    wit += 1;
    confidence += 2;
  }

  if (persona === 'critic') {
    wit = Math.max(1, wit - 1);
    originality = Math.max(1, originality - 1);
  }

  const scores: RizzBreakdownScores = {
    wit: Math.max(1, Math.min(10, wit)),
    confidence: Math.max(1, Math.min(10, confidence)),
    engagement: Math.max(1, Math.min(10, engagement)),
    originality: Math.max(1, Math.min(10, originality)),
  };

  const totalScore = scores.wit + scores.confidence + scores.engagement + scores.originality; // 4 to 40
  let rizzDelta = Math.round((totalScore / 40) * 32) + (chatMode !== 'free' ? 3 : 0);
  if (persona === 'critic') rizzDelta -= 2;
  rizzDelta = Math.max(6, Math.min(35, rizzDelta));

  if (rizzDelta >= 27) {
    return {
      rizzDelta,
      verdict: chatMode === 'roast' ? 'Lethal Comeback' : 'Unspoken Rizz',
      feedbackTip: 'High wit, sharp confidence, and strong conversational pull—massive aura surge.',
      scores,
      tier: 'great',
    };
  }
  if (rizzDelta >= 19) {
    return {
      rizzDelta,
      verdict: chatMode === 'scenario' ? 'Smooth Save' : 'W Banter',
      feedbackTip: 'You kept the vibe moving with real personality—clean aura gain.',
      scores,
      tier: 'great',
    };
  }
  return {
    rizzDelta,
    verdict: 'Lowkey Valid',
    feedbackTip: 'Good foundation. Add a punchier twist or ask a sharp question to break +25 XP.',
    scores,
    tier: 'good',
  };
}

function handleSlangDefinitionOrQuiz(
  lower: string,
  history: HistoryTurn[],
  persona: 'chill' | 'critic' | 'brainrot'
): { reply: string; topicTag: string } | null {
  // Check if user asks for a quiz
  if (/\b(quiz me|slang quiz|test my slang|test me)\b/i.test(lower)) {
    const quizCandidates = [
      `Bet, quick Slang Quiz: if your friend takes three fries off your plate without asking and calls it a "tax", what is that move called? Answer fast to keep your aura!`,
      `Locked in—here's a Slang Quiz: what do you call someone who over-hypes or flatters somebody way too hard just to get clout? Drop the exact word!`,
      `Alright, Slang Quiz check: your buddy says something is "mid" and you're "cooked". Translate both in one smooth sentence to claim W aura!`,
    ];
    return {
      reply: pickFreshResponse(quizCandidates, history),
      topicTag: 'Slang Quiz',
    };
  }

  // Check if user asks what a slang term means
  if (/\b(what does|what is|define|meaning of|explain)\b/i.test(lower)) {
    for (const [term, meaning] of Object.entries(SLANG_DICTIONARY)) {
      if (term.length >= 2 && lower.includes(term)) {
        const display = term.charAt(0).toUpperCase() + term.slice(1);
        const reply =
          persona === 'brainrot'
            ? `"${display}" literally means: ${meaning} Now lock in and use it in a sentence so I can rate your rizz, no cap!`
            : `"${display}" means: ${meaning} Try dropping it in a comeback next turn—it's lowkey effortless once you get the timing.`;
        return { reply, topicTag: `Slang: ${display}` };
      }
    }
  }

  return null;
}

export function generateLocalRizzTurn(params: {
  message: string;
  history: HistoryTurn[];
  persona: 'chill' | 'critic' | 'brainrot';
  chatMode?: 'free' | 'roast' | 'scenario';
  currentLevel: number;
  currentLevelName: string;
}): LocalChatPayload {
  const {
    message,
    history,
    persona,
    chatMode = 'free',
    currentLevel,
    currentLevelName,
  } = params;
  const lower = message.toLowerCase();
  const memory = extractUserMemory(history);
  const focus = extractFocusPhrase(message);
  const scoring = scoreConversationTurn(message, history, persona, chatMode);

  const nameCallout = memory.name ? `${memory.name}, ` : '';
  const levelFlex =
    currentLevel >= 5
      ? persona === 'critic'
        ? `Coming from a Level ${currentLevel} (${currentLevelName}), I actually expect elite bars. `
        : `Big ${currentLevelName} energy right there—`
      : '';

  // 1. Check Slang Quiz or Definition intent
  const slangHit = handleSlangDefinitionOrQuiz(lower, history, persona);
  if (slangHit && scoring.tier !== 'rude' && scoring.tier !== 'repeat') {
    return {
      reply: slangHit.reply,
      rizzDelta: scoring.rizzDelta,
      verdict: scoring.verdict,
      feedbackTip: scoring.feedbackTip,
      scores: scoring.scores,
      topicTag: slangHit.topicTag,
      slangBreakdown: extractSlangBreakdown(slangHit.reply),
      engine: 'local',
    };
  }

  // 2. Handle Repeat / Rude / Dry fast paths
  if (scoring.tier === 'repeat') {
    const reply = pickFreshResponse(
      [
        `${nameCallout}you literally just pasted that same line. Zero originality—you're cooked if you run a script on me, no cap.`,
        `Deja vu hit hard right there. Switch up the flow and give me something fresh—don't go full NPC on me.`,
      ],
      history
    );
    return {
      reply,
      rizzDelta: scoring.rizzDelta,
      verdict: scoring.verdict,
      feedbackTip: scoring.feedbackTip,
      scores: scoring.scores,
      topicTag: 'Repeat Check',
      slangBreakdown: extractSlangBreakdown(reply),
      engine: 'local',
    };
  }

  if (scoring.tier === 'rude') {
    const reply = pickFreshResponse(
      [
        `${nameCallout}that's pure negative aura—crashing out for zero reason only cooks your own score. Flip it into real wit and try again.`,
        `Whoa, chill before you crash out. Hostile vibes get an instant L here—lock in and bring actual banter.`,
      ],
      history
    );
    return {
      reply,
      rizzDelta: scoring.rizzDelta,
      verdict: scoring.verdict,
      feedbackTip: scoring.feedbackTip,
      scores: scoring.scores,
      topicTag: 'Vibe Check',
      slangBreakdown: extractSlangBreakdown(reply),
      engine: 'local',
    };
  }

  if (scoring.tier === 'dry') {
    const reply = pickFreshResponse(
      persona === 'critic'
        ? [
            `${nameCallout}a two-word text? That's peak NPC behavior. Tell me something weird, bold, or impressive—or stay Level 1 forever.`,
            `Dry text detected. You can't farm aura with single-syllable replies—give me a real hot take.`,
          ]
        : [
            `${nameCallout}lowkey a dry opener, fr. Give me a story, a wild opinion, or challenge me to a Roast Battle so we can actually cook.`,
            `Valid check-in, slightly NPC energy though. Say less and hit me with your boldest take of the week.`,
          ],
      history
    );
    return {
      reply,
      rizzDelta: scoring.rizzDelta,
      verdict: scoring.verdict,
      feedbackTip: scoring.feedbackTip,
      scores: scoring.scores,
      topicTag: 'Dry Opener',
      slangBreakdown: extractSlangBreakdown(reply),
      engine: 'local',
    };
  }

  // 3. Roast Battle Mode
  if (chatMode === 'roast') {
    const roastResponses =
      persona === 'critic'
        ? [
            `${levelFlex}Wait—that actually had sting, I'll give you that. Still, your Wi-Fi takes 3 business days to load a comeback, so step it up. What else you got?`,
            `${nameCallout}cute attempt, not quite lethal though. You type like you still double-click hyperlinks—lock in and clap back harder!`,
          ]
        : persona === 'brainrot'
          ? [
              `OHHH chat is this real?! You actually tried to ratio me! Respect the hustle, but your aura still smells like warm tap water in Ohio—hit me back!`,
              `Let him cook!! That roast had mewing-level sharpness, no cap. Counter-roast: you definitely remind the teacher about homework—defend yourself!`,
            ]
          : [
              `Okay ${nameCallout}that clapback was lowkey bussin, I felt the heat! My turn: you look like you say "who's there" to a ringtone—your move.`,
              `W roast, fr! You're locked in today, though your sleep schedule probably looks like a horror movie. Drop your next bar!`,
            ];
    const reply = pickFreshResponse(roastResponses, history);
    return {
      reply,
      rizzDelta: scoring.rizzDelta,
      verdict: scoring.verdict,
      feedbackTip: scoring.feedbackTip,
      scores: scoring.scores,
      topicTag: 'Roast Duel',
      slangBreakdown: extractSlangBreakdown(reply),
      engine: 'local',
    };
  }

  // 4. Scenario Simulator Mode
  if (chatMode === 'scenario') {
    const scenarioFocus = focus ? `that "${focus}" situation` : 'that scenario';
    const scenarioReplies = [
      `${levelFlex}Handling ${scenarioFocus} like that takes serious main character poise, no cap. Next curveball: your boss or teacher just saw you do it and raised an eyebrow—what's your one-line recovery?`,
      `${nameCallout}that's a clean save on ${scenarioFocus}—zero panic, pure unspoken rizz. Twist: now someone asks "wait, did you mean to do that?" How do you play it off?`,
      `Valid play on ${scenarioFocus}, fr. You dodged getting cooked cleanly. Ready for round two? Pitch your friend group on an impromptu 11pm taco run using pure aura.`,
    ];
    const reply = pickFreshResponse(scenarioReplies, history);
    return {
      reply,
      rizzDelta: scoring.rizzDelta,
      verdict: scoring.verdict,
      feedbackTip: scoring.feedbackTip,
      scores: scoring.scores,
      topicTag: focus ? `Scenario · ${focus}` : 'Scenario Sim',
      slangBreakdown: extractSlangBreakdown(reply),
      engine: 'local',
    };
  }

  // 5. Context-Aware Free Chat (Name introductions, Topics, Interests, Questions)
  let topicTag = focus ? focus.charAt(0).toUpperCase() + focus.slice(1) : 'General Banter';
  let candidates: string[] = [];

  const justIntroduced = message.match(/\b(?:my name is|i'm|i am|call me)\s+([A-Za-z]{2,15})\b/i);
  if (justIntroduced && !/\b(good|fine|tired|hungry|cooked|locked|ready)\b/i.test(justIntroduced[1])) {
    const userName = justIntroduced[1].charAt(0).toUpperCase() + justIntroduced[1].slice(1).toLowerCase();
    topicTag = `Met ${userName}`;
    candidates = [
      `Bet, locked you in as ${userName}—honestly that's a high-aura name, no cap. What's something you're obsessed with right now that people think is mid?`,
      `Say less, ${userName}. Respect the introduction, fr—way better than dropping a dry "hey". Tell me a wild opinion you'll defend with zero hesitation.`,
    ];
  } else if (/\b(coffee|morning|routine|snooze|sleep|2am|early|alarm)\b/i.test(lower)) {
    topicTag = 'Daily Grind';
    candidates = [
      `${levelFlex}${nameCallout}iced coffee and zero snoozes is straight sigma discipline, fr. Are you actually productive after or just vibing like a main character?`,
      `Being locked in before noon is rare these days, no cap—that's valid. What's the one habit that keeps your aura from getting cooked?`,
    ];
  } else if (/\b(pizza|pineapple|fries|food|fanum|eat|snack|taco|burger)\b/i.test(lower)) {
    topicTag = 'Food Lore';
    candidates = [
      `${levelFlex}getting Fanum taxed on your fries is an automatic declaration of war, no cap. Tax their drink back immediately—what's your undefeated go-to meal?`,
      `Look, pineapple on pizza is either bussin or straight from Ohio depending on who's cooking. Add spicy jalapeños and let him cook—you rocking with that combo?`,
    ];
  } else if (/\b(code|coding|tech|ai|app|build|game|gaming|valorant|minecraft|chess)\b/i.test(lower)) {
    topicTag = 'Tech & Gaming';
    candidates = [
      `${levelFlex}${nameCallout}grinding ${focus ?? 'builds'} at peak focus is pure locked-in energy, fr. What's your cleanest clutch or project win lately?`,
      `Now we're talking real lore—no cap, ${focus ?? 'that grind'} separates the main characters from the NPCs. Are you carrying the squad or solo queueing?`,
    ];
  } else if (/\b(school|project|work|taxes|study|exam|math|homework|class)\b/i.test(lower)) {
    topicTag = 'Work & Study';
    candidates = [
      `${levelFlex}taxes and group projects are literally the ultimate Fanum tax on your energy, fr. Stay locked in though—are you carrying the team right now?`,
      `Valid hustle, no cap. Surviving ${focus ?? 'that grind'} without crashing out is +500 aura by itself—what's keeping you sane?`,
    ];
  } else if (/\b(waiter|you too|awkward|park|parking|embarrass)\b/i.test(lower)) {
    topicTag = 'Social Save';
    candidates = [
      `${levelFlex}first-try parallel parking in front of spectators is literal unspoken rizz, no cap. Did you hit the casual slow walk away without looking back?`,
      `Saying "you too" to a waiter only cooks your aura if you panic—just grin and double down with "we both eating good today", instant W recovery!`,
    ];
  } else if (memory.interests.length > 0 && Math.random() < 0.35) {
    const remembered = memory.interests[memory.interests.length - 1];
    topicTag = `Callback · ${remembered}`;
    candidates = [
      `${levelFlex}${nameCallout}combining that take with your ${remembered} energy is actually lowkey brilliant, fr. Keep cooking—what's your boldest move next?`,
      `Still thinking about how you're into ${remembered}—now drop a take on ${focus ?? 'that'} and watch the aura meter climb, no cap!`,
    ];
  } else if (focus) {
    topicTag = focus.charAt(0).toUpperCase() + focus.slice(1);
    candidates =
      persona === 'critic'
        ? [
            `${levelFlex}${nameCallout}bringing up "${focus}" actually shows you're not running NPC dialogue. Still, defend why ${focus} isn't mid—let's see your real persuasion skills.`,
            `Okay, "${focus}" has potential, I won't lie. Give me your sharpest one-sentence pitch on why ${focus} deserves top-tier aura.`,
          ]
        : persona === 'brainrot'
          ? [
              `${levelFlex}wait—"${focus}" is actually bussin lore, chat is this real?! No cap, you're cooking right now—what's the wildest twist about ${focus}?`,
              `Locked in on "${focus}", fr! That's pure sigma taste—unless it went sideways in Ohio, which I need to hear about immediately!`,
            ]
          : [
              `${levelFlex}${nameCallout}"${focus}" is lowkey a valid topic, no cap. Let him cook—what got you thinking about ${focus} today?`,
              `It's giving main character curiosity bringing up "${focus}", fr. Pitch me your hottest take on ${focus} and let's see if it stacks aura!`,
            ];
  } else {
    candidates = [
      `${levelFlex}${nameCallout}that's clean banter, no cap. Keep the streak alive—hit me with a hot take or switch to Roast Battle if you're feeling bold.`,
      `Lowkey valid energy right there, fr. What's the most unhinged win you've pulled off this week?`,
    ];
  }

  const reply = pickFreshResponse(candidates, history);

  return {
    reply,
    rizzDelta: scoring.rizzDelta,
    verdict: scoring.verdict,
    feedbackTip: scoring.feedbackTip,
    scores: scoring.scores,
    topicTag,
    slangBreakdown: extractSlangBreakdown(reply),
    engine: 'local',
  };
}
