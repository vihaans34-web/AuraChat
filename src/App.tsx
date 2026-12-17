import { useEffect, useMemo, useState } from 'react';
import { ChatWorkspace } from './components/ChatWorkspace.tsx';
import { RizzSidebar } from './components/RizzSidebar.tsx';
import { RizzTiersView } from './components/RizzTiersView.tsx';
import { SlangVaultView } from './components/SlangVaultView.tsx';
import {
  PERSONAS,
  getTierForXp,
  type ChatMessage,
  type ChatMode,
  type PersonaId,
  type RizzBreakdownScores,
  type RizzTier,
  type SlangItem,
  type UnlockedSlangEntry,
} from './types/rizz.ts';
import { playAuraGainSound, playLevelUpSound } from './utils/sound.ts';

type ActiveTab = 'chat' | 'tiers' | 'vault';

interface PersistedState {
  auraXp: number;
  streak: number;
  bestStreak: number;
  totalMessages: number;
  persona: PersonaId;
  chatMode: ChatMode;
  threads: Record<PersonaId, ChatMessage[]>;
  discoveredSlang: UnlockedSlangEntry[];
  muted: boolean;
}

const STORAGE_KEY = 'aurachat_rizz_state_v1';

function formatTime(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function createGreetingMessage(persona: PersonaId): ChatMessage {
  return {
    id: `greeting-${persona}-${Date.now()}`,
    role: 'bot',
    text: PERSONAS[persona].greeting,
    timestamp: formatTime(),
    persona,
  };
}

function createInitialState(): PersistedState {
  return {
    auraXp: 0,
    streak: 0,
    bestStreak: 0,
    totalMessages: 0,
    persona: 'chill',
    chatMode: 'free',
    threads: {
      chill: [createGreetingMessage('chill')],
      critic: [createGreetingMessage('critic')],
      brainrot: [createGreetingMessage('brainrot')],
    },
    discoveredSlang: [],
    muted: false,
  };
}

function loadState(): PersistedState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const fallback = createInitialState();
    return {
      auraXp: typeof parsed.auraXp === 'number' && parsed.auraXp >= 0 ? parsed.auraXp : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0
          ? parsed.bestStreak
          : 0,
      totalMessages:
        typeof parsed.totalMessages === 'number' && parsed.totalMessages >= 0
          ? parsed.totalMessages
          : 0,
      persona:
        parsed.persona === 'critic' || parsed.persona === 'brainrot'
          ? parsed.persona
          : 'chill',
      chatMode:
        parsed.chatMode === 'roast' || parsed.chatMode === 'scenario'
          ? parsed.chatMode
          : 'free',
      threads: {
        chill:
          Array.isArray(parsed.threads?.chill) && parsed.threads.chill.length > 0
            ? parsed.threads.chill
            : fallback.threads.chill,
        critic:
          Array.isArray(parsed.threads?.critic) && parsed.threads.critic.length > 0
            ? parsed.threads.critic
            : fallback.threads.critic,
        brainrot:
          Array.isArray(parsed.threads?.brainrot) && parsed.threads.brainrot.length > 0
            ? parsed.threads.brainrot
            : fallback.threads.brainrot,
      },
      discoveredSlang: Array.isArray(parsed.discoveredSlang)
        ? parsed.discoveredSlang
        : [],
      muted: Boolean(parsed.muted),
    };
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [levelUpBanner, setLevelUpBanner] = useState<RizzTier | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const activeMessages = state.threads[state.persona];

  const lastBotFeedback = useMemo(() => {
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const msg = activeMessages[i];
      if (msg.role === 'bot' && msg.rizzDelta !== undefined) {
        return msg;
      }
    }
    return null;
  }, [activeMessages]);

  function handleSelectPersona(nextPersona: PersonaId) {
    setError(null);
    setState((prev) => ({
      ...prev,
      persona: nextPersona,
    }));
  }

  function handleSelectMode(nextMode: ChatMode) {
    setError(null);
    setState((prev) => ({
      ...prev,
      chatMode: nextMode,
    }));
  }

  function handleNewChat() {
    setError(null);
    setLevelUpBanner(null);
    setState((prev) => ({
      ...prev,
      threads: {
        ...prev.threads,
        [prev.persona]: [createGreetingMessage(prev.persona)],
      },
    }));
    setActiveTab('chat');
  }

  function handleToggleMute() {
    setState((prev) => ({
      ...prev,
      muted: !prev.muted,
    }));
  }

  async function handleSendMessage(text: string) {
    const targetPersona = state.persona;
    const targetMode = state.chatMode;
    const currentTier = getTierForXp(state.auraXp);
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: 'user',
      text,
      timestamp: formatTime(),
    };

    const priorThread = state.threads[targetPersona];

    setError(null);
    setIsSending(true);
    setState((prev) => ({
      ...prev,
      threads: {
        ...prev.threads,
        [targetPersona]: [...prev.threads[targetPersona], userMessage],
      },
    }));

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: priorThread.slice(-12).map((m) => ({
            role: m.role,
            text: m.text,
          })),
          persona: targetPersona,
          chatMode: targetMode,
          currentLevel: currentTier.level,
          currentLevelName: currentTier.name,
          currentXp: state.auraXp,
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        rizzDelta?: number;
        verdict?: string;
        feedbackTip?: string;
        scores?: RizzBreakdownScores;
        topicTag?: string;
        slangBreakdown?: SlangItem[];
        engine?: 'gemini' | 'local';
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || 'Could not reach the chat server.');
      }

      const rizzDelta =
        typeof payload.rizzDelta === 'number' ? payload.rizzDelta : 10;
      const botMessage: ChatMessage = {
        id: `bot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'bot',
        text: payload.reply || 'Lowkey speechless, run that back.',
        timestamp: formatTime(),
        rizzDelta,
        verdict: payload.verdict || 'Valid Vibes',
        feedbackTip: payload.feedbackTip || 'Keep the banter flowing.',
        scores: payload.scores,
        topicTag: payload.topicTag,
        slangBreakdown: Array.isArray(payload.slangBreakdown)
          ? payload.slangBreakdown
          : [],
        persona: targetPersona,
        mode: targetMode,
        engine: payload.engine === 'local' ? 'local' : 'gemini',
      };

      setState((prev) => {
        const prevTier = getTierForXp(prev.auraXp);
        const nextXp = Math.max(0, prev.auraXp + rizzDelta);
        const nextTier = getTierForXp(nextXp);
        const nextStreak = rizzDelta > 0 ? prev.streak + 1 : 0;
        const nextBestStreak = Math.max(prev.bestStreak, nextStreak);

        if (nextTier.level > prevTier.level) {
          setLevelUpBanner(nextTier);
          playLevelUpSound(prev.muted);
        } else if (rizzDelta >= 12) {
          playAuraGainSound(prev.muted);
        }

        const updatedSlang = [...prev.discoveredSlang];
        for (const item of botMessage.slangBreakdown ?? []) {
          const existingIdx = updatedSlang.findIndex(
            (s) => s.term.toLowerCase() === item.term.toLowerCase()
          );
          if (existingIdx >= 0) {
            updatedSlang[existingIdx] = {
              ...updatedSlang[existingIdx],
              count: updatedSlang[existingIdx].count + 1,
              meaning: item.meaning || updatedSlang[existingIdx].meaning,
            };
          } else {
            updatedSlang.unshift({
              term: item.term,
              meaning: item.meaning,
              discoveredAt: new Date().toISOString(),
              count: 1,
            });
          }
        }

        return {
          ...prev,
          auraXp: nextXp,
          streak: nextStreak,
          bestStreak: nextBestStreak,
          totalMessages: prev.totalMessages + 1,
          discoveredSlang: updatedSlang,
          threads: {
            ...prev.threads,
            [targetPersona]: [...prev.threads[targetPersona], botMessage],
          },
        };
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Something went wrong sending your message.';
      setError(message);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100 flex flex-col">
      {/* Top Bar Contract: Brand wordmark — Nav links — 1 primary action */}
      <header className="border-b border-white/10 bg-[#0B0D12]">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#chat"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('chat');
            }}
            className="font-display text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            AuraChat
          </a>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 sm:gap-8 text-sm font-medium"
          >
            {(
              [
                { id: 'chat', label: 'Chat' },
                { id: 'tiers', label: 'Rizz Tiers' },
                { id: 'vault', label: 'Slang Vault' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-lime-400 text-slate-50'
                      : 'border-transparent text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNewChat}
              className="rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-semibold text-xs px-4 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Chat
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-6">
        {activeTab === 'chat' && (
          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
            <RizzSidebar
              auraXp={state.auraXp}
              streak={state.streak}
              bestStreak={state.bestStreak}
              totalMessages={state.totalMessages}
              persona={state.persona}
              onSelectPersona={handleSelectPersona}
              lastBotFeedback={lastBotFeedback}
              muted={state.muted}
              onToggleMute={handleToggleMute}
            />

            <ChatWorkspace
              messages={activeMessages}
              persona={state.persona}
              chatMode={state.chatMode}
              onSelectMode={handleSelectMode}
              isSending={isSending}
              error={error}
              onDismissError={() => setError(null)}
              levelUpBanner={levelUpBanner}
              onDismissLevelUp={() => setLevelUpBanner(null)}
              onSendMessage={handleSendMessage}
            />
          </div>
        )}

        {activeTab === 'tiers' && (
          <RizzTiersView
            auraXp={state.auraXp}
            onBackToChat={() => setActiveTab('chat')}
          />
        )}

        {activeTab === 'vault' && (
          <SlangVaultView
            discoveredSlang={state.discoveredSlang}
            onBackToChat={() => setActiveTab('chat')}
          />
        )}
      </main>
    </div>
  );
}
