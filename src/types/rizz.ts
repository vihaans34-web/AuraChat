import avatarChillHomie from '../assets/images/avatar_chill_homie_1797384834694.jpg';
import avatarToughCritic from '../assets/images/avatar_tough_critic_1797384835973.jpg';
import avatarBrainrotMode from '../assets/images/avatar_brainrot_mode_1797384832831.jpg';

export type PersonaId = 'chill' | 'critic' | 'brainrot';
export type ChatMode = 'free' | 'roast' | 'scenario';

export interface SlangItem {
  term: string;
  meaning: string;
}

export interface RizzBreakdownScores {
  wit: number;
  confidence: number;
  engagement: number;
  originality: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  timestamp: string;
  rizzDelta?: number;
  verdict?: string;
  feedbackTip?: string;
  scores?: RizzBreakdownScores;
  topicTag?: string;
  slangBreakdown?: SlangItem[];
  persona?: PersonaId;
  mode?: ChatMode;
}

export interface RizzTier {
  level: number;
  name: string;
  minXp: number;
  maxXp: number | null;
  tagline: string;
  unlockNote: string;
}

export interface PersonaConfig {
  id: PersonaId;
  name: string;
  roleLabel: string;
  avatarUrl: string;
  greeting: string;
  description: string;
  starterPrompts: string[];
}

export interface ChatModeConfig {
  id: ChatMode;
  label: string;
  shortDesc: string;
  prompts: string[];
}

export interface UnlockedSlangEntry {
  term: string;
  meaning: string;
  discoveredAt: string;
  count: number;
}

export const RIZZ_TIERS: RizzTier[] = [
  {
    level: 1,
    name: 'NPC Energy',
    minXp: 0,
    maxXp: 99,
    tagline: 'Fresh spawn in the chat. Prove you are not running default dialogue.',
    unlockNote: 'Starter tier · Basic banter unlocked',
  },
  {
    level: 2,
    name: 'Lowkey Valid',
    minXp: 100,
    maxXp: 249,
    tagline: 'You stopped sending dry one-worders and actually caught a vibe.',
    unlockNote: 'Bot drops warmer co-signs and sharper jokes',
  },
  {
    level: 3,
    name: 'Certified Chill',
    minXp: 250,
    maxXp: 449,
    tagline: 'Zero tryhard energy. Conversations flow naturally.',
    unlockNote: 'Unlocked deeper banter & cultural callbacks',
  },
  {
    level: 4,
    name: 'W Rizzler',
    minXp: 450,
    maxXp: 699,
    tagline: 'Consistent comedic timing and clean comebacks every turn.',
    unlockNote: 'High-aura multiplier vibes from the bot',
  },
  {
    level: 5,
    name: 'Unspoken Rizz',
    minXp: 700,
    maxXp: 999,
    tagline: 'Effortless presence. You barely even have to try and it lands.',
    unlockNote: 'Bot treats you like a certified main character',
  },
  {
    level: 6,
    name: 'Peak Sigma',
    minXp: 1000,
    maxXp: 1399,
    tagline: 'Locked in 100%. Every reply hits like a viral clip.',
    unlockNote: 'Elite tier respect across all personas',
  },
  {
    level: 7,
    name: 'Infinite Aura',
    minXp: 1400,
    maxXp: null,
    tagline: 'Maximum prestige. The chat literally bends to your gravitational aura.',
    unlockNote: 'Top rank achieved · Legendary status',
  },
];

export const CHAT_MODES: Record<ChatMode, ChatModeConfig> = {
  free: {
    id: 'free',
    label: 'Free Chat',
    shortDesc: 'Adaptive banter, slang coaching, and topic memory.',
    prompts: [
      'Rate my morning routine: iced coffee and zero alarm snoozes.',
      'Explain what "locked in" means and quiz me on a slang word.',
      'My friend ate half my fries and called it Fanum tax—help me plot.',
    ],
  },
  roast: {
    id: 'roast',
    label: 'Roast Battle',
    shortDesc: 'Trade playful comebacks. Sharp clapbacks earn bonus XP.',
    prompts: [
      'Give me your best roast—I guarantee my comeback clears yours.',
      'You look like you use default ringtones and still lose aura.',
      'Hit me with a roast about my sleep schedule, let us cook.',
    ],
  },
  scenario: {
    id: 'scenario',
    label: 'Scenario Sim',
    shortDesc: 'Roleplay tricky social moments and get graded on smooth saves.',
    prompts: [
      'Scenario: I waved back at someone who was waving behind me. Save my aura.',
      'Scenario: I left a friend on read for 4 days. Write a smooth reply.',
      'Scenario: Defend pineapple on pizza in front of a tough crowd.',
    ],
  },
};

export const PERSONAS: Record<PersonaId, PersonaConfig> = {
  chill: {
    id: 'chill',
    name: 'Kai',
    roleLabel: 'Chill Homie',
    avatarUrl: avatarChillHomie,
    greeting:
      "Yo, welcome in. I remember what we talk about, decode every slang drop, and grade your wit across 4 axes. What's the move today?",
    description: 'Relaxed banter, remembers your stories, and hypes clever jokes.',
    starterPrompts: CHAT_MODES.free.prompts,
  },
  critic: {
    id: 'critic',
    name: 'Vance',
    roleLabel: 'Tough Critic',
    avatarUrl: avatarToughCritic,
    greeting:
      "Don't bring mid openers or copy-paste lines here. I score Wit, Confidence, Engagement, and Originality—earn your aura or get cooked.",
    description: 'Strict grading on dry replies; massive XP payouts for real wit.',
    starterPrompts: [
      'Convince me why pineapple on pizza deserves positive aura.',
      'Give me your most brutally honest take on group projects.',
      'I just parallel parked on the first try with people watching.',
    ],
  },
  brainrot: {
    id: 'brainrot',
    name: 'Zeke',
    roleLabel: 'Brainrot Mode',
    avatarUrl: avatarBrainrotMode,
    greeting:
      'Chat is this real?? You just spawned in Ohio’s finest lobby. Try Roast Battle, Scenario Sim, or drop a W take to stack infinite aura!',
    description: 'Maximum Gen Alpha slang density, roast duels, and pure internet lore.',
    starterPrompts: [
      'Who wins in a 1v1: someone locked in at 2am or a morning person?',
      'Quiz me on Gen Alpha slang—no cap I know all of them.',
      'Explain taxes to me like I only understand aura points.',
    ],
  },
};

export function getTierForXp(xp: number): RizzTier {
  const safeXp = Math.max(0, xp);
  for (let i = RIZZ_TIERS.length - 1; i >= 0; i--) {
    if (safeXp >= RIZZ_TIERS[i].minXp) {
      return RIZZ_TIERS[i];
    }
  }
  return RIZZ_TIERS[0];
}

export function getNextTier(currentLevel: number): RizzTier | null {
  return RIZZ_TIERS.find((t) => t.level === currentLevel + 1) ?? null;
}

export function getTierProgressPercent(xp: number): number {
  const tier = getTierForXp(xp);
  if (tier.maxXp === null) {
    return 100;
  }
  const span = tier.maxXp - tier.minXp + 1;
  const gained = Math.max(0, xp - tier.minXp);
  return Math.min(100, Math.round((gained / span) * 100));
}
