// api/chat.js — Vercel Serverless Function: Vix com o Google Gemini.
// O prompt é montado aqui (lib/vix.js); o navegador manda só as mensagens e o nome da moto.

import { criarLimitador, ipDe, prepararConversa } from '../lib/vix.js';

const permitido = criarLimitador({ max: 20, janelaMs: 60_000 });
const TIMEOUT_MS = 10_000;
const MODELO = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
    if (!permitido(ipDe(req))) return res.status(429).json({ error: 'Rate limit exceeded' });

    const conversa = prepararConversa(req.body);
    if (!conversa.ok) return res.status(400).json({ error: conversa.erro });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'IA indisponível.' });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: MODELO,
            contents: conversa.messages.map(m => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content }],
            })),
            config: {
                systemInstruction: conversa.systemPrompt,
                temperature: 0.75,
                maxOutputTokens: 512,
                abortSignal: controller.signal,      // sem isto o timeout não cancelava nada
            },
        });
        return res.status(200).json({ text: response.text ?? '' });
    } catch (err) {
        console.error('[chat] Gemini:', err?.message || err);
        return res.status(502).json({ error: 'IA indisponível.' });   // detalhe fica só no log
    } finally {
        clearTimeout(timer);
    }
}
