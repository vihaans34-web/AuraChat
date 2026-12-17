import { Check, Lock, ArrowRight } from 'lucide-react';
import {
  RIZZ_TIERS,
  getTierForXp,
  getTierProgressPercent,
} from '../types/rizz.ts';

interface RizzTiersViewProps {
  auraXp: number;
  onBackToChat: () => void;
}

export function RizzTiersView({ auraXp, onBackToChat }: RizzTiersViewProps) {
  const currentTier = getTierForXp(auraXp);
  const progressPercent = getTierProgressPercent(auraXp);

  return (
    <section className="mx-auto max-w-4xl py-2 space-y-6">
      {/* Header Summary */}
      <div className="rounded-2xl bg-[#131722] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs text-lime-400 tabular-nums">
            Current Rank · Level {currentTier.level} of {RIZZ_TIERS.length}
          </span>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-50">
            {currentTier.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-xl">
            Every sharp, funny, or engaging reply builds your Aura XP. Higher tiers unlock sharper banter and prestige recognition across all three bot vibes.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center gap-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-semibold text-xs px-4 py-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
        >
          <span>Back to Chat</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tier Ladder */}
      <div className="rounded-2xl bg-[#131722] border border-white/10 divide-y divide-white/[0.08]">
        {RIZZ_TIERS.map((tier) => {
          const isCurrent = tier.level === currentTier.level;
          const isUnlocked = auraXp >= tier.minXp;
          const xpRemaining = Math.max(0, tier.minXp - auraXp);

          return (
            <div
              key={tier.level}
              className={`p-5 sm:p-6 transition-colors ${
                isCurrent ? 'bg-lime-400/[0.05]' : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-4">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono text-sm font-semibold tabular-nums shrink-0 border ${
                      isCurrent
                        ? 'bg-lime-400 text-slate-950 border-lime-400'
                        : isUnlocked
                          ? 'bg-white/[0.06] text-lime-400 border-white/10'
                          : 'bg-[#0B0D12] text-slate-500 border-white/[0.06]'
                    }`}
                  >
                    {tier.level}
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h2 className="font-display text-lg font-semibold text-slate-50">
                        {tier.name}
                      </h2>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {tier.maxXp !== null
                          ? `${tier.minXp}–${tier.maxXp} XP`
                          : `${tier.minXp}+ XP`}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-300">{tier.tagline}</p>
                    <p className="mt-1 text-xs text-slate-400">{tier.unlockNote}</p>
                  </div>
                </div>

                <div className="sm:text-right shrink-0">
                  {isCurrent ? (
                    <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-lime-400 tabular-nums">
                      <span>Current Rank</span>
                      <span aria-hidden="true">·</span>
                      <span>{progressPercent}%</span>
                    </div>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-300">
                      <Check className="w-3.5 h-3.5 text-lime-400" />
                      <span>Unlocked</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 tabular-nums">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Needs {xpRemaining} XP</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
