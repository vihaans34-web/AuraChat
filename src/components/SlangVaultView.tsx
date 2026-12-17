import { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import type { UnlockedSlangEntry } from '../types/rizz.ts';

interface SlangVaultViewProps {
  discoveredSlang: UnlockedSlangEntry[];
  onBackToChat: () => void;
}

const STARTER_SLANG: Array<{ term: string; meaning: string }> = [
  { term: 'Aura', meaning: 'Your invisible coolness and charisma points; gained for smooth moves, lost for awkward ones.' },
  { term: 'Rizz', meaning: 'Natural charm, wit, or effortless conversational pull.' },
  { term: 'Locked In', meaning: '100% focused, dialed in, and performing at your peak.' },
  { term: 'Cooked', meaning: 'Doomed, exhausted, or completely out of options after a bad move.' },
  { term: 'Let him cook', meaning: 'Give someone space to finish what they are doing because it might turn out brilliant.' },
  { term: 'No cap', meaning: 'For real, no lie, completely honest.' },
  { term: 'Mid', meaning: 'Average, uninspiring, or underwhelming.' },
  { term: 'Fanum tax', meaning: 'Playfully taking a bite or tax of a friend’s food without asking.' },
];

export function SlangVaultView({ discoveredSlang, onBackToChat }: SlangVaultViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'discovered' | 'starter'>('all');

  const combinedList = useMemo(() => {
    const discoveredMap = new Map<string, UnlockedSlangEntry>();
    for (const item of discoveredSlang) {
      discoveredMap.set(item.term.toLowerCase(), item);
    }

    const entries: Array<{
      term: string;
      meaning: string;
      source: 'discovered' | 'starter';
      count: number;
    }> = [];

    for (const item of discoveredSlang) {
      entries.push({
        term: item.term,
        meaning: item.meaning,
        source: 'discovered',
        count: item.count,
      });
    }

    for (const starter of STARTER_SLANG) {
      if (!discoveredMap.has(starter.term.toLowerCase())) {
        entries.push({
          term: starter.term,
          meaning: starter.meaning,
          source: 'starter',
          count: 0,
        });
      }
    }

    return entries.filter((entry) => {
      if (filter === 'discovered' && entry.source !== 'discovered') return false;
      if (filter === 'starter' && entry.source !== 'starter') return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.meaning.toLowerCase().includes(q)
      );
    });
  }, [discoveredSlang, filter, query]);

  return (
    <section className="mx-auto max-w-4xl py-2 space-y-6">
      <div className="rounded-2xl bg-[#131722] border border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs text-lime-400 tabular-nums">
            {discoveredSlang.length} Terms Discovered in Chat
          </span>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-50">
            Slang Vault
          </h1>
          <p className="mt-1.5 text-sm text-slate-400 max-w-xl">
            Every Gen Alpha expression used in your conversations is automatically cataloged here with plain-English translations.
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

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#131722] border border-white/10 self-start">
          {(
            [
              { id: 'all', label: 'All Terms' },
              { id: 'discovered', label: 'Discovered' },
              { id: 'starter', label: 'Core Glossary' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-lime-400 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search slang or meaning..."
            className="w-full rounded-xl bg-[#131722] border border-white/10 focus:border-lime-400/60 pl-10 pr-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Terms List */}
      {combinedList.length === 0 ? (
        <div className="rounded-2xl bg-[#131722] border border-white/10 p-8 text-center">
          <p className="text-sm font-medium text-slate-200">
            No matching slang terms yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {filter === 'discovered'
              ? 'Chat with Kai, Vance, or Zeke to unlock live slang entries here.'
              : 'Try clearing your search filter.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#131722] border border-white/10 divide-y divide-white/[0.08]">
          {combinedList.map((entry) => (
            <div
              key={`${entry.source}-${entry.term}`}
              className="p-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-base font-semibold text-slate-50">
                    {entry.term}
                  </h2>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span
                    className={`font-mono text-xs ${
                      entry.source === 'discovered' ? 'text-lime-400' : 'text-slate-400'
                    }`}
                  >
                    {entry.source === 'discovered' ? 'Discovered in chat' : 'Core glossary'}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-300 leading-relaxed">
                  {entry.meaning}
                </p>
              </div>

              {entry.count > 0 && (
                <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                  Seen {entry.count}x
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
