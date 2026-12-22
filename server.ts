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

const ALLOWED_BLUEPRINT_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const MAX_BASE64_BYTES = 10 * 1024 * 1024; // 10MB decoded file cap

type AIRequest = {
  model?: string;
  contents: any;
  config?: any;
};

function getProviderConfig() {
  return {
    gemini: {
      key: process.env.GEMINI_API_KEY?.trim(),
      model: process.env.GEMINI_MODEL?.trim() || MODEL_NAME,
    },
    groq: {
      key: process.env.GROQ_API_KEY?.trim(),
      model: process.env.GROQ_MODEL?.trim(),
      url: 'https://api.groq.com/openai/v1/chat/completions',
    },
    free: {
      key: process.env.FREELLM_API_KEY?.trim(),
      model: process.env.FREELLM_MODEL?.trim(),
      url: process.env.FREELLM_BASE_URL?.trim(),
    },
  };
}

function extractPrompt(contents: any): string {
  if (typeof contents === 'string') return contents;

  if (Array.isArray(contents)) {
    return contents.map((item: any) => {
      const role = item.role || 'user';
      const content = (item.parts || [])
        .map((part: any) => part.text || '')
        .join('\n');
      return `${role}: ${content}`;
    }).join('\n');
  }

  if (contents?.parts) {
    return contents.parts
      .filter((part: any) => part.text)
      .map((part: any) => part.text)
      .join('\n');
  }

  return String(contents ?? '');
}

function hasInlineFile(contents: any): boolean {
  return Boolean(
    contents?.parts?.some((part: any) => part.inlineData)
  );
}

async function callCompatibleProvider(
  url: string,
  key: string,
  model: string,
  request: AIRequest,
  providerName: string
) {
  const contents = request.contents;

  // Standard OpenAI-compatible chat APIs cannot be
  // assumed to support PDF file input.
  if (
    hasInlineFile(contents) &&
    contents.parts.some((p: any) =>
      p.inlineData?.mimeType === 'application/pdf'
    )
  ) {
    throw new Error(
      `${providerName} PDF multimodal support is not configured.`
    );
  }

  const imageParts = contents?.parts?.filter(
  (part: any) =>
    part.inlineData?.mimeType?.startsWith('image/')
) || [];

const messageContent: any = imageParts.length
  ? [
      { type: 'text', text: prompt },
      ...imageParts.map((part: any) => ({
        type: 'image_url',
        image_url: {
          url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
        },
      })),
    ]
  : prompt;

const messages = [
  ...(system
    ? [{ role: 'system', content: system }]
    : []),
  {
    role: 'user',
    content: messageContent,
  },
];

  const jsonMode = Boolean(
    request.config?.responseMimeType === 'application/json'
  );

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
     messages,
      temperature: 0.3,
      ...(jsonMode
        ? { response_format: { type: 'json_object' } }
        : {}),
    }),
    signal: AbortSignal.timeout(45000),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      `${providerName} HTTP ${response.status}: ${
        data.error?.message || 'Provider request failed'
      }`
    );
  }

  const result = data.choices?.[0]?.message?.content;

  if (typeof result !== 'string' || !result.trim()) {
    throw new Error(`${providerName} returned an empty response.`);
  }

  return { text: result };
}

async function generateViaProviders(request: AIRequest) {
  const providers = getProviderConfig();
  const errors: string[] = [];

  // 1. Gemini - Primary
  if (providers.gemini.key) {
    try {
      const gemini = new GoogleGenAI({
        apiKey: providers.gemini.key,
      });

      const response = await generateWithRetry(() =>
        gemini.models.generateContent({
          ...request,
          model: providers.gemini.model,
        })
      );

      console.log('[AI] Success: Gemini');
      return response;
    } catch (error: any) {
      errors.push(`Gemini: ${error.message}`);
      console.warn('[AI] Gemini failed:', error.message);
    }
  }

  // 2. Groq - First fallback
  if (providers.groq.key && providers.groq.model) {
    try {
      const response = await callCompatibleProvider(
        providers.groq.url,
        providers.groq.key,
        providers.groq.model,
        request,
        'Groq'
      );

      console.log('[AI] Success: Groq');
      return response;
    } catch (error: any) {
      errors.push(`Groq: ${error.message}`);
      console.warn('[AI] Groq failed:', error.message);
    }
  }

  // 3. FreeLLMAPI - Second fallback
  if (
    providers.free.key &&
    providers.free.model &&
    providers.free.url
  ) {
    try {
      const response = await callCompatibleProvider(
        providers.free.url,
        providers.free.key,
        providers.free.model,
        request,
        'FreeLLMAPI'
      );

      console.log('[AI] Success: FreeLLMAPI');
      return response;
    } catch (error: any) {
      errors.push(`FreeLLMAPI: ${error.message}`);
      console.warn('[AI] FreeLLMAPI failed:', error.message);
    }
  }

  throw new Error(
    `All configured AI providers failed. ${errors.join(' | ')}`
  );
}

// Compatible wrapper: keeps existing route call structure.
function getGeminiClient(): any {
  return {
    models: {
      generateContent: (request: AIRequest) =>
        generateViaProviders(request),
    },
  };
}


function handleAiError(res: Response, err: unknown, fallbackContext: string) {
  const errorObj = err as { status?: number; message?: string; code?: string };
  const rawMessage = errorObj?.message || 'Unexpected AI service error';
  const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;

  if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return res.status(403).json({
      error: 'Gemini API authentication failed. Please check the GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'AI quota temporarily exceeded. Please retry in a moment or check your API billing tier.',
    });
  }
  console.error(`[RUTUILOVEX AI Error - ${fallbackContext}]:`, rawMessage);
  return res.status(502).json({
    error: `Unable to complete ${fallbackContext}. Please verify AI service configuration and try again.`,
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

async function generateWithGroq(
  systemInstruction: string,
  messages: ChatMessageInput[]
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemInstruction },
          ...messages.map((m) => ({
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content,
          })),
        ],
        temperature: 0.7,
        max_completion_tokens: 2048,
      }),
      signal: AbortSignal.timeout(30000),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Groq API error ${response.status}: ${errorText}`);
  }

  const data = await response.json() as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const reply = data.choices?.[0]?.message?.content?.trim();

  if (!reply) {
    throw new Error('Groq returned an empty response');
  }

  return reply;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // 1. Health & Capability Check (never exposes keys)
  app.get('/api/health', (_req: Request, res: Response) => {
    const aiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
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
  const ai = getGeminiClient();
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
  if (ai) {
    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents,
          config: {
            systemInstruction,
          },
        })
      );

      const geminiReply = response.text?.trim();

      if (geminiReply) {
        return res.json({ reply: geminiReply });
      }
    } catch (geminiError) {
      console.error('Gemini failed. Switching to Groq:', geminiError);
    }
  }

  try {
    const groqReply = await generateWithGroq(systemInstruction, messages);
    return res.json({ reply: groqReply });
  } catch (groqError) {
    console.error('Groq AI failed:', groqError);
  }

  return res.status(502).json({
    error: 'All AI providers are currently unavailable. Please try again later.',
  });
} catch (err) {
  console.error('AI Assistant error:', err);
  return res.status(502).json({
    error: 'Unable to generate AI response.',
  });
}

  // 3. Automatic Enquiry Summary Extraction
  app.post('/api/ai/enquiry-summary', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI enquiry summaries.',
      });
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const language = sanitizeString(req.body?.language, 10) || 'en';
    const transcript = rawMessages
      .slice(-20)
      .map((m: { role?: string; content?: string }) =>
        `${m.role === 'assistant' ? 'RUTUILOVEX AI' : 'Client'}: ${sanitizeString(m.content, 1200)}`
      )
      .join('\n');

    if (!transcript.trim()) {
      return res.status(400).json({ error: 'Conversation transcript is empty.' });
    }

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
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
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ summary: parsed });
    } catch (err) {
      return handleAiError(res, err, 'Automatic Enquiry Summary');
    }
  });

  // 4. SHREE Design Studio (Interior, Exterior, Colour Combination, House Plan Generator)
  app.post('/api/ai/design-concept', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI design concepts.',
      });
    }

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

        const response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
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
          })
        );

        return res.json({ result: JSON.parse((response.text ?? '{}').trim()) });
      }

      if (mode === 'colors') {
        const space = sanitizeString(req.body?.space, 80) || 'Modern Villa Exterior';
        const mood = sanitizeString(req.body?.mood, 80) || 'Timeless Architectural Navy & Warm Gold';
        const lighting = sanitizeString(req.body?.lighting, 60) || 'Bright Natural Daylight + Warm Dusk LED';

        const prompt = `Generate 3 distinct, production-ready architectural colour combinations for "${space}" with mood "${mood}" and lighting "${lighting}".
For each palette provide 5 valid 6-digit hex colors assigned to architectural surfaces (Primary Wall, Secondary Surface, Cladding/Wood Accent, Trim/Ceiling, Metal/Gold Hardware), plus paint finish guidance (e.g. Exterior Weather-Shield Matte, Royale Emulsion).`;

        const response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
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
          })
        );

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

        const response = await generateWithRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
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
          })
        );

        return res.json({ result: JSON.parse((response.text ?? '{}').trim()) });
      }

      return res.status(400).json({ error: 'Invalid design concept mode.' });
    } catch (err) {
      return handleAiError(res, err, 'RUTUILOVEX Design Studio generation');
    }
  });

  // 5. Blueprint PDF / Image Reader (Multimodal Gemini Analysis)
  app.post('/api/ai/blueprint-reader', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to analyze blueprints.',
      });
    }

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

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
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
        })
      );

      return res.json({ analysis: JSON.parse((response.text ?? '{}').trim()) });
    } catch (err) {
      return handleAiError(res, err, 'Blueprint PDF Reader analysis');
    }
  });

  // 6. SHREE Data Intelligence AI Brief (Analyzes current dashboard dataset transparently)
  app.post('/api/ai/analytics-brief', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets for AI analytics insights.',
      });
    }

    const scopeLabel = sanitizeString(req.body?.scopeLabel, 100) || 'All Sample Projects';
    const metricsSummary = sanitizeString(JSON.stringify(req.body?.metrics ?? {}), 3500);

    try {
      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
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
        })
      );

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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SHREE DATTA CONSTRUCTIONS platform running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
