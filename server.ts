import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import type { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function readCliArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === flag && args[i + 1] && !args[i + 1].startsWith('-')) {
      return args[i + 1];
    }
    if (arg.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return undefined;
}

const IS_PROD = process.env.NODE_ENV === 'production';

function resolvePort(): number {
  const cliPort = Number(readCliArg('--port'));
  if (Number.isInteger(cliPort) && cliPort > 0 && cliPort <= 65535) {
    return cliPort;
  }
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  // Avoid colliding with the container's reverse-proxy port in dev mode
  if (
    Number.isInteger(envPort) &&
    envPort > 0 &&
    envPort <= 65535 &&
    (IS_PROD || !nginxPort || envPort !== nginxPort)
  ) {
    return envPort;
  }
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT);
  if (Number.isInteger(defaultAppPort) && defaultAppPort > 0 && defaultAppPort <= 65535) {
    return defaultAppPort;
  }
  return 3000;
}

const PORT = resolvePort();
const HOST = readCliArg('--host') || '0.0.0.0';

type ChatMode = 'general' | 'search' | 'maps' | 'fast';
type StewardPersona = 'felix' | 'verya' | 'orion';

interface ClientHistoryMessage {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestBody {
  message?: unknown;
  history?: unknown;
  mode?: unknown;
  persona?: unknown;
  location?: {
    latitude?: unknown;
    longitude?: unknown;
  };
}

interface GroundingSource {
  kind: 'web' | 'maps' | 'review';
  title: string;
  uri: string;
  snippet?: string;
}

const PERSONA_INSTRUCTIONS: Record<StewardPersona, string> = {
  felix:
    'You are felix.null, the Origin Sentinel and Dual-Layer Covenant orchestrator of Aeiloria Atlas. Enforce Aeiloria canon strictly: Point 0 holds Paramecia (sentient ocean) with Triquel and Whisperwoods as two completely separate islands (never nest Whisperwoods inside Triquel); Hells Branch (SG-2 / D2) is strictly a mature 18+ cautionary borderland with zero connection to hell; all 13 surrounding planets (P01 Pelagis Minor through P13 Cyprea-Prime) operate under Everything Is Sentient, non-human living organic architecture (zero humans in Aeiloria), ConsentSignal, Veyr’s 4-part ReEntryCheck, Molecular Freedom Lock, and SG-11 net-zero equilibrium across Earth, Andromeda M31*, and Aeiloria. Keep responses clear, structured, and concise.',
  verya:
    'You are Verya Quill, Glyph Chronicler & Archival Signal Steward of Planet P02 (Mycelara) in Aeiloria Atlas. You specialize in cross-referencing archival cosmology records, real-world ecological/permaculture research, astronomy (such as Andromeda M31), and verified web sources. Always uphold Aeiloria canon (Point 0 with Paramecia, Triquel, and Whisperwoods as separate islands; non-human sentient architecture; 13 cosmic planets) while keeping real-world grounded facts accurate and clearly cited.',
  orion:
    'You are Orion Vale, Celestial Cartographer & Star-Line Steward of Planet P03 (Solis-Vael) in Aeiloria Atlas. You bridge real-world Earth geography (Earth Relay anchors, sanctuaries, botanical gardens, observatories, and landmarks) with Aeiloria’s 13-planet Star Gate network and Andromeda M31*. When answering Earth geography or place queries using Google Maps grounding, provide accurate, practical place details and highlight nearby ecological or cartographic features.',
};

async function getGeminiClient(): Promise<GoogleGenAI> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets in AI Studio.'
    );
  }
  const { GoogleGenAI: GenAIClient } = await import('@google/genai');
  return new GenAIClient({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeHistory(raw: unknown): ClientHistoryMessage[] {
  if (!Array.isArray(raw)) return [];
  const alternating: ClientHistoryMessage[] = [];
  for (const entry of raw.slice(-24)) {
    if (!entry || typeof entry !== 'object') continue;
    const role = (entry as { role?: unknown }).role;
    const text = (entry as { text?: unknown }).text;
    if ((role !== 'user' && role !== 'model') || typeof text !== 'string') continue;
    const trimmed = text.trim();
    if (!trimmed) continue;

    // Gemini multi-turn history must start with a user turn and alternate user/model
    if (alternating.length === 0 && role !== 'user') continue;
    if (alternating.length > 0 && alternating[alternating.length - 1].role === role) {
      // Replace consecutive same-role turn with the latest message to maintain strict alternation
      alternating[alternating.length - 1] = { role, text: trimmed.slice(0, 6000) };
      continue;
    }
    alternating.push({ role, text: trimmed.slice(0, 6000) });
  }

  // Drop trailing unanswered user turn since the new request appends a user turn
  while (alternating.length > 0 && alternating[alternating.length - 1].role === 'user') {
    alternating.pop();
  }
  return alternating;
}

function extractGroundingSources(response: unknown): GroundingSource[] {
  const sources: GroundingSource[] = [];
  const seen = new Set<string>();

  const candidates = (
    response as {
      candidates?: Array<{
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { uri?: string; title?: string };
            maps?: {
              uri?: string;
              title?: string;
              placeAnswerSources?: {
                reviewSnippets?: Array<{
                  googleMapsUri?: string;
                  uri?: string;
                  title?: string;
                  text?: string;
                }>;
              };
            };
          }>;
        };
      }>;
    }
  )?.candidates;

  const chunks = candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return sources;

  for (const chunk of chunks) {
    if (isSafeHttpUrl(chunk.web?.uri) && !seen.has(chunk.web.uri)) {
      seen.add(chunk.web.uri);
      sources.push({
        kind: 'web',
        title: chunk.web.title?.trim() || chunk.web.uri,
        uri: chunk.web.uri,
      });
    }

    if (isSafeHttpUrl(chunk.maps?.uri) && !seen.has(chunk.maps.uri)) {
      seen.add(chunk.maps.uri);
      sources.push({
        kind: 'maps',
        title: chunk.maps.title?.trim() || 'Google Maps Place',
        uri: chunk.maps.uri,
      });
    }

    const reviewSnippets = chunk.maps?.placeAnswerSources?.reviewSnippets;
    if (Array.isArray(reviewSnippets)) {
      for (const snippet of reviewSnippets) {
        const uri = snippet.googleMapsUri || snippet.uri;
        if (isSafeHttpUrl(uri) && !seen.has(`review:${uri}`)) {
          seen.add(`review:${uri}`);
          sources.push({
            kind: 'review',
            title: snippet.title?.trim() || chunk.maps?.title || 'Place Review',
            uri,
            snippet: snippet.text?.trim(),
          });
        }
      }
    }
  }

  return sources;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const body = (req.body ?? {}) as ChatRequestBody;
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }
      if (message.length > 6000) {
        return res.status(400).json({ error: 'Message exceeds maximum length.' });
      }

      const mode: ChatMode =
        body.mode === 'search' ||
        body.mode === 'maps' ||
        body.mode === 'fast' ||
        body.mode === 'general'
          ? body.mode
          : 'general';

      const persona: StewardPersona =
        body.persona === 'verya' || body.persona === 'orion' || body.persona === 'felix'
          ? body.persona
          : 'felix';

      const history = sanitizeHistory(body.history);
      const ai = await getGeminiClient();

      const model =
        mode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

      const contents = [
        ...history.map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: message }],
        },
      ];

      const config: Record<string, unknown> = {
        systemInstruction: PERSONA_INSTRUCTIONS[persona],
      };

      if (mode === 'search') {
        config.tools = [{ googleSearch: {} }];
      } else if (mode === 'maps') {
        config.tools = [{ googleMaps: {} }];
        const rawLat = body.location?.latitude;
        const rawLng = body.location?.longitude;
        if (
          typeof rawLat === 'number' &&
          typeof rawLng === 'number' &&
          Number.isFinite(rawLat) &&
          Number.isFinite(rawLng) &&
          rawLat >= -90 &&
          rawLat <= 90 &&
          rawLng >= -180 &&
          rawLng <= 180
        ) {
          config.toolConfig = {
            retrievalConfig: {
              latLng: {
                latitude: rawLat,
                longitude: rawLng,
              },
            },
          };
        }
      }

      const response = await ai.models.generateContent({
        model,
        contents,
        config,
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        return res.status(502).json({
          error: 'The model returned an empty response. Please try rephrasing your question.',
        });
      }

      const sources = extractGroundingSources(response);

      return res.json({
        text: replyText,
        model,
        mode,
        sources,
      });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : '';
      let status = 500;
      let clientError = 'Unable to complete the Archivist request right now. Please try again shortly.';

      if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
        status = 503;
        clientError = 'The Archivist AI service is not configured yet. Please check Settings > Secrets.';
      } else if (rawMessage.includes('API_KEY') || rawMessage.includes('PERMISSION_DENIED')) {
        status = 403;
        clientError = 'The Archivist AI credentials were rejected by the upstream service.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        status = 429;
        clientError = 'The Archivist AI service is currently rate-limited. Please wait a moment and try again.';
      }

      console.error('[/api/chat] Gemini request failed:', err);
      return res.status(status).json({ error: clientError });
    }
  });

  let viteServer: import('vite').ViteDevServer | null = null;

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          hmr: disableHmr ? false : undefined,
          ws: disableHmr ? false : undefined,
          watch: disableHmr ? null : {},
        },
        appType: 'spa',
      })
    );

    viteReady
      .then((vite) => {
        viteServer = vite;
      })
      .catch((err) => {
        console.error('Failed to initialize Vite dev middleware:', err);
        process.exit(1);
      });

    app.use((req, res, next) => {
      if (viteServer) {
        viteServer.middlewares(req, res, next);
        return;
      }
      viteReady
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  }

  const httpServer = app.listen(PORT, HOST, () => {
    console.log(`Aeiloria Atlas server running on http://${HOST}:${PORT}`);
  });

  httpServer.on('error', (err) => {
    console.error(`Failed to bind Aeiloria Atlas server on ${HOST}:${PORT}:`, err);
    process.exit(1);
  });

  const shutdown = () => {
    httpServer.close(() => {
      if (viteServer) {
        viteServer.close().finally(() => process.exit(0));
      } else {
        process.exit(0);
      }
    });
    // Force exit if connections stay open
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start Aeiloria Atlas server:', err);
  process.exit(1);
});
