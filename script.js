
async function callAI(messages, systemPrompt) {
    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages, systemPrompt })
        });
        if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
        const d = await res.json();
        if (!d.text) throw new Error('Gemini retornou resposta vazia');
        return { texto: d.text, origem: 'gemini' };
    } catch (errGemini) {
        console.warn('⚠️ Gemini indisponível, ativando fallback Groq...', errGemini.message);
    }

    try {
        const res = await fetch('/api/chat-groq', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages, systemPrompt })
        });
        if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
        const d = await res.json();
        if (!d.text) throw new Error('Groq retornou resposta vazia');
        return { texto: d.text, origem: 'groq' };
    } catch (errGroq) {
        console.error('❌ Groq também falhou:', errGroq.message);
        throw new Error('Todos os provedores de IA estão indisponíveis');
    }
}

async function chamarVix() {
    try {
        const { texto, origem } = await callAI(
            chatHistorico,
            buildSystemPromptVix(motoSelecionada)
        );
        const dot = document.getElementById('vix-digitando');
        if (dot) dot.remove();

        const match   = texto.match(/<VELOX_DATA>([\s\S]*?)<\/VELOX_DATA>/);
        const visivel = texto.replace(/<VELOX_DATA>[\s\S]*?<\/VELOX_DATA>/g, '').trim();
        chatHistorico.push({ role: 'assistant', content: texto });

        const labelOrigem = origem === 'groq'
            ? ' <span style="font-size:10px;opacity:.4">[via Groq]</span>' : '';
        adicionarMensagem('bot', visivel + labelOrigem);

        if (match) {
            try {
                leadDataCapturado = JSON.parse(match[1].trim());
                scoreCalculado    = calcularScore(leadDataCapturado);
                setTimeout(() => { chatPhase = 'report'; renderizarRelatorio(); }, 1800);
            } catch(e) { console.error('Parse VELOX_DATA:', e); }
        }
    } catch (err) {
        const dot = document.getElementById('vix-digitando');
        if (dot) dot.remove();
        adicionarMensagem('bot',
            `⚠️ Sistemas indisponíveis. Fale pelo WhatsApp: <strong>${loja.whatsapp}</strong>`
        );
    }
}
