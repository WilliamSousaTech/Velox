// api/chat.js — Vercel Serverless Function
// Integração com Google Gemini 2.0 Flash via @google/genai v2.x

import { GoogleGenAI } from '@google/genai';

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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'GEMINI_API_KEY não configurada.' });
    }

    try {
        const ai = new GoogleGenAI({ apiKey });

        // Converte histórico para o formato do SDK v2
        const contents = messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }));

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 10_000);

        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash',
            contents,
            config: {
                systemInstruction: systemPrompt || '',
                temperature: 0.75,
                maxOutputTokens: 512,
            },
        });

        clearTimeout(timeout);

        const text = response.text ?? '';
        return res.status(200).json({ text });
    } catch (err) {
        console.error('[chat.js] Gemini error:', err?.message || err);
        return res.status(500).json({ error: err?.message || 'Erro interno Gemini' });
    }
}
