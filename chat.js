// api/chat.js — Vercel Serverless Function
// A chave GEMINI_API_KEY fica aqui no servidor, nunca exposta ao navegador.

import { GoogleGenerativeAI } from '@google/generative-ai';

export default async function handler(req, res) {

    // Só aceita POST
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Método não permitido.' });
    }

    const { mensagem, historico = [], sistema = '' } = req.body;

    if (!mensagem) {
        return res.status(400).json({ error: 'Campo "mensagem" obrigatório.' });
    }

    try {
        const genAI  = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model  = genAI.getGenerativeModel({
            model: 'gemini-1.5-flash',
            systemInstruction: sistema   // contexto do VELO (estoque, loja, etc.)
        });

        // Converte o histórico do frontend para o formato do Gemini
        // { role: 'user'|'assistant', content: '...' }
        //   → { role: 'user'|'model', parts: [{ text: '...' }] }
        const historicoGemini = historico.slice(0, -1).map(function (msg) {
            return {
                role:  msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }]
            };
        });

        const chat   = model.startChat({ history: historicoGemini });
        const result = await chat.sendMessage(mensagem);
        const reply  = result.response.text();

        return res.status(200).json({ reply });

    } catch (erro) {
        console.error('[api/chat] erro:', erro);

        // Rate limit do Gemini (HTTP 429)
        if (erro.status === 429) {
            return res.status(429).json({
                error: 'Muitas perguntas ao mesmo tempo. Aguarde alguns segundos e tente novamente! 😅'
            });
        }

        return res.status(500).json({ error: 'Erro interno. Tente novamente em instantes.' });
    }
}
