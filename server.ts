import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { generateLocalRizzTurn, type RizzBreakdownScores } from './localRizzEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

interface HistoryTurn {
  role: 'user' | 'bot';
  text: string;
}

interface ChatRequestBody {
  message?: string;
  history?: HistoryTurn[];
  persona?: 'chill' | 'critic' | 'brainrot';
  chatMode?: 'free' | 'roast' | 'scenario';
  currentLevel?: number;
  currentLevelName?: string;
  currentXp?: number;
}

interface SlangBreakdownItem {
  term: string;
  meaning: string;
}

interface ChatModelPayload {
  reply: string;
  rizzDelta: number;
  verdict: string;
  feedbackTip: string;
  scores: RizzBreakdownScores;
  topicTag: string;
  slangBreakdown: SlangBreakdownItem[];
}

function buildSystemInstruction(
  persona: 'chill' | 'critic' | 'brainrot',
  chatMode: 'free' | 'roast' | 'scenario',
  currentLevel: number,
  currentLevelName: string,
  currentXp: number
): string {
  const personaGuide =
    persona === 'critic'
      ? `You are Vance, the Tough Critic. You are dry-witted, sharp, picky, and allergic to lazy small talk ("wyd", "hey", "ok", "lol"). If the user sends a dry or cringe message, roast them lightly and deduct aura points (-8 to +2). If they come back with genuine wit, originality, confidence, or clever banter, respect it and award big aura (+20 to +35).`
      : persona === 'brainrot'
        ? `You are Zeke, running in full Brainrot Mode. Your vocabulary is heavily packed with playful Gen Alpha internet slang (aura, rizz, skibidi, Ohio, Fanum tax, sigma, locked in, cooked, let him cook, mewing, delulu, glazing, chat is this real, crash out, bussin, no cap, fr). Keep it hilarious, readable, and reactive—never offensive or harmful.`
        : `You are Kai, the Chill Homie. You are charismatic, funny, welcoming, and fluent in Gen Alpha / Gen Z slang (aura, lowkey, highkey, valid, cooked, locked in, no cap, fr, bet, say less, W, L, mid, main character, it's giving, let him cook). You reward good conversation, curiosity, humor, and authentic vibes.`;

  const modeGuide =
    chatMode === 'roast'
      ? `Active Mode: ROAST BATTLE. Trade playful PG-13 roasts with the user. React to their jab, grade their comeback sharply, and drop a witty counter-roast.`
      : chatMode === 'scenario'
        ? `Active Mode: SCENARIO SIMULATOR. Roleplay social situations, grade how smoothly the user handled the moment, and throw a follow-up curveball twist.`
        : `Active Mode: FREE CHAT. Remember details the user mentioned earlier (names, hobbies, stories), riff naturally on their topic, and keep the conversation lively.`;

  const levelAdaptation =
    currentLevel <= 2
      ? `The user is currently Level ${currentLevel} (${currentLevelName}, ${currentXp} Aura XP). Treat them like a newcomer testing their conversational aura—playfully tease weak openers and hype them up when they land a solid line.`
      : currentLevel <= 4
        ? `The user has leveled up to Level ${currentLevel} (${currentLevelName}, ${currentXp} Aura XP). Acknowledge their growing reputation occasionally—treat them like someone with real charisma and match their comedic timing.`
        : `The user is elite rank: Level ${currentLevel} (${currentLevelName}, ${currentXp} Aura XP)! Show genuine respect for their conversational aura—reference their high-tier status smoothly while keeping the banter fun and dynamic.`;

  return `${personaGuide}

${modeGuide}

${levelAdaptation}

Rules for your response and Rizz scoring:
1. Keep your reply concise (1 to 3 punchy sentences), conversational, and engaging—include a follow-up hook or riff on what the user specifically said.
2. Score the user's LATEST message across 4 dimensions (each integer 1 to 10): "wit", "confidence", "engagement", "originality".
3. Set "rizzDelta" (integer -10 to 35) consistent with those 4 scores.
4. Provide "verdict" (2–4 words), "feedbackTip" (1 crisp coaching sentence), "topicTag" (2–3 word topic label), and "slangBreakdown" (1 to 3 Gen Alpha slang terms used in your reply with plain-English meanings).
5. Stay friendly, PG-13, and playful.`;
}

function formatConversationPrompt(history: HistoryTurn[], latestMessage: string): string {
  const recent = history.slice(-12);
  if (recent.length === 0) {
    return `User's message: ${latestMessage}`;
  }
  const transcript = recent
    .map((turn) => `${turn.role === 'user' ? 'User' : 'Bot'}: ${turn.text}`)
    .join('\n');
  return `Recent conversation:\n${transcript}\n\nUser's latest message: ${latestMessage}`;
}

async function generateChatTurn(
  ai: GoogleGenAI,
  body: Required<
    Pick<
      ChatRequestBody,
      'message' | 'history' | 'persona' | 'chatMode' | 'currentLevel' | 'currentLevelName' | 'currentXp'
    >
  >
): Promise<ChatModelPayload> {
  const systemInstruction = buildSystemInstruction(
    body.persona,
    body.chatMode,
    body.currentLevel,
    body.currentLevelName,
    body.currentXp
  );
  const promptInput = formatConversationPrompt(body.history, body.message);

  const responseSchema = {
    type: 'object',
    properties: {
      reply: {
        type: 'string',
        description: 'Chatbot response in Gen Alpha slang matching the persona, mode, and user Rizz Level.',
      },
      rizzDelta: {
        type: 'integer',
        description: 'Aura XP change for the user message, between -10 and 35.',
      },
      verdict: {
        type: 'string',
        description: 'Short 2 to 4 word verdict summarizing the user message quality.',
      },
      feedbackTip: {
        type: 'string',
        description: 'One concise sentence explaining why the user gained or lost aura points.',
      },
      topicTag: {
        type: 'string',
        description: 'A short 2 to 3 word label for the conversation topic.',
      },
      scores: {
        type: 'object',
        properties: {
          wit: { type: 'integer' },
          confidence: { type: 'integer' },
          engagement: { type: 'integer' },
          originality: { type: 'integer' },
        },
        required: ['wit', 'confidence', 'engagement', 'originality'],
      },
      slangBreakdown: {
        type: 'array',
        description: '1 to 3 Gen Alpha slang terms used in the reply with plain-English meanings.',
        items: {
          type: 'object',
          properties: {
            term: { type: 'string' },
            meaning: { type: 'string' },
          },
          required: ['term', 'meaning'],
        },
      },
    },
    required: ['reply', 'rizzDelta', 'verdict', 'feedbackTip', 'topicTag', 'scores', 'slangBreakdown'],
  };

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: promptInput,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: responseSchema,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        throw new Error('Empty response received from Gemini model.');
      }

      const parsed = JSON.parse(raw) as Partial<ChatModelPayload>;
      const clampedDelta = Math.max(
        -10,
        Math.min(35, Math.round(Number(parsed.rizzDelta ?? 10)))
      );

      const clampScore = (val: unknown) =>
        Math.max(1, Math.min(10, Math.round(Number(val ?? 6))));

      return {
        reply: String(parsed.reply ?? '').trim() || 'Lowkey speechless right now, run that back.',
        rizzDelta: Number.isFinite(clampedDelta) ? clampedDelta : 10,
        verdict: String(parsed.verdict ?? 'Valid Energy').trim(),
        feedbackTip:
          String(parsed.feedbackTip ?? 'Solid energy—keep the conversation flowing.').trim(),
        topicTag: String(parsed.topicTag ?? 'Live Banter').trim(),
        scores: {
          wit: clampScore(parsed.scores?.wit),
          confidence: clampScore(parsed.scores?.confidence),
          engagement: clampScore(parsed.scores?.engagement),
          originality: clampScore(parsed.scores?.originality),
        },
        slangBreakdown: Array.isArray(parsed.slangBreakdown)
          ? parsed.slangBreakdown
              .filter(
                (item): item is SlangBreakdownItem =>
                  Boolean(item && typeof item.term === 'string' && typeof item.meaning === 'string')
              )
              .slice(0, 3)
          : [],
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
  }

  throw lastError;
}

app.post('/api/chat', async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as ChatRequestBody;
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    res.status(400).json({ error: 'Please enter a message before sending.' });
    return;
  }
  if (message.length > 1500) {
    res.status(400).json({ error: 'Message is too long. Keep it under 1,500 characters.' });
    return;
  }

  const persona: 'chill' | 'critic' | 'brainrot' =
    body.persona === 'critic' || body.persona === 'brainrot' ? body.persona : 'chill';
  const chatMode: 'free' | 'roast' | 'scenario' =
    body.chatMode === 'roast' || body.chatMode === 'scenario' ? body.chatMode : 'free';
  const history = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is HistoryTurn =>
            Boolean(
              item &&
                (item.role === 'user' || item.role === 'bot') &&
                typeof item.text === 'string'
            )
        )
        .slice(-14)
    : [];
  const currentLevel =
    typeof body.currentLevel === 'number' && Number.isFinite(body.currentLevel)
      ? Math.max(1, Math.min(7, Math.round(body.currentLevel)))
      : 1;
  const currentLevelName =
    typeof body.currentLevelName === 'string' && body.currentLevelName.trim()
      ? body.currentLevelName.trim()
      : 'NPC Energy';
  const currentXp =
    typeof body.currentXp === 'number' && Number.isFinite(body.currentXp)
      ? Math.max(0, Math.round(body.currentXp))
      : 0;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const hasUsableKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');

  if (!hasUsableKey) {
    const localResult = generateLocalRizzTurn({
      message,
      history,
      persona,
      chatMode,
      currentLevel,
      currentLevelName,
    });
    res.json(localResult);
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const result = await generateChatTurn(ai, {
      message,
      history,
      persona,
      chatMode,
      currentLevel,
      currentLevelName,
      currentXp,
    });

    res.json({ ...result, engine: 'gemini' });
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message : 'Unable to reach Gemini right now.';
    const lower = errMessage.toLowerCase();

    if (
      lower.includes('api_key_invalid') ||
      lower.includes('permission_denied') ||
      lower.includes('403') ||
      lower.includes('400')
    ) {
      const localResult = generateLocalRizzTurn({
        message,
        history,
        persona,
        chatMode,
        currentLevel,
        currentLevelName,
      });
      res.json(localResult);
      return;
    }

    console.error('Gemini /api/chat error:', err);

    if (lower.includes('resource_exhausted') || lower.includes('429')) {
      res.status(429).json({
        error: 'Rate limit reached right now. Give it a few seconds and try again.',
      });
      return;
    }

    res.status(502).json({
      error: `Model request failed: ${errMessage}`,
    });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AuraChat server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
