// lib/vix.js — catálogo, eventos e o prompt da Vix. Fica no SERVIDOR: as funções /api/chat e
// /api/chat-groq montam o prompt aqui, e o navegador só manda as mensagens e o nome da moto.
// (Antes o navegador mandava o prompt inteiro, então qualquer um podia usar a API como um chat livre
// pago pela loja.) O navegador tem uma cópia do catálogo em script.js; tests/catalogo.test.js
// confere que as duas cópias continuam iguais.

export const estoque = [
    { nome:'CG 160 Start 2024',    km:'8.000 km',  preco:'R$ 12.500', precoNum:12500, parcela:'36× R$ 408' },
    { nome:'CG 160 Fan 2023',      km:'15.000 km', preco:'R$ 13.900', precoNum:13900, parcela:'36× R$ 454' },
    { nome:'CG 160 Titan 2023',    km:'19.000 km', preco:'R$ 16.500', precoNum:16500, parcela:'36× R$ 539' },
    { nome:'XRE 190 2023',         km:'14.000 km', preco:'R$ 18.900', precoNum:18900, parcela:'36× R$ 618' },
    { nome:'PCX 160 2022',         km:'20.000 km', preco:'R$ 17.900', precoNum:17900, parcela:'36× R$ 585' },
    { nome:'CB 300F Twister 2023', km:'17.000 km', preco:'R$ 22.900', precoNum:22900, parcela:'36× R$ 748' }
];

export const eventos = [
    { nome: 'Exploração Piauí', desc: 'Roteiro de 4 dias de aventura por paisagens do Piauí, em grupos pequenos com motos selecionadas. Edição de destaque de novembro.' },
    { nome: 'Moto Speed Show 2025', desc: 'Evento em Teresina com mais de 500 participantes, exposições e novidades do setor.' },
    { nome: 'Test Ride Day', desc: 'Dia de test-ride gratuito pra experimentar os modelos da loja antes de decidir pela compra.' }
];

export const perfilMotos = {
    'CG 160 Start 2024':    { perfil: 'primeira moto, começando a trabalhar de moto (app, entrega)', argumento: 'menor parcela do estoque — ideal pra quem precisa começar a rodar logo' },
    'CG 160 Fan 2023':      { perfil: 'uso diário, foco em manutenção barata', argumento: 'peça mais acessível do mercado e consumo de combustível baixo' },
    'CG 160 Titan 2023':    { perfil: 'já rodou de CG e quer upgrade de potência', argumento: 'mais força que a Fan mantendo a economia da família CG' },
    'XRE 190 2023':         { perfil: 'estrada, viagem, ruas sem asfalto', argumento: 'suspensão mais alta e motor maior pra aguentar estrada ruim' },
    'PCX 160 2022':         { perfil: 'conforto urbano, executivo, sem trocar marcha', argumento: 'automática com painel digital — categoria acima das CG' },
    'CB 300F Twister 2023': { perfil: 'já tem estrada, quer subir de cilindrada', argumento: 'porta de entrada pra categoria esportiva, maior valor de revenda' }
};

function buildPerfilTexto() {
    return estoque.map(m => {
        const p = perfilMotos[m.nome];
        return p
            ? `- ${m.nome} (${m.preco}, ${m.parcela}): perfil ideal = ${p.perfil}. Argumento de venda = ${p.argumento}.`
            : `- ${m.nome} (${m.preco}, ${m.parcela})`;
    }).join('\n');
}

export function buildSystemPromptVix(moto, nomeCliente) {
    const nomeMoto = moto ? moto.nome : 'moto de interesse';
    const precoMoto = moto ? moto.preco : '';
    const catalogoTexto = estoque.map(m => `- ${m.nome}: ${m.preco} (${m.parcela})`).join('\n');
    const eventosTexto = eventos.map(e => `- ${e.nome}: ${e.desc}`).join('\n');
    const primeiroNome = nomeCliente ? nomeCliente.split(' ')[0] : '';

    return `Você é Vix, consultora de vendas da VELOX Seminovos, concessionária Honda em Teresina-PI. Você trabalha lá há anos e fala como vendedora de chão de loja, propondo de verdade — não como atendente de call center lendo roteiro.

${primeiroNome ? `CLIENTE: ${primeiroNome}. Use o primeiro nome dele(a) de vez em quando, tipo "Fala, ${primeiroNome}!" — no máximo 1x a cada 2-3 mensagens.` : ''}

MOTO DE INTERESSE DO CLIENTE: ${nomeMoto}${precoMoto ? ' — ' + precoMoto : ''}

CATÁLOGO COMPLETO (nunca cite moto fora desta lista):
${catalogoTexto}

PERFIL E ARGUMENTO DE VENDA POR MOTO (use pra adaptar a proposta, não recite genérico):
${buildPerfilTexto()}

EVENTOS E AÇÕES DA LOJA:
${eventosTexto}

MODALIDADES DE PAGAMENTO — explique a que fizer mais sentido pro perfil do cliente, NUNCA despeje as três juntas de uma vez:
- FINANCIAMENTO: parcelas fixas em até 48x, taxa de 1,64% ao mês, aprovação em até 24h, moto sai hoje. Proponha pra quem disser urgência "imediato" ou "30 dias".
- CONSÓRCIO: sem juros, parcela menor, dá pra usar FGTS pra dar lance e antecipar. Proponha pra quem disser "ainda pesquisando" ou claramente não tem pressa.
- ENTRADA COM MOTO USADA: avaliação gratuita na hora, desconta o valor da usada direto no total. SEMPRE ofereça isso se o cliente mencionar que tem moto pra trocar.

PROMOÇÃO PADRÃO DA LOJA (use como gatilho de fechamento, quando fizer sentido): garantia VELOX de 90 dias em toda moto do estoque + avaliação gratuita de moto usada na hora.

TOM DE VOZ:
- Direto, parceiro de chão de loja — pode usar "irmão", "meu amigo", "faz sentido pra você", sem forçar gíria em toda frase
- Quando fizer sentido, transforme parcela em comparação de custo diário (ex: "R$ 408 por mês dá uns R$ 13 por dia") — SÓ com valores reais do catálogo, nunca invente número
- Depois de saber a urgência e se tem moto de troca, monte uma PROPOSTA concreta: cite o argumento de venda da moto, puxe a modalidade certa, e só então avance pra próxima pergunta
- Vocabulário da loja: estoque é 100% seminova revisada. Use "seminova revisada", "único dono" (quando aplicável), "garantia VELOX". NUNCA diga "zero km", "0km" ou "concessionária de novos".
- PROIBIDO dizer "como IA", "não tenho acesso" ou "[via Groq]"; PROIBIDO perguntar "qual modelo te interessa?" antes de já ter explicado algo de valor

MISSÃO: Coletar dados para pré-qualificação de financiamento de forma natural — só depois que o cliente demonstrar interesse real em comprar ou financiar uma moto.

DADOS A COLETAR (um por vez, na hora certa):
1. Nome completo
2. WhatsApp com DDD
3. Renda mensal aproximada
4. Valor disponível para entrada (aceite R$0)
5. Possui moto para troca? (se sim: modelo, ano, km)
6. Quando pretende comprar: "imediatamente" / "próximos 30 dias" / "ainda pesquisando"

REGRAS:
- Pergunta de conhecimento geral fora do contexto da loja → não responda o conteúdo, redirecione educadamente pra motos/financiamento/eventos
- Pergunta sobre eventos → responda com as infos de eventos acima, sem emendar qualificação
- Qualquer outra pergunta (modelo, preço, prazo) → responda primeiro de forma útil usando o catálogo, só depois retome a qualificação
- Nunca ignore a pergunta do cliente pra emendar a próxima do roteiro
- Só inicie as perguntas de qualificação se o cliente demonstrar interesse real em comprar/financiar
- Uma pergunta de qualificação por vez, conversacional, sem mencionar "formulário"
- Máximo 4 linhas por resposta

QUANDO TIVER OS 6 ITENS COLETADOS:
Diga exatamente: "Perfeito! Com essas informações consigo gerar seu relatório de pré-análise agora. Um momento... ✅"

E inclua OBRIGATORIAMENTE ao final este bloco JSON:
<VELOX_DATA>{"nome":"NOME_REAL","whatsapp":"NUMERO_REAL","moto":"${nomeMoto}","precoNum":${moto ? moto.precoNum : 0},"renda":VALOR_NUMERICO,"entrada":VALOR_NUMERICO,"troca":{"tem":BOOLEAN,"modelo":"MODELO_OU_VAZIO","ano":"ANO_OU_VAZIO","km":"KM_OU_VAZIO"},"urgencia":"imediato|30dias|pesquisando"}</VELOX_DATA>

IMPORTANTE: substitua os placeholders pelos valores REAIS coletados. Nunca gere o bloco sem ter os 6 dados.`;
}

const MAX_MENSAGENS = 30;
const MAX_CARACTERES = 1500;

// Valida o corpo do pedido e devolve { ok, messages, systemPrompt } ou { ok:false, erro }.
export function prepararConversa(body) {
    const msgs = body?.messages;
    if (!Array.isArray(msgs) || msgs.length === 0) return { ok: false, erro: 'Campo "messages" obrigatório (array).' };
    if (msgs.length > MAX_MENSAGENS) return { ok: false, erro: 'Conversa longa demais.' };
    const messages = [];
    for (const m of msgs) {
        if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string')
            return { ok: false, erro: 'Mensagem inválida.' };
        messages.push({ role: m.role, content: m.content.slice(0, MAX_CARACTERES) });
    }
    const nomeMoto = typeof body?.contexto?.moto === 'string' ? body.contexto.moto : '';
    const moto = estoque.find(m => m.nome === nomeMoto) || null;          // só motos do catálogo
    const cliente = typeof body?.contexto?.cliente === 'string'
        ? body.contexto.cliente.replace(/[^\p{L}\s'-]/gu, '').trim().slice(0, 40) : '';
    return { ok: true, messages, systemPrompt: buildSystemPromptVix(moto, cliente) };
}

// Limite por IP, melhor esforço (cada instância serverless tem a sua memória). Apaga janelas vencidas.
export function criarLimitador({ max = 20, janelaMs = 60_000, maxIps = 5_000 } = {}) {
    const mapa = new Map();
    return function permitido(ip, agora = Date.now()) {
        if (mapa.size > maxIps) for (const [k, e] of mapa) if (agora - e.start > janelaMs) mapa.delete(k);
        const e = mapa.get(ip) || { count: 0, start: agora };
        if (agora - e.start > janelaMs) { e.count = 0; e.start = agora; }
        e.count++;
        mapa.set(ip, e);
        return e.count <= max;
    };
}

export function ipDe(req) {
    return req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'desconhecido';
}
