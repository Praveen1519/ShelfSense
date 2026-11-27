/**
 * geminiService.js
 * Core Gemini API wrapper — handles text generation, structured output (JSON mode),
 * and function/tool calling with safety settings.
 *
 * Uses: @google/generative-ai SDK
 */

const { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } = require('@google/generative-ai');

// ── Safety settings for retail context (allow product discussions) ─────────────
const SAFETY_SETTINGS = [
  { category: HarmCategory.HARM_CATEGORY_HARASSMENT,       threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,      threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
  { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
];

// ── Singleton GenAI client ────────────────────────────────────────────────────
let genAI = null;

const getClient = () => {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY environment variable is not set.');
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
};

// ── Model factory ─────────────────────────────────────────────────────────────
const getModel = (modelName = 'gemini-1.5-flash') => {
  return getClient().getGenerativeModel({
    model: modelName,
    safetySettings: SAFETY_SETTINGS,
  });
};

/**
 * generateText — simple text completion with an optional system prompt.
 * @param {string} userMessage
 * @param {string} [systemPrompt]
 * @param {string} [model]
 * @returns {Promise<string>}
 */
const generateText = async (userMessage, systemPrompt = '', model = 'gemini-1.5-flash') => {
  const geminiModel = getModel(model);
  const result = await geminiModel.generateContent({
    systemInstruction: systemPrompt || undefined,
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
  });
  const response = result.response;
  return response.text();
};

/**
 * generateStructuredOutput — returns parsed JSON validated with Zod schema.
 * Uses JSON mode via responseMimeType.
 * @param {string} prompt
 * @param {import('zod').ZodTypeAny} schema
 * @param {string} [systemPrompt]
 * @returns {Promise<object>}
 */
const generateStructuredOutput = async (prompt, schema, systemPrompt = '') => {
  const geminiModel = getModel('gemini-1.5-flash');

  const result = await geminiModel.generateContent({
    systemInstruction: systemPrompt || undefined,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const rawJson = result.response.text();

  let parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch (e) {
    throw new Error(`Gemini returned invalid JSON: ${rawJson.slice(0, 200)}`);
  }

  // Zod validation — throws ZodError if schema mismatch
  return schema.parse(parsed);
};

/**
 * callWithTools — Gemini function calling.
 * @param {string} userMessage
 * @param {Array<object>} tools  — Gemini tool definitions array
 * @param {string} [systemPrompt]
 * @returns {Promise<{ text: string|null, functionCalls: Array }>}
 */
const callWithTools = async (userMessage, tools, systemPrompt = '') => {
  const geminiModel = getModel('gemini-1.5-flash');

  const result = await geminiModel.generateContent({
    systemInstruction: systemPrompt || undefined,
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    tools: [{ functionDeclarations: tools }],
  });

  const candidate = result.response.candidates?.[0];
  if (!candidate) throw new Error('No candidate returned by Gemini');

  const functionCalls = [];
  let text = null;

  for (const part of candidate.content.parts) {
    if (part.functionCall) {
      functionCalls.push(part.functionCall);
    } else if (part.text) {
      text = part.text;
    }
  }

  return { text, functionCalls };
};

/**
 * continueWithToolResults — sends tool results back to Gemini and gets final response.
 * @param {Array} history  — previous turn contents array
 * @param {Array} toolResults — array of { name, response } objects
 * @param {string} [systemPrompt]
 * @returns {Promise<string>}
 */
const continueWithToolResults = async (history, toolResults, systemPrompt = '') => {
  const geminiModel = getModel('gemini-1.5-flash');

  const toolResponseParts = toolResults.map(tr => ({
    functionResponse: {
      name: tr.name,
      response: tr.response,
    },
  }));

  const result = await geminiModel.generateContent({
    systemInstruction: systemPrompt || undefined,
    contents: [
      ...history,
      { role: 'tool', parts: toolResponseParts },
    ],
  });

  return result.response.text();
};

/**
 * generateEmbedding — returns a 768-dimensional embedding vector for the given text.
 * Uses text-embedding-004 model.
 * @param {string} text
 * @returns {Promise<number[]>}
 */
const generateEmbedding = async (text) => {
  const embeddingModel = getClient().getGenerativeModel({ model: 'text-embedding-004' });
  const result = await embeddingModel.embedContent(text);
  return result.embedding.values;
};

module.exports = {
  generateText,
  generateStructuredOutput,
  callWithTools,
  continueWithToolResults,
  generateEmbedding,
};
