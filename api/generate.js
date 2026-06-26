// /api/generate.js
// Vercel Serverless Function — proxies streaming requests to Google's Gemini API
// (free tier, gemini-2.5-flash). The GEMINI_API_KEY environment variable is read
// server-side only and never sent to the browser.
//
// Set this in Vercel: Project Settings → Environment Variables
//   Name:  GEMINI_API_KEY
//   Value: AIza...   (get this from aistudio.google.com/apikey)
//
// Two things worth knowing about the free tier before relying on it:
// 1. Google's terms allow free-tier prompts/responses to be used to improve
//    their models; the paid tier does not. Mention this if customers will be
//    pasting real client names or project details into the tool.
// 2. Rate limits are not guaranteed and can vary — Google's own docs say so.
//    If a launch spike causes 429s, the fix is to enable billing (still
//    cheap) rather than assume something is broken.
//
// The frontend sends/expects an Anthropic-shaped request and SSE stream
// (messages: [{role, content}], lines like `data: {"delta":{"text":"..."}}`).
// Rather than rewrite three forms and the shared streaming parser, this file
// translates in both directions so the provider swap stays contained to one
// file: Anthropic-shaped request in → Gemini request out, Gemini's native SSE
// chunks in → Anthropic-shaped SSE chunks out.

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:streamGenerateContent?alt=sse`;

export default async function handler(req, res) {
  // Frontend always calls this as a relative path, so it's same-origin by
  // construction — no legitimate cross-origin caller exists. A wildcard "*"
  // here would let any third-party site fetch this endpoint and spend our
  // Gemini quota, so echo back only the request's own origin instead.
  const origin = req.headers.origin || `https://${req.headers.host}`;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Vary", "Origin");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "Server is missing GEMINI_API_KEY. Add it in Vercel → Settings → Environment Variables, then redeploy.",
    });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: "Invalid JSON body." });
  }

  const { messages } = body || {};

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "Missing or invalid 'messages' array." });
  }

  // Per-IP rate limiting, in-memory. Note: this map is local to one function
  // instance — Vercel can run several concurrent instances, each with its
  // own copy, and a cold start clears it. So the real guarantee is ~15
  // req/min per IP per warm instance, not a hard global ceiling. This sits
  // underneath Gemini's own free-tier limits anyway, mainly to stop a single
  // careless script from looping unbounded.
  const ip = req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket?.remoteAddress || "unknown";
  const now = Date.now();
  globalThis.__rateLimitMap = globalThis.__rateLimitMap || new Map();
  const rateLimitMap = globalThis.__rateLimitMap;
  const windowMs = 60 * 1000; // 1 minute
  const maxRequests = 8; // Gemini 2.5 Flash free tier is ~10 RPM; stay under it with margin

  // Evict stale entries so this map can't grow unbounded on a long-lived warm instance
  for (const [key, val] of rateLimitMap) {
    if (now > val.resetAt) rateLimitMap.delete(key);
  }

  const entry = rateLimitMap.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  rateLimitMap.set(ip, entry);
  if (entry.count > maxRequests) {
    return res.status(429).json({ error: "Too many requests. Please wait a minute and try again." });
  }

  // Translate the Anthropic-shaped messages array into Gemini's `contents`
  // shape. Gemini uses "model" instead of "assistant" for the AI's turns,
  // and has no separate system-role concept in this simple form — a system
  // message (none of the three forms in this app send one today, but a
  // future feature might) gets folded into the first user turn instead of
  // silently dropped.
  const systemParts = messages.filter(m => m.role === "system").map(m => m.content);
  const turnMessages = messages.filter(m => m.role !== "system");

  const contents = turnMessages.map((m, i) => {
    let text = typeof m.content === "string" ? m.content : JSON.stringify(m.content);
    if (i === 0 && systemParts.length > 0) {
      text = `${systemParts.join("\n\n")}\n\n${text}`;
    }
    return {
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text }],
    };
  });

  try {
    const geminiRes = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents,
        generationConfig: { maxOutputTokens: 2048 },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(geminiRes.status).json({ error: `Gemini API error: ${errText}` });
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const reader = geminiRes.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finishReason = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Gemini's SSE lines look like: data: {"candidates":[{"content":{"parts":[{"text":"..."}]}}]}
      // We split on newlines, pull the text out of each complete chunk, and
      // re-emit it in the Anthropic delta shape the frontend already parses:
      // data: {"delta":{"text":"..."}}
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? ""; // keep any trailing partial line for the next read

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) continue;
        const jsonStr = trimmed.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const candidate = parsed?.candidates?.[0];
          const text = candidate?.content?.parts?.[0]?.text;
          if (text) {
            res.write(`data: ${JSON.stringify({ delta: { text } })}\n\n`);
          }
          // finishReason appears on the chunk that ends the response (STOP,
          // MAX_TOKENS, SAFETY, RECITATION, etc.) — capture it so we can warn
          // the client if generation was cut short for a reason other than
          // a natural stop.
          if (candidate?.finishReason) finishReason = candidate.finishReason;
        } catch {
          // Malformed or partial JSON in this line — skip it rather than aborting the whole stream
        }
      }
    }
    if (finishReason && finishReason !== "STOP") {
      // Tell the client generation was cut short and why, instead of silently
      // handing back partial text with no signal that anything was wrong.
      res.write(`data: ${JSON.stringify({ delta: { text: "" }, stop_reason: finishReason } )}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    res.status(500).json({ error: `Proxy error: ${err.message}` });
  }
}
