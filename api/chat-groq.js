// api/chat-groq.js — Vercel Serverless Function: reserva da Vix com o Groq (Llama 3.3 70B), via fetch.
// Mesmo prompt e mesma validação do /api/chat (lib/vix.js).

import { criarLimitador, ipDe, prepararConversa } from '../lib/vix.js';

const permitido = criarLimitador({ max: 20, janelaMs: 60_000 });
const TIMEOUT_MS = 10_000;
const MODELO = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
    if (!permitido(ipDe(req))) return res.status(429).json({ error: 'Rate limit exceeded' });

    const conversa = prepararConversa(req.body);
    if (!conversa.ok) return res.status(400).json({ error: conversa.erro });

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return res.status(503).json({ error: 'IA indisponível.' });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
                model: MODELO,
                messages: [{ role: 'system', content: conversa.systemPrompt }, ...conversa.messages],
                temperature: 0.75,
                max_tokens: 512,
            }),
            signal: controller.signal,
        });
        if (!response.ok) {
            console.error('[chat-groq] HTTP', response.status, (await response.text()).slice(0, 300));
            return res.status(502).json({ error: 'IA indisponível.' });
        }
        const data = await response.json();
        return res.status(200).json({ text: data.choices?.[0]?.message?.content ?? '' });
    } catch (err) {
        console.error('[chat-groq]', err?.message || err);
        return res.status(502).json({ error: 'IA indisponível.' });
    } finally {
        clearTimeout(timer);
    }
}
