const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 60000;
const MAX_ATTEMPTS = 3;
const DEFAULT_RETRY_DELAY_MS = 2000;
const DEFAULT_THINKING_LEVEL = "low";
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models";

class AiServiceError extends Error {
    constructor(code, message) {
        super(message);
        this.name = "AiServiceError";
        this.code = code;
    }
}

function buildGenerationConfig(responseSchema) {
    const config = {
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.4,
    };

    const level = process.env.GEMINI_THINKING_LEVEL !== undefined
        ? process.env.GEMINI_THINKING_LEVEL
        : DEFAULT_THINKING_LEVEL;

    if (level && level !== "off") {
        config.thinkingConfig = { thinkingLevel: level };
    }

    return config;
}
async function sendRequest(model, apiKey, prompt, responseSchema) {
    try {
        return await fetch(`${API_URL}/${encodeURIComponent(model)}:generateContent`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: buildGenerationConfig(responseSchema),
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch (error) {
        if (error.name === "TimeoutError" || error.name === "AbortError") {
            throw new AiServiceError("timeout", "The AI service took too long to answer.");
        }
        throw new AiServiceError("unreachable", "The AI service could not be reached.");
    }
}

async function generateText(prompt, responseSchema) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new AiServiceError("not_configured", "GEMINI_API_KEY is not set.");
    }

    const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
    const retryDelay = process.env.GEMINI_RETRY_DELAY_MS !== undefined
        ? Number(process.env.GEMINI_RETRY_DELAY_MS)
        : DEFAULT_RETRY_DELAY_MS;

    let response;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
        response = await sendRequest(model, apiKey, prompt, responseSchema);

        if (response.status !== 503 || attempt === MAX_ATTEMPTS) {
            break;
        }

        await new Promise((resolve) => setTimeout(resolve, retryDelay * attempt));
    }

    if (!response.ok) {
        const detail = await response.text().catch(() => "");
         console.error("Gemini error body:", detail);
         throw new AiServiceError("http_error", `The AI service answered with status ${response.status}.`);
    }

    let body;
    try {
        body = await response.json();
    } catch (error) {
        throw new AiServiceError("invalid", "The AI service sent an unreadable answer.");
    }

    const parts = body && body.candidates && body.candidates[0] && body.candidates[0].content
        ? body.candidates[0].content.parts || []
        : [];
    const text = parts.map((part) => part.text || "").join("").trim();

    if (!text) {
        throw new AiServiceError("empty", "The AI service sent an empty answer.");
    }

    return text;
}

module.exports = { generateText, AiServiceError, DEFAULT_MODEL, TIMEOUT_MS, MAX_ATTEMPTS };