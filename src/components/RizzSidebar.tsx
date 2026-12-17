import { Volume2, VolumeX, Flame, TrendingUp } from 'lucide-react';
import {
  PERSONAS,
  getNextTier,
  getTierForXp,
  getTierProgressPercent,
  type PersonaId,
  type ChatMessage,
} from '../types/rizz.ts';
import { PersonaAvatar } from './PersonaAvatar.tsx';

interface RizzSidebarProps {
  auraXp: number;
  streak: number;
  bestStreak: number;
  totalMessages: number;
  persona: PersonaId;
  onSelectPersona: (persona: PersonaId) => void;
  lastBotFeedback: ChatMessage | null;
  muted: boolean;
  onToggleMute: () => void;
}

export function RizzSidebar({
  auraXp,
  streak,
  bestStreak,
  totalMessages,
  persona,
  onSelectPersona,
  lastBotFeedback,
  muted,
  onToggleMute,
}: RizzSidebarProps) {
  const currentTier = getTierForXp(auraXp);
  const nextTier = getNextTier(currentTier.level);
  const progressPercent = getTierProgressPercent(auraXp);
  const activePersona = PERSONAS[persona];
  const xpNeeded = nextTier ? Math.max(0, nextTier.minXp - auraXp) : 0;

  const scores = lastBotFeedback?.scores;
  const scoreRows = scores
    ? [
        { label: 'Wit', value: scores.wit },
        { label: 'Confidence', value: scores.confidence },
        { label: 'Engagement', value: scores.engagement },
        { label: 'Originality', value: scores.originality },
      ]
    : null;

  return (
    <aside className="flex flex-col gap-5">
      {/* Rizz Level & Aura Meter */}
      <section className="rounded-2xl bg-[#131722] border border-white/10 p-5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            Level {currentTier.level} / 7
          </span>
          <span className="font-mono text-xs text-lime-400 tabular-nums">
            {auraXp} Aura XP
          </span>
        </div>

        <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-50">
          {currentTier.name}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
          {currentTier.tagline}
        </p>

        {/* Progress Bar */}
        <div className="mt-5">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-lime-400 transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
            <span>{progressPercent}% to next rank</span>
            <span>{nextTier ? `${xpNeeded} XP left` : 'Max Rank'}</span>
          </div>
        </div>

        {/* Clean Unboxed Stats Metadata */}
        <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-300 font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-lime-400" />
            {streak} streak
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{bestStreak} best</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{totalMessages} turns</span>
        </div>
      </section>

      {/* Persona Selector */}
      <section className="rounded-2xl bg-[#131722] border border-white/10 p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Conversation Vibe
          </h3>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer py-1 px-2 rounded-md hover:bg-white/5"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Muted' : 'Sound on'}</span>
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Select chatbot persona"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0D12] border border-white/[0.06]"
        >
          {(Object.keys(PERSONAS) as PersonaId[]).map((id) => {
            const item = PERSONAS[id];
            const active = persona === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectPersona(id)}
                className={`px-2 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap truncate cursor-pointer ${
                  active
                    ? 'bg-lime-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.roleLabel}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-3">
          <PersonaAvatar
            src={activePersona.avatarUrl}
            alt={`${activePersona.name} (${activePersona.roleLabel})`}
            size="md"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-slate-100">{activePersona.name}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-xs text-slate-400">{activePersona.roleLabel}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {activePersona.description}
            </p>
          </div>
        </div>
      </section>

      {/* Latest 4-Axis Aura Readout */}
      <section className="rounded-2xl bg-[#131722] border border-white/10 p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-100 inline-flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-lime-400" />
            <span>4-Axis Aura Readout</span>
          </h3>
          {lastBotFeedback?.rizzDelta !== undefined && (
            <span
              className={`font-mono text-xs font-semibold tabular-nums ${
                lastBotFeedback.rizzDelta > 0
                  ? 'text-lime-400'
                  : lastBotFeedback.rizzDelta < 0
                    ? 'text-rose-400'
                    : 'text-slate-400'
              }`}
            >
              {lastBotFeedback.rizzDelta > 0
                ? `+${lastBotFeedback.rizzDelta} XP`
                : `${lastBotFeedback.rizzDelta} XP`}
            </span>
          )}
        </div>

        {lastBotFeedback?.feedbackTip ? (
          <div className="mt-3 space-y-3">
            <div>
              <p className="text-xs font-semibold text-slate-100">
                {lastBotFeedback.verdict}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {lastBotFeedback.feedbackTip}
              </p>
            </div>

            {scoreRows && (
              <div className="pt-3 border-t border-white/[0.08] space-y-2">
                {scoreRows.map((row) => (
                  <div key={row.label} className="flex items-center gap-2.5 text-xs">
                    <span className="w-20 text-slate-400 shrink-0">{row.label}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-lime-400 transition-all duration-300"
                        style={{ width: `${row.value * 10}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono text-slate-300 tabular-nums shrink-0">
                      {row.value}/10
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Every reply is graded across Wit, Confidence, Engagement, and Originality.
          </p>
        )}
      </section>
    </aside>
  );
}
