/**
 * VELOX Seminovos — api/chat.js
 * Backend serverless Vercel → Gemini API
 *
 * Variável de ambiente necessária no Vercel:
 *   GEMINI_API_KEY = AIza...sua-chave-aqui
 */

// Rate limiting simples em memória (reseta a cada cold start)
const rateMap = new Map();
const RATE_LIMIT = 20;       // máx requisições por IP
const RATE_WINDOW = 60_000;  // janela de 60 segundos

function checkRateLimit(ip) {
    const now = Date.now();
    const entry = rateMap.get(ip) || { count: 0, start: now };

    if (now - entry.start > RATE_WINDOW) {
        rateMap.set(ip, { count: 1, start: now });
        return true;
    }

    if (entry.count >= RATE_LIMIT) return false;

    entry.count++;
    rateMap.set(ip, entry);
    return true;
}

export default async function handler(req, res) {
    // Apenas POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Método não permitido.' });
    }

    // Rate limiting por IP
    const ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket?.remoteAddress || 'unknown';
    if (!checkRateLimit(ip)) {
        return res.status(429).json({ error: 'Muitas requisições. Aguarde um momento.' });
    }

    // Chave da API
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'Configuração incompleta no servidor.' });
    }

    // Extrai corpo da requisição
    const { mensagem, historico = [], sistema = '' } = req.body || {};

    // Sanitização básica
    if (!mensagem || typeof mensagem !== 'string') {
        return res.status(400).json({ error: 'Mensagem inválida.' });
    }
    if (mensagem.length > 1000) {
        return res.status(400).json({ error: 'Mensagem muito longa.' });
    }

    // Monta o histórico no formato Gemini (contents)
    // Gemini usa roles "user" e "model" (não "assistant")
    const contents = historico.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
    }));

    // Garante que a última mensagem do histórico seja do usuário
    if (contents.length === 0 || contents[contents.length - 1].role !== 'user') {
        contents.push({ role: 'user', parts: [{ text: mensagem }] });
    }

    // Payload para Gemini
    const payload = {
        system_instruction: {
            parts: [{ text: sistema }]
        },
        contents,
        generationConfig: {
            maxOutputTokens: 300,
            temperature: 0.7,
        }
    };

    // Chamada à API Gemini com timeout de 10s
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    try {
        const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            }
        );

        clearTimeout(timeout);

        if (!geminiRes.ok) {
            const err = await geminiRes.json().catch(() => ({}));
            console.error('Gemini error:', err);
            return res.status(502).json({ error: 'Erro ao consultar a IA. Tente novamente.' });
        }

        const data = await geminiRes.json();

        // Extrai o texto da resposta
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
            || 'Não consegui processar sua mensagem. Tente novamente!';

        return res.status(200).json({ reply });

    } catch (err) {
        clearTimeout(timeout);

        if (err.name === 'AbortError') {
            return res.status(504).json({ error: 'Tempo limite excedido. Tente novamente.' });
        }

        console.error('handler error:', err);
        return res.status(500).json({ error: 'Erro interno no servidor.' });
    }
}
