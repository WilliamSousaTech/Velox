// api/chat-groq.js
// Groq é gratuito: https://console.groq.com → criar conta → API Keys
// Modelo: llama-3.3-70b-versatile (rápido e capaz)

export default async function handler(req, res) {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    if (!process.env.GROQ_API_KEY) {
        return res.status(500).json({ error: 'GROQ_API_KEY não configurada' });
    }

    const { messages, systemPrompt } = req.body;
    if (!messages?.length) return res.status(400).json({ error: 'messages obrigatório' });

    try {
        const res2 = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${process.env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: 'llama-3.3-70b-versatile', // grátis e muito capaz
                max_tokens: 1000,
                temperature: 0.7,
                messages: [
                    { role: 'system', content: systemPrompt || '' },
                    ...messages.map(m => ({ role: m.role, content: m.content }))
                ]
            })
        });

        if (!res2.ok) throw new Error(`Groq HTTP ${res2.status}`);
        const d = await res2.json();
        const texto = d.choices?.[0]?.message?.content;
        if (!texto) throw new Error('Resposta vazia');

        return res.status(200).json({ text: texto });

    } catch (err) {
        console.error('[Groq] Erro:', err.message);
        return res.status(500).json({ error: err.message });
    }
}