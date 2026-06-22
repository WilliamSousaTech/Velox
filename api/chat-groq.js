// api/chat-groq.js — Vercel Serverless Function
// Fallback: Groq API com Llama 3.3 70B via fetch nativo (sem SDK extra)

const RATE_LIMIT = new Map();
const MAX_REQ = 20;
const WINDOW_MS = 60_000;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    // Rate limiting por IP
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = RATE_LIMIT.get(ip) || { count: 0, start: now };
    if (now - entry.start > WINDOW_MS) { entry.count = 0; entry.start = now; }
    entry.count++;
    RATE_LIMIT.set(ip, entry);
    if (entry.count > MAX_REQ) {
        return res.status(429).json({ error: 'Rate limit exceeded' });
    }

    const { messages, systemPrompt } = req.body || {};
    if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Campo "messages" obrigatório (array).' });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'GROQ_API_KEY não configurada.' });
    }

    // Monta array de mensagens no formato OpenAI-compatible (que Groq aceita)
    const groqMessages = [];
    if (systemPrompt) {
        groqMessages.push({ role: 'system', content: systemPrompt });
    }
    for (const m of messages) {
        groqMessages.push({ role: m.role, content: m.content });
    }

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10_000);

        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile',
                messages: groqMessages,
                temperature: 0.75,
                max_tokens: 512,
            }),
            signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
            const errBody = await response.text();
            console.error('[chat-groq.js] Groq HTTP', response.status, errBody);
            return res.status(response.status).json({ error: `Groq HTTP ${response.status}` });
        }

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content ?? '';
        return res.status(200).json({ text });
    } catch (err) {
        console.error('[chat-groq.js] Groq error:', err?.message || err);
        return res.status(500).json({ error: err?.message || 'Erro interno Groq' });
    }
}
