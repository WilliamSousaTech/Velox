import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const MODEL = 'gemini-2.5-flash';   // rápido e barato, ideal para chat de vendas
const MAX_HISTORICO = 20;           // últimas N mensagens consideradas no contexto
const MAX_CHARS_MSG = 1000;         // limite de tamanho por mensagem


const janelas = new Map();
const JANELA_MS = 60_000;
const LIMITE_POR_JANELA = 15;

function podeProcessar(ip) {
    const agora = Date.now();
    const lista = (janelas.get(ip) || []).filter((t) => agora - t < JANELA_MS);
    lista.push(agora);
    janelas.set(ip, lista);
    return lista.length <= LIMITE_POR_JANELA;
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Método não permitido.' });
    }

    if (!process.env.GEMINI_API_KEY) {
        console.error('GEMINI_API_KEY não configurada nas variáveis de ambiente da Vercel.');
        return res.status(500).json({ error: 'Chat indisponível no momento. Fale pelo WhatsApp.' });
    }

    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'desconhecido';
    if (!podeProcessar(ip)) {
        return res.status(429).json({ error: 'Muitas mensagens em pouco tempo. Aguarde um instante e tente de novo.' });
    }

    const { mensagem, historico, sistema } = req.body || {};

    if (!mensagem || typeof mensagem !== 'string' || !mensagem.trim()) {
        return res.status(400).json({ error: 'Mensagem vazia.' });
    }

    try {
        // Converte o histórico do front-end ({role:'user'|'assistant', content})
        // para o formato que o Gemini espera ({role:'user'|'model', parts:[{text}]})
        const contents = (Array.isArray(historico) ? historico : [])
            .filter((m) => m && typeof m.content === 'string' && m.content.trim())
            .slice(-MAX_HISTORICO)
            .map((m) => ({
                role: m.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: m.content.slice(0, MAX_CHARS_MSG) }]
            }));

        // Garantia: se por algum motivo o histórico vier vazio, usa a mensagem atual
        if (contents.length === 0) {
            contents.push({ role: 'user', parts: [{ text: mensagem.slice(0, MAX_CHARS_MSG) }] });
        }

        const resposta = await ai.models.generateContent({
            model: MODEL,
            contents,
            config: {
                systemInstruction:
                    typeof sistema === 'string' && sistema.trim()
                        ? sistema
                        : 'Você é um assistente de vendas simpático e direto.',
                temperature: 0.7,
                maxOutputTokens: 400
            }
        });

        const texto = (resposta.text || '').trim();

        if (!texto) {
            return res.status(200).json({
                reply: 'Não consegui pensar em uma resposta agora. Pode reformular sua pergunta?'
            });
        }

        return res.status(200).json({ reply: texto });

    } catch (erro) {
        console.error('Erro ao chamar a API do Gemini:', erro);

        const msg = String(erro?.message || erro);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.toLowerCase().includes('quota')) {
            return res.status(429).json({ error: 'Estamos com muita demanda agora. Tente novamente em alguns segundos.' });
        }

        return res.status(500).json({ error: 'Erro ao processar sua mensagem. Tente novamente ou fale pelo WhatsApp.' });
    }
}