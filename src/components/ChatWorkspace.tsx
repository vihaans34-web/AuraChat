import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Award, X, AlertCircle, Sparkles } from 'lucide-react';
import {
  CHAT_MODES,
  PERSONAS,
  type ChatMessage,
  type ChatMode,
  type PersonaId,
  type RizzTier,
} from '../types/rizz.ts';
import { PersonaAvatar } from './PersonaAvatar.tsx';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  persona: PersonaId;
  chatMode: ChatMode;
  onSelectMode: (mode: ChatMode) => void;
  isSending: boolean;
  error: string | null;
  onDismissError: () => void;
  levelUpBanner: RizzTier | null;
  onDismissLevelUp: () => void;
  onSendMessage: (text: string) => Promise<void>;
}

export function ChatWorkspace({
  messages,
  persona,
  chatMode,
  onSelectMode,
  isSending,
  error,
  onDismissError,
  levelUpBanner,
  onDismissLevelUp,
  onSendMessage,
}: ChatWorkspaceProps) {
  const [draft, setDraft] = useState('');
  const [showPromptIdeas, setShowPromptIdeas] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const activePersona = PERSONAS[persona];
  const activeModeConfig = CHAT_MODES[chatMode];

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    setDraft('');
    setShowPromptIdeas(false);
    await onSendMessage(trimmed);
    textareaRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const trimmed = draft.trim();
      if (!trimmed || isSending) return;
      setDraft('');
      setShowPromptIdeas(false);
      void onSendMessage(trimmed);
    }
  }

  const showStarterPrompts = (messages.length <= 1 || showPromptIdeas) && !isSending;

  return (
    <section className="flex flex-col h-[calc(100vh-148px)] min-h-[560px] rounded-2xl bg-[#131722] border border-white/10 overflow-hidden">
      {/* Top Conversation Header + Mode Switcher */}
      <div className="px-5 sm:px-6 py-3.5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <PersonaAvatar
            src={activePersona.avatarUrl}
            alt={activePersona.name}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-semibold text-slate-50 truncate">
                {activePersona.name}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-xs text-slate-400 truncate">
                {activePersona.roleLabel}
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate">
              {activeModeConfig.shortDesc}
            </p>
          </div>
        </div>

        {/* Interactive Mode Switcher */}
        <div
          role="tablist"
          aria-label="Conversation mode"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B0D12] border border-white/[0.06] self-start sm:self-center shrink-0"
        >
          {(Object.keys(CHAT_MODES) as ChatMode[]).map((modeId) => {
            const modeItem = CHAT_MODES[modeId];
            const active = chatMode === modeId;
            return (
              <button
                key={modeId}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectMode(modeId)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-lime-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {modeItem.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level-Up Celebration Banner */}
      {levelUpBanner && (
        <div className="mx-6 mt-4 rounded-xl bg-lime-400/10 border border-lime-400/30 px-4 py-3 flex items-center justify-between gap-4 animate-message-in shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Award className="w-5 h-5 text-lime-400 shrink-0" />
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-lime-300">
                Level Up — Level {levelUpBanner.level}: {levelUpBanner.name}
              </p>
              <p className="text-xs text-slate-300 truncate">
                {levelUpBanner.unlockNote}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissLevelUp}
            aria-label="Dismiss level up notice"
            className="text-slate-400 hover:text-slate-100 p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const msgPersona = msg.persona ? PERSONAS[msg.persona] : activePersona;

          if (isUser) {
            return (
              <div key={msg.id} className="flex justify-end animate-message-in">
                <div className="max-w-[78%] sm:max-w-[68%] rounded-2xl rounded-tr-sm bg-[#1E2536] border border-white/10 px-4 py-3">
                  <p className="text-[15px] leading-relaxed text-slate-50 whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>
                  <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] font-mono text-slate-400 tabular-nums">
                    <span>You</span>
                    <span aria-hidden="true">·</span>
                    <span>{msg.timestamp}</span>
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div key={msg.id} className="flex items-start gap-3.5 animate-message-in">
              <PersonaAvatar
                src={msgPersona.avatarUrl}
                alt={msgPersona.name}
                size="sm"
              />
              <div className="min-w-0 max-w-[84%] sm:max-w-[76%]">
                <div className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
                  <span className="font-semibold text-slate-200">{msgPersona.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{msgPersona.roleLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{msg.timestamp}</span>
                </div>

                <div className="rounded-2xl rounded-tl-sm bg-[#0E121B] border border-white/10 px-4 py-3.5">
                  <p className="text-[15px] leading-relaxed text-slate-100 whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>

                  {/* Slang Decoder inside message */}
                  {msg.slangBreakdown && msg.slangBreakdown.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-white/[0.08] space-y-1.5">
                      <p className="text-[11px] font-medium text-slate-400">
                        Slang decoded
                      </p>
                      <div className="space-y-1">
                        {msg.slangBreakdown.map((item, idx) => (
                          <p key={`${item.term}-${idx}`} className="text-xs leading-relaxed text-slate-300">
                            <span className="font-semibold text-lime-300">{item.term}</span>
                            <span className="text-slate-500"> — </span>
                            <span>{item.meaning}</span>
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Unboxed Verdict, Topic, & Rizz XP Delta */}
                {msg.verdict && msg.rizzDelta !== undefined && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono tabular-nums">
                    <span
                      className={
                        msg.rizzDelta > 0
                          ? 'text-lime-400 font-semibold'
                          : msg.rizzDelta < 0
                            ? 'text-rose-400 font-semibold'
                            : 'text-slate-400 font-semibold'
                      }
                    >
                      {msg.rizzDelta > 0
                        ? `+${msg.rizzDelta} Aura XP`
                        : `${msg.rizzDelta} Aura XP`}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="text-slate-300">{msg.verdict}</span>
                    {msg.topicTag && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400">{msg.topicTag}</span>
                      </>
                    )}
                    {msg.engine === 'local' && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-500">Built-in Engine</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Typing Indicator */}
        {isSending && (
          <div className="flex items-start gap-3.5 animate-message-in">
            <PersonaAvatar
              src={activePersona.avatarUrl}
              alt={activePersona.name}
              size="sm"
            />
            <div className="rounded-2xl rounded-tl-sm bg-[#0E121B] border border-white/10 px-4 py-3 text-sm text-slate-400">
              Cooking up a reply...
            </div>
          </div>
        )}

        {/* Mode-Specific Prompt Starters */}
        {showStarterPrompts && (
          <div className="pt-2">
            <p className="text-xs font-medium text-slate-400 mb-2.5">
              {activeModeConfig.label} prompts
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-2">
              {activeModeConfig.prompts.map((promptText) => (
                <button
                  key={promptText}
                  type="button"
                  onClick={() => {
                    setShowPromptIdeas(false);
                    void onSendMessage(promptText);
                  }}
                  className="text-left text-xs text-slate-200 bg-[#0B0D12] hover:bg-white/[0.06] border border-white/10 hover:border-lime-400/40 rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
                >
                  {promptText}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {/* Error Bar */}
      {error && (
        <div className="mx-6 mb-3 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 text-xs text-rose-200 min-w-0">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="text-rose-300 hover:text-white p-1 rounded cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-white/10 bg-[#0E121B] shrink-0"
      >
        <div className="flex items-end gap-3 rounded-xl bg-[#0B0D12] border border-white/10 focus-within:border-lime-400/60 px-3.5 py-2.5 transition-colors">
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              chatMode === 'roast'
                ? `Drop a roast on ${activePersona.name} to trade bars...`
                : chatMode === 'scenario'
                  ? `Play out a social scenario with ${activePersona.name}...`
                  : `Message ${activePersona.name} — ask anything, quiz slang, or flex your wit...`
            }
            maxLength={1500}
            className="w-full resize-none bg-transparent text-[15px] text-slate-100 placeholder:text-slate-500 focus:outline-none max-h-32 py-1 leading-relaxed"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSending}
            aria-label="Send message"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 disabled:bg-white/10 disabled:text-slate-500 text-slate-950 font-semibold text-xs px-4 py-2.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <span>Send</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums px-1">
          <div className="flex items-center gap-3">
            <span>Enter to send · Shift+Enter for new line</span>
            {messages.length > 1 && (
              <button
                type="button"
                onClick={() => setShowPromptIdeas((v) => !v)}
                className="inline-flex items-center gap-1 text-lime-400 hover:text-lime-300 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{showPromptIdeas ? 'Hide prompts' : 'Prompt ideas'}</span>
              </button>
            )}
          </div>
          <span>{draft.length} / 1500</span>
        </div>
      </form>
    </section>
  );
}
