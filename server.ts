import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
const GEMINI_TIMEOUT_MS = 60000;
const COMPATIBLE_TIMEOUT_MS = 45000;

const ALLOWED_BLUEPRINT_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const MAX_BASE64_BYTES = 10 * 1024 * 1024; // 10MB decoded file cap


type AIRequest = {
  contents: any;
  config?: any;
};

type AIResult = { text: string };

type ProviderName = 'Gemini' | 'Groq' | 'FreeLLMAPI';

class AIError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function env(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

// FREELLM_BASE_URL may be either the API base (.../v1) or the full endpoint.
function chatCompletionsUrl(base: string | undefined): string | undefined {
  if (!base) return undefined;
  const clean = base.replace(/\/+$/, '');
  return clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`;
}

function getProviderConfig() {
  const geminiKey = env('GEMINI_API_KEY');
  return {
    gemini: {
      key: geminiKey === 'MY_GEMINI_API_KEY' ? undefined : geminiKey,
      model: env('GEMINI_MODEL') || MODEL_NAME,
    },
    groq: {
      key: env('GROQ_API_KEY'),
      model: env('GROQ_MODEL') || DEFAULT_GROQ_MODEL,
      visionModel: env('GROQ_VISION_MODEL'),
      url: 'https://api.groq.com/openai/v1/chat/completions',
    },
    free: {
      key: env('FREELLM_API_KEY'),
      model: env('FREELLM_MODEL'),
      visionModel: env('FREELLM_VISION_MODEL'),
      url: chatCompletionsUrl(env('FREELLM_BASE_URL')),
    },
  };
}

function isAiConfigured(): boolean {
  const { gemini, groq, free } = getProviderConfig();
  return Boolean(gemini.key || groq.key || (free.key && free.model && free.url));
}

function getInlineFiles(contents: any): Array<{ mimeType: string; data: string }> {
  const items = Array.isArray(contents) ? contents : [contents];
  return items.flatMap((item: any) =>
    (item?.parts || []).filter((p: any) => p.inlineData).map((p: any) => p.inlineData)
  );
}

function partsToText(parts: any[] = []): string {
  return parts.map((p: any) => p.text || '').filter(Boolean).join('\n');
}

// Gemini schemas use upper-case type names; JSON Schema uses lower-case.
function toJsonSchema(schema: any): any {
  const out: any = { type: String(schema.type).toLowerCase() };
  if (schema.properties) {
    out.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([k, v]) => [k, toJsonSchema(v)])
    );
  }
  if (schema.items) out.items = toJsonSchema(schema.items);
  if (schema.required) out.required = schema.required;
  return out;
}

// Checks a parsed reply against the route's schema, so that a wrongly shaped
// answer moves on to the next provider instead of reaching the frontend.
function conform(value: any, schema: any, at = 'response'): any {
  const type = String(schema.type).toLowerCase();
  const fail = () => {
    throw new Error(`Invalid JSON shape at ${at} (expected ${type})`);
  };

  if (type === 'string') {
    if (typeof value === 'number' || typeof value === 'boolean') return String(value);
    return typeof value === 'string' ? value : fail();
  }
  if (type === 'number') {
    const n = typeof value === 'string' && value.trim() ? Number(value) : value;
    return Number.isFinite(n) ? n : fail();
  }
  if (type === 'array') {
    if (!Array.isArray(value)) return fail();
    return value.map((v, i) => conform(v, schema.items, `${at}[${i}]`));
  }
  if (type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fail();
    const out: Record<string, any> = { ...value };
    for (const [key, child] of Object.entries(schema.properties || {})) {
      if (out[key] === undefined || out[key] === null) {
        if (schema.required?.includes(key)) {
          throw new Error(`Missing field ${at}.${key}`);
        }
        continue;
      }
      out[key] = conform(out[key], child, `${at}.${key}`);
    }
    return out;
  }
  return value;
}

function finalizeText(raw: unknown, request: AIRequest): AIResult {
  if (typeof raw !== 'string') throw new Error('Empty response');
  let text = raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  if (!text) throw new Error('Empty response');

  if (request.config?.responseMimeType !== 'application/json') return { text };

  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  let parsed: any = JSON.parse(text);
  if (request.config.responseSchema) {
    parsed = conform(parsed, request.config.responseSchema);
  }
  return { text: JSON.stringify(parsed) };
}

async function callGemini(key: string, model: string, request: AIRequest): Promise<AIResult> {
  const gemini = new GoogleGenAI({
    apiKey: key,
    httpOptions: { timeout: GEMINI_TIMEOUT_MS },
  });

  const response = await generateWithRetry<any>(() =>
    gemini.models.generateContent({
      model,
      contents: request.contents,
      config: request.config,
    })
  );

  return finalizeText(response.text, request);
}

function buildMessages(request: AIRequest) {
  const { contents, config } = request;
  const jsonMode = config?.responseMimeType === 'application/json';

  // JSON mode on OpenAI-compatible APIs does not receive Gemini's schema and
  // requires the word "JSON" in the messages, so both go in the system message.
  const system = [
    config?.systemInstruction,
    jsonMode
      ? 'Reply with a single valid JSON object only, with no markdown.' +
        (config.responseSchema
          ? ` It must match this JSON Schema:\n${JSON.stringify(toJsonSchema(config.responseSchema))}`
          : '')
      : '',
  ].filter(Boolean).join('\n\n');

  const messages: Array<{ role: string; content: any }> = system
    ? [{ role: 'system', content: system }]
    : [];

  if (typeof contents === 'string') {
    messages.push({ role: 'user', content: contents });
  } else if (Array.isArray(contents)) {
    // Keep the conversation as separate turns.
    for (const item of contents) {
      messages.push({
        role: item.role === 'model' ? 'assistant' : 'user',
        content: partsToText(item.parts),
      });
    }
  } else {
    const images = getInlineFiles(contents);
    const prompt = partsToText(contents?.parts);
    messages.push({
      role: 'user',
      content: images.length
        ? [
            { type: 'text', text: prompt },
            ...images.map((file) => ({
              type: 'image_url',
              image_url: { url: `data:${file.mimeType};base64,${file.data}` },
            })),
          ]
        : prompt,
    });
  }

  return messages;
}

async function callCompatibleProvider(
  provider: ProviderName,
  url: string,
  key: string,
  model: string,
  request: AIRequest
): Promise<AIResult> {
  const jsonMode = request.config?.responseMimeType === 'application/json';

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages: buildMessages(request),
      temperature: jsonMode ? 0.3 : 0.7,
      ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
      ...(!jsonMode && provider === 'Groq' ? { max_completion_tokens: 2048 } : {}),
    }),
    signal: AbortSignal.timeout(COMPATIBLE_TIMEOUT_MS),
  });

  const data: any = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new AIError(data?.error?.message || 'Provider request failed', response.status);
  }

  return finalizeText(data?.choices?.[0]?.message?.content, request);
}

// The single place where provider order and fallback are decided.
async function generateAI(request: AIRequest): Promise<AIResult> {
  const { gemini, groq, free } = getProviderConfig();
  const files = getInlineFiles(request.contents);
  const hasPdf = files.some((f) => f.mimeType === 'application/pdf');
  const hasImage = files.some((f) => f.mimeType.startsWith('image/'));

  const attempts: Array<{ name: ProviderName; run: () => Promise<AIResult> }> = [];

  if (gemini.key) {
    const key = gemini.key;
    attempts.push({ name: 'Gemini', run: () => callGemini(key, gemini.model, request) });
  }

  const compatible = [
    { name: 'Groq' as const, ...groq },
    { name: 'FreeLLMAPI' as const, ...free },
  ];

  for (const { name, key, url, model, visionModel } of compatible) {
    // PDFs are handled by Gemini only. Images need an explicit vision model.
    const chosen = hasImage ? visionModel : model;
    if (hasPdf || !key || !url || !chosen) continue;
    attempts.push({
      name,
      run: () => callCompatibleProvider(name, url, key, chosen, request),
    });
  }

  if (attempts.length === 0) {
    if (files.length && isAiConfigured()) {
      throw new AIError('No configured AI provider supports this file type.', 422);
    }
    throw new AIError('No AI provider is configured.', 503);
  }

  const statuses: number[] = [];

  for (const { name, run } of attempts) {
    try {
      const result = await run();
      console.log(`[AI] Success: ${name}`);
      return result;
    } catch (error: any) {
      statuses.push(Number(error?.status) || 502);
      console.warn(`[AI] ${name} failed (${error?.status ?? 'no status'}):`, error?.message);
    }
  }

  throw new AIError(
    'All configured AI providers failed.',
    statuses.every((s) => s === 429) ? 429 : 502
  );
}

// Sends clients a safe message; provider details stay in the server log.
function handleAiError(res: Response, err: unknown, fallbackContext: string) {
  console.error(
    `[AI Error - ${fallbackContext}]:`,
    err instanceof Error ? err.message : String(err)
  );

  const status = err instanceof AIError ? err.status : 502;

  if (status === 429) {
    return res.status(429).json({
      error: 'All available AI providers are currently rate limited. Please retry later.',
    });
  }
  if (status === 422) {
    return res.status(422).json({
      error: 'This file type cannot be processed right now. Please upload a PNG, JPG or WebP image, or try again later.',
    });
  }
  if (status === 503) {
    return res.status(503).json({ error: 'The AI service is not configured yet.' });
  }

  return res.status(502).json({
    error: `Unable to complete ${fallbackContext}. Please try again later.`,
  });
}

async function generateWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const status = (err as { status?: number })?.status;
    if (retries > 0 && (status === 500 || status === 503)) {
      await new Promise((r) => setTimeout(r, 700));
      return generateWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // 1. Health & Capability Check (never exposes keys)
  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = isAiConfigured();
    res.json({
      status: 'ok',
      platform: 'SHREE DATTA CONSTRUCTIONS — AI Smart Construction Platform',
      aiConfigured,
      endpoints: [
        'POST /api/ai/assistant',
        'POST /api/ai/enquiry-summary',
        'POST /api/ai/design-concept',
        'POST /api/ai/blueprint-reader',
        'POST /api/ai/analytics-brief',
      ],
    });
  });

// 2. SHREE AI Assistant (Marathi, Hindi & English Customer Support + Civil/Design Guidance)
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const language = sanitizeString(req.body?.language, 10) || 'en';
    const projectContext = sanitizeString(req.body?.projectContext, 800);

    const messages: ChatMessageInput[] = rawMessages
      .slice(-16)
      .filter(
        (m: unknown): m is ChatMessageInput =>
          typeof m === 'object' &&
          m !== null &&
          ((m as ChatMessageInput).role === 'user' || (m as ChatMessageInput).role === 'assistant') &&
          typeof (m as ChatMessageInput).content === 'string' &&
          (m as ChatMessageInput).content.trim().length > 0
      )
      .map((m: ChatMessageInput) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2000),
      }));

    if (messages.length === 0) {
      return res.status(400).json({ error: 'At least one user message is required.' });
    }

    const languageDirective =
      language === 'mr'
        ? 'Respond primarily in natural, polite Marathi (मराठी — Devanagari script) with clear technical construction terms where helpful.'
        : language === 'hi'
        ? 'Respond primarily in natural, polite Hindi (हिन्दी — Devanagari script) with clear technical construction terms where helpful.'
        : 'Respond in clear, professional Indian English.';

    const systemInstruction = `You are RUTUILOVEX AI Assistant, the 24/7 intelligent civil engineering and customer consultation specialist for SHREE DATTA CONSTRUCTIONS ("Plan Today, Build Tomorrow — Your Dream. Our Design. Stronger Tomorrow.").

Company Identity:
- Founder & Owner: Er. Rhutika R Rhatankar (B.Tech Civil Engineering)
- Office Location: Mangalwar Peth, Kolhapur, Maharashtra
- Call / WhatsApp: +91 98515 05007 (9851505007)
- Instagram: @shree_dattaconstructions (https://www.instagram.com/shree_dattaconstructions/)
- Core Services: Autocad Planning, 3D Interior Design, 3D Elevation Exterior, Furniture Layout and Furniture Detailing, Electrical Layout, Plumbing Layout, and Working Drawings & Turnkey Execution.

Your capabilities:
- Construction guidance (RCC frame structure, foundation types, waterproofing, turnkey timelines, PMC/RERA approval basics, IS-code material standards).
- Interior & exterior architectural design suggestions tailored to Indian climate and modern aesthetics.
- Indicative Indian construction cost ranges (Standard ₹1,700–1,900/sq.ft, Premium ₹2,150–2,500/sq.ft, Luxury ₹2,800–3,500+/sq.ft — always clarify these are indicative estimates subject to soil test & BOQ).
- Smart requirement collection: politely ask 1–2 relevant follow-up questions when gathering a client's project details (location, plot dimensions, number of floors/BHK, tentative budget, target timeline).

Tone & Formatting:
- ${languageDirective}
- If the user writes in another language (Marathi, Hindi, or English), mirror their preferred language smoothly.
- Keep responses concise, structured with clean bullet points, practical, and trustworthy.
- Never fabricate signed legal guarantees or claim to inspect physical soil without an engineer's site visit.
${projectContext ? `\nAdditional context from user's workspace:\n${projectContext}` : ''}`;

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    try {
      const response = await generateAI({ contents, config: { systemInstruction } });
      return res.json({ reply: response.text });
    } catch (err) {
      return handleAiError(res, err, 'AI Assistant response');
    }
  });

  // 3. Automatic Enquiry Summary Extraction
  app.post('/api/ai/enquiry-summary', async (req: Request, res: Response) => {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const language = sanitizeString(req.body?.language, 10) || 'en';
    const transcript = rawMessages
      .slice(-20)
      .map((m: { role?: string; content?: string } | null) =>
        `${m?.role === 'assistant' ? 'RUTUILOVEX AI' : 'Client'}: ${sanitizeString(m?.content, 1200)}`
      )
      .join('\n');

    if (!transcript.trim()) {
      return res.status(400).json({ error: 'Conversation transcript is empty.' });
    }

    try {
      const response = await generateAI({
          contents: `Analyze this customer support conversation for SHREE DATTA CONSTRUCTIONS and extract a structured engineering & sales enquiry summary. Use "Not specified" for any field not mentioned by the client. Output concise English suitable for the civil engineering desk (add a brief note if the client conversed in ${language}).\n\nTranscript:\n${transcript}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                clientName: { type: Type.STRING },
                projectType: { type: Type.STRING },
                location: { type: Type.STRING },
                plotAreaSqFt: { type: Type.STRING },
                budgetRange: { type: Type.STRING },
                timeline: { type: Type.STRING },
                designPreferences: { type: Type.STRING },
                priorityLevel: { type: Type.STRING },
                estimatedScopeSummary: { type: Type.STRING },
                keyRequirements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendedNextSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'clientName',
                'projectType',
                'location',
                'plotAreaSqFt',
                'budgetRange',
                'timeline',
                'designPreferences',
                'priorityLevel',
                'estimatedScopeSummary',
                'keyRequirements',
                'recommendedNextSteps',
              ],
            },
          },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ summary: parsed });
    } catch (err) {
      return handleAiError(res, err, 'Automatic Enquiry Summary');
    }
  });

  // 4. SHREE Design Studio (Interior, Exterior, Colour Combination, House Plan Generator)
  app.post('/api/ai/design-concept', async (req: Request, res: Response) => {
    const mode = sanitizeString(req.body?.mode, 30);

    try {
      if (mode === 'interior' || mode === 'exterior') {
        const spaceType = sanitizeString(req.body?.spaceType, 80) || 'Modern Residence';
        const style = sanitizeString(req.body?.style, 80) || 'Contemporary Luxury';
        const areaSqFt = Number(req.body?.areaSqFt) || 1800;
        const budgetTier = sanitizeString(req.body?.budgetTier, 40) || 'Premium';
        const notes = sanitizeString(req.body?.notes, 500);

        const prompt = `Create a practical, architect-grade ${mode} design concept for SHREE DATTA CONSTRUCTIONS in India.
Space / Building Type: ${spaceType}
Architectural Style: ${style}
Approximate Area: ${areaSqFt} sq.ft
Finish Tier: ${budgetTier}
Additional Preferences: ${notes || 'Climate responsive, warm gold & neutral natural textures, low maintenance'}

Provide concrete Indian materials, lighting design, spatial elements, realistic indicative cost per sq.ft in INR, and actionable engineering tips.`;

        const response = await generateAI({
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  conceptTitle: { type: Type.STRING },
                  architecturalVision: { type: Type.STRING },
                  estimatedCostPerSqFtInr: { type: Type.STRING },
                  keyMaterials: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        element: { type: Type.STRING },
                        material: { type: Type.STRING },
                        finish: { type: Type.STRING },
                      },
                      required: ['element', 'material', 'finish'],
                    },
                  },
                  lightingStrategy: { type: Type.ARRAY, items: { type: Type.STRING } },
                  spatialSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  climateAndVastuNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'conceptTitle',
                  'architecturalVision',
                  'estimatedCostPerSqFtInr',
                  'keyMaterials',
                  'lightingStrategy',
                  'spatialSuggestions',
                  'climateAndVastuNotes',
                ],
              },
            },
        });

        return res.json({ result: JSON.parse((response.text ?? '{}').trim()) });
      }

      if (mode === 'colors') {
        const space = sanitizeString(req.body?.space, 80) || 'Modern Villa Exterior';
        const mood = sanitizeString(req.body?.mood, 80) || 'Timeless Architectural Navy & Warm Gold';
        const lighting = sanitizeString(req.body?.lighting, 60) || 'Bright Natural Daylight + Warm Dusk LED';

        const prompt = `Generate 3 distinct, production-ready architectural colour combinations for "${space}" with mood "${mood}" and lighting "${lighting}".
For each palette provide 5 valid 6-digit hex colors assigned to architectural surfaces (Primary Wall, Secondary Surface, Cladding/Wood Accent, Trim/Ceiling, Metal/Gold Hardware), plus paint finish guidance (e.g. Exterior Weather-Shield Matte, Royale Emulsion).`;

        const response = await generateAI({
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  palettes: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        rationale: { type: Type.STRING },
                        finishRecommendation: { type: Type.STRING },
                        swatches: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            properties: {
                              role: { type: Type.STRING },
                              colorName: { type: Type.STRING },
                              hex: { type: Type.STRING },
                            },
                            required: ['role', 'colorName', 'hex'],
                          },
                        },
                      },
                      required: ['name', 'rationale', 'finishRecommendation', 'swatches'],
                    },
                  },
                },
                required: ['palettes'],
              },
            },
        });

        return res.json({ result: JSON.parse((response.text ?? '{}').trim()) });
      }

      if (mode === 'house-plan') {
        const plotWidth = Math.max(18, Math.min(120, Number(req.body?.plotWidth) || 30));
        const plotLength = Math.max(25, Math.min(160, Number(req.body?.plotLength) || 50));
        const facing = sanitizeString(req.body?.facing, 20) || 'East';
        const configuration = sanitizeString(req.body?.configuration, 40) || '3 BHK';
        const floors = sanitizeString(req.body?.floors, 20) || 'G+1';
        const vastuCompliant = Boolean(req.body?.vastuCompliant);
        const style = sanitizeString(req.body?.style, 60) || 'Contemporary Luxury';

        const prompt = `Design a clean, non-overlapping 2D ground-floor architectural layout for a ${plotWidth} ft (width, X-axis: 0 to ${plotWidth}) by ${plotLength} ft (depth, Y-axis: 0 to ${plotLength}) plot.
Facing: ${facing}
Configuration: ${configuration}, Floors: ${floors}, Style: ${style}, Vastu Compliant: ${vastuCompliant ? 'Yes' : 'Optional'}.

Rules for coordinates:
- Leave realistic setbacks (e.g., 2 ft on sides, 4 ft front, 3 ft rear) so buildable area fits neatly inside x=[2..${plotWidth - 2}], y=[4..${plotLength - 3}].
- Every room rectangle {x, y, width, height} must stay strictly within 0..${plotWidth} and 0..${plotLength} and MUST NOT overlap other rooms.
- Include essential rooms (Living/Drawing Room, Dining, Kitchen, Master Bedroom, Bedroom 2, Bathrooms, Staircase/Foyer, Parking/Porch).
- Zone must be one of: "public", "private", "service", "circulation", "outdoor".`;

        const response = await generateAI({
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  planTitle: { type: Type.STRING },
                  architecturalNotes: { type: Type.STRING },
                  vastuHighlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                  structuralRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
                  rooms: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        zone: { type: Type.STRING },
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        width: { type: Type.NUMBER },
                        height: { type: Type.NUMBER },
                        notes: { type: Type.STRING },
                      },
                      required: ['name', 'zone', 'x', 'y', 'width', 'height', 'notes'],
                    },
                  },
                },
                required: [
                  'planTitle',
                  'architecturalNotes',
                  'vastuHighlights',
                  'structuralRecommendations',
                  'rooms',
                ],
              },
            },
        });

        return res.json({ result: JSON.parse((response.text ?? '{}').trim()) });
      }

      return res.status(400).json({ error: 'Invalid design concept mode.' });
    } catch (err) {
      return handleAiError(res, err, 'RUTUILOVEX Design Studio generation');
    }
  });

  // 5. Blueprint PDF / Image Reader (Multimodal Gemini Analysis)
  app.post('/api/ai/blueprint-reader', async (req: Request, res: Response) => {
    const fileName = sanitizeString(req.body?.fileName, 140) || 'blueprint';
    const mimeType = sanitizeString(req.body?.mimeType, 60);
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
    const focusArea = sanitizeString(req.body?.focusArea, 250);

    if (!ALLOWED_BLUEPRINT_MIMES.has(mimeType)) {
      return res.status(400).json({
        error: 'Unsupported file format. Please upload a PDF, PNG, JPG, or WebP architectural blueprint.',
      });
    }

    if (!base64Data) {
      return res.status(400).json({ error: 'Uploaded file data is missing.' });
    }

    const estimatedBytes = Math.floor((base64Data.length * 3) / 4);
    if (estimatedBytes > MAX_BASE64_BYTES) {
      return res.status(413).json({
        error: 'Blueprint file exceeds the 10 MB upload limit. Please upload a smaller PDF or image.',
      });
    }

    try {
      const prompt = `You are a senior structural civil engineer & architect reviewing an uploaded architectural blueprint or floor plan (${fileName}) for SHREE DATTA CONSTRUCTIONS.
${focusArea ? `Client review focus: ${focusArea}` : ''}

Analyze the visible drawing carefully and accurately. Do NOT invent dimensions that are illegible—mark unclear dimensions explicitly as "Unlabeled / Verify on CAD".
Extract:
- Document classification
- Estimated total area if readable or calculable from visible labels
- List of detected rooms/spaces with approximate dimensions and engineering notes
- Structural observations (column grid hints, load-bearing walls, staircase placement, spans)
- Circulation, daylight, and ventilation review
- Potential design risks or missing details to verify before construction
- Preliminary material/BOQ planning hints`;

      const response = await generateAI({
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                documentType: { type: Type.STRING },
                estimatedTotalArea: { type: Type.STRING },
                executiveSummary: { type: Type.STRING },
                detectedRooms: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      dimensions: { type: Type.STRING },
                      notes: { type: Type.STRING },
                    },
                    required: ['name', 'dimensions', 'notes'],
                  },
                },
                structuralObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
                circulationAndVentilation: { type: Type.ARRAY, items: { type: Type.STRING } },
                potentialRisksOrMissingDetails: { type: Type.ARRAY, items: { type: Type.STRING } },
                materialPlanningHints: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'documentType',
                'estimatedTotalArea',
                'executiveSummary',
                'detectedRooms',
                'structuralObservations',
                'circulationAndVentilation',
                'potentialRisksOrMissingDetails',
                'materialPlanningHints',
              ],
            },
          },
      });

      return res.json({ analysis: JSON.parse((response.text ?? '{}').trim()) });
    } catch (err) {
      return handleAiError(res, err, 'Blueprint PDF Reader analysis');
    }
  });

  // 6. SHREE Data Intelligence AI Brief (Analyzes current dashboard dataset transparently)
  app.post('/api/ai/analytics-brief', async (req: Request, res: Response) => {
    const scopeLabel = sanitizeString(req.body?.scopeLabel, 100) || 'All Sample Projects';
    const metricsSummary = sanitizeString(JSON.stringify(req.body?.metrics ?? {}), 3500);

    try {
      const response = await generateAI({
          contents: `You are the Construction Operations Analyst for SHREE DATTA CONSTRUCTIONS.
Review the following clearly labelled SAMPLE portfolio analytics metrics for "${scopeLabel}" and produce a crisp executive brief covering cost control, material wastage mitigation, labour productivity levers, and project delay risk actions. Explicitly state that conclusions are derived from the loaded sample dataset and ready for live ERP sync.

Data:\n${metricsSummary}`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                costInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
                delayMitigationActions: { type: Type.ARRAY, items: { type: Type.STRING } },
                growthOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                dataNote: { type: Type.STRING },
              },
              required: [
                'headline',
                'costInsights',
                'delayMitigationActions',
                'growthOpportunities',
                'dataNote',
              ],
            },
          },
      });

      return res.json({ brief: JSON.parse((response.text ?? '{}').trim()) });
    } catch (err) {
      return handleAiError(res, err, 'RUTUILOVEX Data Intelligence executive brief');
    }
  });

  // Frontend Vite Dev Middleware or Production Static Build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    // SPA fallback that works on both Express 4 and 5 (Express 5 rejects '*').
    app.use((req: Request, res: Response, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SHREE DATTA CONSTRUCTIONS platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
