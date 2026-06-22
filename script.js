/**
 * VELOX Seminovos — script.js
 */

// ══ 0. SESSÃO + GUARDA DE ROLE (cliente x vendedor) ══
// Sem Firebase Auth pro cliente (hardcoded, ver login.html). Vendedor passa por Firebase Auth real.
const veloxUser = JSON.parse(sessionStorage.getItem('velox_user') || 'null');
if (!veloxUser) {
    location.href = 'login.html';
}
function logoutVelox() {
    sessionStorage.removeItem('velox_user');
    if (window.auth && window.fbAuth) window.fbAuth.signOut(window.auth).catch(() => {});
    location.href = 'login.html';
}
window.logoutVelox = logoutVelox;

// ══ 1. DADOS ════════════════════════════════════════
const estoque = [
    { nome:'CG 160 Start 2024',    km:'8.000 km',  preco:'R$ 12.500', precoNum:12500, parcela:'36× R$ 408' },
    { nome:'CG 160 Fan 2023',      km:'15.000 km', preco:'R$ 13.900', precoNum:13900, parcela:'36× R$ 454' },
    { nome:'CG 160 Titan 2023',    km:'19.000 km', preco:'R$ 16.500', precoNum:16500, parcela:'36× R$ 539' },
    { nome:'XRE 190 2023',         km:'14.000 km', preco:'R$ 18.900', precoNum:18900, parcela:'36× R$ 618' },
    { nome:'PCX 160 2022',         km:'20.000 km', preco:'R$ 17.900', precoNum:17900, parcela:'36× R$ 585' },
    { nome:'CB 300F Twister 2023', km:'17.000 km', preco:'R$ 22.900', precoNum:22900, parcela:'36× R$ 748' }
];

const loja = {
    nome:     'VELOX Seminovos',
    endereco: 'Av. Frei Serafim, 1234 — Centro, Teresina-PI',
    whatsapp: '(86) 9 9999-8888',
    wppLink:  'https://wa.me/5586999998888',
    horario:  'Segunda a sábado, 8h às 18h'
};

const eventos = [
    { nome: 'Exploração Piauí', desc: 'Roteiro de 4 dias de aventura por paisagens do Piauí, em grupos pequenos com motos selecionadas. Edição de destaque de novembro.' },
    { nome: 'Moto Speed Show 2025', desc: 'Evento em Teresina com mais de 500 participantes, exposições e novidades do setor.' },
    { nome: 'Test Ride Day', desc: 'Dia de test-ride gratuito pra experimentar os modelos da loja antes de decidir pela compra.' }
];

const HORARIOS = ['09:00','10:00','11:00','14:00','15:00','16:00','17:00'];

// ══ 1.1 PERFIL DE VENDA POR MOTO (alimenta a proposta da VIX) ══
const perfilMotos = {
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

// ══ 2. HEADER SCROLL ════════════════════════════════
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 80);
}, { passive: true });

// ══ 3. REVEAL AO ROLAR ══════════════════════════════
const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
            setTimeout(() => entry.target.classList.add('visible'), i * 90);
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

// ══ 3.1 FILTRO DE TABS — CATÁLOGO (ESTOQUE) ═════════
function filterTab(btn, tag) {
    document.querySelectorAll('.catalog-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.catalog-grid .moto-card').forEach(card => {
        const tags = (card.dataset.tags || '').split(' ');
        card.style.display = (tag === 'all' || tags.includes(tag)) ? '' : 'none';
    });
}

// ══ 4. PARALLAX HERO ════════════════════════════════
const heroImg = document.querySelector('.hero-img');
const heroSec = document.querySelector('.hero');
if (heroImg && heroSec && window.matchMedia('(min-width:961px)').matches) {
    window.addEventListener('scroll', () => {
        const rect = heroSec.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
            heroImg.style.transform = `translateY(${window.scrollY * 0.22}px) scale(1.04)`;
        }
    }, { passive: true });
}

// ══ 5. MENU MOBILE ══════════════════════════════════
const hamburger  = document.getElementById('hamburger');
const nav        = document.getElementById('nav');
const navOverlay = document.getElementById('nav-overlay');
const navClose   = document.getElementById('nav-close');

function abrirNav() {
    nav.classList.add('nav-open');
    navOverlay.classList.add('active');
    hamburger.classList.add('is-open');
    hamburger.setAttribute('aria-expanded', 'true');
    navOverlay.removeAttribute('aria-hidden');
    document.body.style.overflow = 'hidden';
}
function fecharNav() {
    nav.classList.remove('nav-open');
    navOverlay.classList.remove('active');
    hamburger.classList.remove('is-open');
    hamburger.setAttribute('aria-expanded', 'false');
    navOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
}
hamburger.addEventListener('click', () => {
    nav.classList.contains('nav-open') ? fecharNav() : abrirNav();
});
navOverlay.addEventListener('click', fecharNav);
navClose.addEventListener('click', fecharNav);
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { fecharNav(); fecharChat(); fecharAvaliarMoto(); }
});
const navHasMenu = document.querySelector('.nav-has-menu');
const navWrap    = document.querySelector('.nav-wrap');
if (navHasMenu && navWrap) {
    navHasMenu.addEventListener('click', (e) => {
        if (window.innerWidth <= 960) {
            e.preventDefault();
            navWrap.classList.toggle('mega-open');
            navHasMenu.setAttribute('aria-expanded', navWrap.classList.contains('mega-open').toString());
        }
    });
}

// ══ 6. CHATBOT VIX ══════════════════════════════════

let chatPhase = 'chat';
let chatHistorico = [];
let motoSelecionada = null;
let leadDataCapturado = null;
let scoreCalculado = null;
let horarioSelecionado = null;

const botaoChat    = document.getElementById('chat-toggle');
const areaDoChat   = document.getElementById('area-do-chat');
const fecharBtn    = document.getElementById('fechar');
const inputTexto   = document.getElementById('input-texto');
const enviarBtn    = document.getElementById('enviar');
const historicoMsg = document.getElementById('historico-mensagens');

botaoChat.addEventListener('click', () => {
    areaDoChat.classList.contains('hidden') ? abrirChat() : fecharChat();
});
fecharBtn.addEventListener('click', fecharChat);

function abrirChat(moto) {
    if (moto) {
        motoSelecionada = moto;
        iniciarFluxoVix();
    }
    areaDoChat.classList.remove('hidden');
    botaoChat.setAttribute('aria-expanded', 'true');
    setTimeout(() => {
        const inp = areaDoChat.querySelector('input[type=text]:not([readonly])');
        if (inp) inp.focus();
    }, 120);
}

function fecharChat() {
    areaDoChat.classList.add('hidden');
    botaoChat.setAttribute('aria-expanded', 'false');
    botaoChat.focus();
}

function buildSystemPromptVix(moto, nomeCliente) {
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

function iniciarFluxoVix() {
    chatPhase = 'chat';
    chatHistorico = [];
    leadDataCapturado = null;
    scoreCalculado = null;
    horarioSelecionado = null;
    renderizarFaseChatAtiva();

    const nomeMoto = motoSelecionada ? motoSelecionada.nome : '';
    const primeiroNome = veloxUser?.nome ? veloxUser.nome.split(' ')[0] : '';
    const saudacao = primeiroNome ? `Olá, ${primeiroNome}! 😊` : 'Olá! 😊';

    const msgInicial = nomeMoto
        ? `${saudacao} Sou a <strong>Vix</strong>, consultora da VELOX Seminovos.\n\nVi que você se interessou pela <strong>${nomeMoto}</strong> — ótima escolha!\n\nPara verificar as melhores condições de financiamento pra você, preciso de algumas informações rápidas. Pode começar me dizendo seu <strong>nome completo</strong>?`
        : `${saudacao} Sou a <strong>Vix</strong>, consultora da VELOX Seminovos.\n\nQue bom te ver por aqui! Para te ajudar a encontrar a melhor condição de financiamento, preciso de algumas informações. Pode me dizer seu <strong>nome completo</strong>?`;

    adicionarMensagem('bot', msgInicial);
}

function interesseMoto(nomeMoto) {
    const moto = estoque.find(m => m.nome === nomeMoto) || { nome: nomeMoto, preco: '', precoNum: 0, parcela: '' };
    motoSelecionada = moto;
    abrirChat(moto);
}

function abrirChatEventos() {
    motoSelecionada = null;
    chatPhase = 'chat';
    chatHistorico = [];
    leadDataCapturado = null;
    scoreCalculado = null;
    horarioSelecionado = null;

    areaDoChat.classList.remove('hidden');
    botaoChat.setAttribute('aria-expanded', 'true');
    renderizarFaseChatAtiva();

    const listaEventos = eventos.map(e => `<strong>${e.nome}</strong>`).join(', ');
    const primeiroNome = veloxUser?.nome ? veloxUser.nome.split(' ')[0] : '';
    const saudacao = primeiroNome ? `Oi, ${primeiroNome}! 😊` : 'Oi! 😊';
    const msgInicial = `${saudacao} Sou a <strong>Vix</strong>, da VELOX Seminovos.\n\nTemos uns eventos bem legais rolando: ${listaEventos}. Quer saber mais sobre algum deles? E se quiser, já posso te ajudar a simular o financiamento de alguma moto também! 🏍️`;
    adicionarMensagem('bot', msgInicial);

    setTimeout(() => {
        const inp = areaDoChat.querySelector('input[type=text]:not([readonly])');
        if (inp) inp.focus();
    }, 120);
}

function renderizarFaseChatAtiva() {
    const widget = areaDoChat;
    const hd = widget.querySelector('.chat-hd');
    const motoLabel = motoSelecionada ? `<span class="chat-moto-tag">${motoSelecionada.nome}</span>` : '';
    hd.innerHTML = `
        <div class="chat-hd-left">
            <span class="live-dot" aria-hidden="true"></span>
            <div>
                <strong>VIX — Consultora VELOX</strong>
                <span class="chat-sub-lbl">IA de Pré-qualificação · 24h</span>
            </div>
        </div>
        ${motoLabel}
        <button id="fechar" aria-label="Fechar chat">✕</button>`;
    widget.querySelector('#fechar').addEventListener('click', fecharChat);

    const inputRow = widget.querySelector('.chat-input-row');
    const chatBox  = widget.querySelector('.chat-box');

    if (chatPhase === 'chat') {
        inputRow.style.display = 'flex';
        chatBox.innerHTML = '';
        chatBox.style.height = '280px';
    } else {
        inputRow.style.display = 'none';
        chatBox.innerHTML = '';
    }
}

inputTexto.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviarMensagem(); }
});
enviarBtn.addEventListener('click', enviarMensagem);

function adicionarMensagem(tipo, html, animate = true) {
    const chatBox = document.getElementById('historico-mensagens');
    const div = document.createElement('div');
    div.className = tipo === 'bot' ? 'bot' : 'usuario';
    if (animate) div.style.animation = 'msgFadeIn .3s ease both';
    div.innerHTML = html.replace(/\n/g, '<br>');
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
}

async function enviarMensagem() {
    if (chatPhase !== 'chat') return;
    const texto = inputTexto.value.trim();
    if (!texto) return;

    // ── trava input enquanto aguarda resposta da IA ──
    inputTexto.disabled = true;
    enviarBtn.disabled  = true;

    adicionarMensagem('usuario', texto);
    inputTexto.value = '';
    chatHistorico.push({ role: 'user', content: texto });

    await new Promise(r => setTimeout(r, 350));
    const dotEl = document.createElement('div');
    dotEl.id = 'vix-digitando';
    dotEl.className = 'bot vix-digitando';
    dotEl.innerHTML = '<span></span><span></span><span></span>';
    const chatBox = document.getElementById('historico-mensagens');
    chatBox.appendChild(dotEl);
    chatBox.scrollTop = chatBox.scrollHeight;

    await chamarVix();

    // ── libera input após resposta (ou erro) ──
    inputTexto.disabled = false;
    enviarBtn.disabled  = false;
    inputTexto.focus();
}

// ══ 6-A. ABSTRAÇÃO DE IA COM FALLBACK ═══════════════
// Ordem: 1º Gemini (grátis) → 2º Groq (grátis)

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
            buildSystemPromptVix(motoSelecionada, veloxUser?.nome)
        );
        const dot = document.getElementById('vix-digitando');
        if (dot) dot.remove();

        const match   = texto.match(/<VELOX_DATA>([\s\S]*?)<\/VELOX_DATA>/);
        const visivel = texto.replace(/<VELOX_DATA>[\s\S]*?<\/VELOX_DATA>/g, '').trim();
        chatHistorico.push({ role: 'assistant', content: texto });

        // origem ('gemini' ou 'groq') fica só pro console — não exibimos mais "[via Groq]" pro cliente
        adicionarMensagem('bot', visivel);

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

// ══ 7. CÁLCULO DE SCORE ═════════════════════════════
function calcularScore(data) {
    let s = 0;
    const renda   = Number(data.renda) || 0;
    const entrada = Number(data.entrada) || 0;
    const precoNum = Number(data.precoNum) || 0;

    const parcela = precoNum > 0 ? precoNum / 36 : 500;
    const comp = renda > 0 ? parcela / renda : 1;
    if      (comp <= 0.15) s += 40;
    else if (comp <= 0.20) s += 32;
    else if (comp <= 0.30) s += 22;
    else if (comp <= 0.40) s += 12;
    else s += 4;

    const entMin = precoNum * 0.15;
    if      (entrada >= precoNum * 0.3) s += 30;
    else if (entrada >= entMin)          s += 22;
    else if (entrada >= entMin * 0.5)    s += 13;
    else if (entrada > 0)                s += 6;

    if (data.troca?.tem) s += 15;

    if      (data.urgencia === 'imediato') s += 15;
    else if (data.urgencia === '30dias')   s += 10;
    else s += 3;

    return Math.min(Math.round(s), 100);
}

function classificarLead(score) {
    if (score >= 80) return { label: 'LEAD QUENTE', emoji: '🔥', cor: '#CC0000' };
    if (score >= 50) return { label: 'LEAD MORNO',  emoji: '⚡', cor: '#F59E0B' };
    return               { label: 'LEAD FRIO',   emoji: '❄️', cor: '#3B9EFF' };
}

function fmtBRL(v) {
    return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function amanha() {
    const d = new Date(); d.setDate(d.getDate() + 1);
    return d.toLocaleDateString('pt-BR');
}

// ══ 8. RELATÓRIO ════════════════════════════════════
function renderizarRelatorio() {
    const widget   = areaDoChat;
    const chatBox  = widget.querySelector('.chat-box');
    const inputRow = widget.querySelector('.chat-input-row');
    inputRow.style.display = 'none';

    const cl = classificarLead(scoreCalculado);
    const d  = leadDataCapturado;

    let scoreAnim = 0;
    const r = 54, circ = 2 * Math.PI * r;

    const urgLabels = { imediato: 'Imediatamente 🔥', '30dias': 'Próximos 30 dias ⚡', pesquisando: 'Ainda pesquisando ❄️' };

    chatBox.style.height = 'auto';
    chatBox.style.maxHeight = '70vh';
    chatBox.style.overflow = 'auto';
    chatBox.innerHTML = `
    <div class="relatorio-wrap" style="animation:msgFadeIn .4s ease both">
        <div class="rel-title">PRÉ-ANÁLISE COMERCIAL</div>
        <div class="rel-score-wrap">
            <svg width="140" height="140" viewBox="0 0 140 140">
                <circle cx="70" cy="70" r="${r}" fill="none" stroke="#2A2A2A" stroke-width="10"/>
                <circle id="score-ring" cx="70" cy="70" r="${r}" fill="none" stroke="${cl.cor}"
                    stroke-width="10" stroke-linecap="round"
                    stroke-dasharray="0 ${circ}"
                    stroke-dashoffset="${circ * 0.25}"
                    style="transition:stroke-dasharray 1.2s ease"/>
                <text x="70" y="66" text-anchor="middle" fill="${cl.cor}" font-size="32" font-weight="700" font-family="Space Mono,monospace" id="score-num">0</text>
                <text x="70" y="85" text-anchor="middle" fill="#888" font-size="11">SCORE</text>
            </svg>
            <div class="lead-badge" style="background:${cl.cor}22;border-color:${cl.cor}55;color:${cl.cor}">${cl.emoji} ${cl.label}</div>
        </div>
        <div class="rel-dados">
            ${relLinha('Nome', d.nome)}
            ${relLinha('WhatsApp', d.whatsapp)}
            ${relLinha('Moto de interesse', d.moto)}
            ${relLinha('Renda mensal', fmtBRL(d.renda))}
            ${relLinha('Entrada disponível', fmtBRL(d.entrada))}
            ${relLinha('Moto para troca', d.troca?.tem ? `${d.troca.modelo} ${d.troca.ano} (${d.troca.km})` : 'Não possui')}
            ${relLinha('Momento de compra', urgLabels[d.urgencia] || d.urgencia)}
        </div>
        <div class="rel-classif" style="background:${cl.cor}18;border-color:${cl.cor}44">
            <span style="font-size:12px;color:#888">Classificação</span>
            <span style="font-size:14px;font-weight:700;color:${cl.cor}">${cl.emoji} ${cl.label}</span>
        </div>
        <button class="btn-rel-agendar" onclick="irParaAgendamento()">
            Agendar Atendimento Presencial →
        </button>
    </div>`;

    const ring  = chatBox.querySelector('#score-ring');
    const numEl = chatBox.querySelector('#score-num');
    const interval = setInterval(() => {
        scoreAnim += 2;
        if (scoreAnim >= scoreCalculado) { scoreAnim = scoreCalculado; clearInterval(interval); }
        const dash = (scoreAnim / 100) * circ;
        ring.setAttribute('stroke-dasharray', `${dash} ${circ}`);
        numEl.textContent = scoreAnim;
    }, 18);
}

function relLinha(label, val) {
    return `<div class="rel-linha">
        <span class="rel-label">${label}</span>
        <span class="rel-val">${val}</span>
    </div>`;
}

// ══ 9. AGENDAMENTO ══════════════════════════════════
function irParaAgendamento() {
    chatPhase = 'schedule';
    const chatBox = areaDoChat.querySelector('.chat-box');
    chatBox.innerHTML = `
    <div class="agendamento-wrap" style="animation:msgFadeIn .4s ease both">
        <div class="agen-titulo">Escolha o horário</div>
        <div class="agen-data">Data: <strong>${amanha()}</strong> · VELOX Seminovos, Teresina-PI</div>
        <div class="agen-slots" id="agen-slots">
            ${HORARIOS.map(h => `<button class="slot-btn" onclick="selecionarHorario('${h}', this)">🕐 ${h}</button>`).join('')}
        </div>
        <div class="agen-sel hidden" id="agen-sel">✅ Horário: <strong id="agen-sel-txt"></strong></div>
        <button class="btn-rel-agendar" id="btn-confirmar" onclick="confirmarAgendamento()" disabled style="opacity:.4">
            Confirmar Agendamento
        </button>
    </div>`;
}

function selecionarHorario(h, btn) {
    horarioSelecionado = h;
    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    const sel = document.getElementById('agen-sel');
    sel.classList.remove('hidden');
    document.getElementById('agen-sel-txt').textContent = `${amanha()} às ${h}`;
    const conf = document.getElementById('btn-confirmar');
    conf.disabled = false;
    conf.style.opacity = '1';
}

async function confirmarAgendamento() {
    if (!horarioSelecionado || !leadDataCapturado) return;
    // ── impede duplo clique / chamada duplicada ──
    const btnConf = document.getElementById('btn-confirmar');
    if (btnConf) { btnConf.disabled = true; btnConf.style.opacity = '.4'; }
    if (chatPhase === 'done') return;
    chatPhase = 'done';

    const cl = classificarLead(scoreCalculado);
    const lead = {
        id: Date.now(),
        data: new Date().toLocaleDateString('pt-BR'),
        hora: new Date().toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }),
        nome:    leadDataCapturado.nome,
        whatsapp: leadDataCapturado.whatsapp,
        moto:    leadDataCapturado.moto,
        renda:   leadDataCapturado.renda,
        entrada: leadDataCapturado.entrada,
        troca:   leadDataCapturado.troca?.tem
                   ? `${leadDataCapturado.troca.modelo || ''} ${leadDataCapturado.troca.ano || ''}`.trim()
                   : 'Não',
        score:   scoreCalculado,
        classificacao: `${cl.emoji} ${cl.label}`,
        corClass: cl.cor,
        urgencia: leadDataCapturado.urgencia,
        horarioAgendado: `${amanha()} às ${horarioSelecionado}`,
        status: 'Novo'
    };
    await salvarLead(lead);

    const chatBox = areaDoChat.querySelector('.chat-box');
    chatBox.innerHTML = `
    <div class="done-wrap" style="animation:msgFadeIn .4s ease both">
        <div style="font-size:56px;margin-bottom:16px">🏍️</div>
        <h3 style="font-family:'Bebas Neue',sans-serif;font-size:30px;letter-spacing:1px;color:#F5F5F5;margin-bottom:10px">Tudo certo!</h3>
        <p style="color:#888;font-size:14px;line-height:1.65;margin-bottom:6px">
            Seu atendimento foi agendado para<br>
            <strong style="color:#CC0000">${amanha()} às ${horarioSelecionado}</strong>
        </p>
        <p style="color:#888;font-size:13px;line-height:1.6;max-width:280px;margin:0 auto 20px">
            O vendedor já terá seu perfil completo e a estimativa de aprovação em mãos. Venha direto para a fase de proposta! 🎯
        </p>
        <div class="done-loja">
            <strong style="color:#F5F5F5">VELOX Seminovos</strong><br>
            Av. Frei Serafim, 1234 — Teresina-PI<br>
            (86) 9 9999-8888
        </div>
        <div style="display:flex;gap:10px;margin-top:18px;justify-content:center">
            <button class="btn-done-ghost" onclick="fecharChat()">Fechar</button>
            ${veloxUser?.role === 'vendedor' ? `<button class="btn-done-ghost btn-done-admin" onclick="fecharChat();abrirAdmin()">Ver no Painel →</button>` : ''}
        </div>
    </div>`;
}

// ══ 10. PAINEL ADMIN (persistência Firestore — compartilhada entre PCs) ═
let leadsStorage = [];
let adminFiltro = 'Todos';
const FIRESTORE_LEADS = 'leads'; // nome da coleção no Firestore

// Só assina os dados em tempo real se for vendedor logado
function carregarLeads() {
    if (!window.db || veloxUser?.role !== 'vendedor') return;
    const q = window.fb.query(window.fb.collection(window.db, FIRESTORE_LEADS), window.fb.orderBy('criadoEm', 'desc'));
    window.fb.onSnapshot(q, (snap) => {
        leadsStorage = snap.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
        const badge = document.getElementById('admin-badge');
        if (badge) badge.textContent = leadsStorage.length;
        const modal = document.getElementById('modal-admin');
        if (modal && !modal.classList.contains('hidden')) renderizarAdmin(modal);
    }, (err) => console.error('Firestore onSnapshot:', err));
}

// Chamada pelo chatbot quando o cliente confirma o agendamento (ver confirmarAgendamento)
async function salvarLead(lead) {
    if (!window.db) { console.warn('Firestore não configurado — lead não persistido.'); return; }
    try {
        await window.fb.addDoc(window.fb.collection(window.db, FIRESTORE_LEADS), { ...lead, criadoEm: window.fb.serverTimestamp() });
    } catch (e) { console.error('Firestore salvarLead:', e); }
}

async function atualizarStatus(firestoreId, novoStatus) {
    if (!window.db || !firestoreId) return;
    try {
        await window.fb.updateDoc(window.fb.doc(window.db, FIRESTORE_LEADS, firestoreId), { status: novoStatus });
    } catch (e) { console.error('Firestore atualizarStatus:', e); }
}

function abrirAdmin() {
    if (veloxUser?.role !== 'vendedor') return; // cliente nunca acessa o painel
    let modal = document.getElementById('modal-admin');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'modal-admin';
        modal.className = 'modal-overlay';
        modal.style.zIndex = '3000';
        modal.addEventListener('click', (e) => { if (e.target === modal) fecharAdmin(); });
        document.body.appendChild(modal);
    }
    renderizarAdmin(modal);
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
}

function fecharAdmin() {
    const modal = document.getElementById('modal-admin');
    if (modal) modal.classList.add('hidden');
    document.body.style.overflow = '';
}

function renderizarAdmin(modal) {
    const STATUS = ['Todos','Novo','Contatado','Negociando','Fechado'];
    const filtrados = adminFiltro === 'Todos' ? leadsStorage : leadsStorage.filter(l => l.status === adminFiltro);

    modal.innerHTML = `
    <div class="admin-box">
        <div class="admin-hd">
            <div>
                <p class="sec-eye" style="margin-bottom:4px">/ Painel Interno</p>
                <h2 style="font-family:'Bebas Neue',sans-serif;font-size:36px;letter-spacing:1px;color:#F5F5F5">Leads Capturados</h2>
                <p style="color:#888;font-size:13px;margin-top:2px">${leadsStorage.length} lead${leadsStorage.length !== 1 ? 's' : ''} capturado${leadsStorage.length !== 1 ? 's' : ''} pela Vix IA</p>
            </div>
            <button class="modal-close" onclick="fecharAdmin()" aria-label="Fechar painel">✕</button>
        </div>
        <div class="admin-stats">
            ${adminStat('Total', leadsStorage.length, '#F5F5F5')}
            ${adminStat('Novos', leadsStorage.filter(l=>l.status==='Novo').length, '#3B9EFF')}
            ${adminStat('Negociando', leadsStorage.filter(l=>l.status==='Negociando').length, '#F59E0B')}
            ${adminStat('Fechados', leadsStorage.filter(l=>l.status==='Fechado').length, '#22C55E')}
        </div>
        <div class="admin-filtros">
            ${STATUS.map(s => `<button class="admin-filtro-btn${adminFiltro===s?' active':''}" onclick="setFiltroAdmin('${s}')">${s}</button>`).join('')}
        </div>
        <div class="admin-lista" id="admin-lista">
            ${filtrados.length === 0
                ? `<div class="admin-vazio">${leadsStorage.length === 0
                    ? '📋 Nenhum lead ainda. Clique em "Ver Detalhes" em uma moto para testar!'
                    : `Nenhum lead com status "${adminFiltro}".`}</div>`
                : filtrados.map(l => adminCard(l)).join('')
            }
        </div>
    </div>`;
}

function adminStat(label, val, cor) {
    return `<div class="admin-stat-card">
        <div style="font-size:12px;color:#888;margin-bottom:4px">${label}</div>
        <div style="font-family:'Bebas Neue',sans-serif;font-size:38px;color:${cor};line-height:1">${val}</div>
    </div>`;
}

function adminCard(l) {
    return `<div class="admin-card" style="border-left-color:${l.corClass||'#CC0000'}">
        <div class="admin-card-col">
            <div style="font-weight:600;font-size:15px;color:#F5F5F5">${l.nome}</div>
            <div style="color:#888;font-size:13px;margin-top:3px">${l.whatsapp}</div>
            <div style="color:#555;font-size:11px;margin-top:2px">📅 ${l.data} ${l.hora}</div>
        </div>
        <div class="admin-card-col">
            <div style="font-weight:600;font-size:14px;color:#F5F5F5">${l.moto}</div>
            <div style="color:#888;font-size:12px;margin-top:3px">Renda: ${fmtBRL(l.renda)} · Entrada: ${fmtBRL(l.entrada)}</div>
            ${l.troca !== 'Não' ? `<div style="font-size:12px;color:#888">Troca: ${l.troca}</div>` : ''}
        </div>
        <div class="admin-card-col">
            <div class="lead-badge" style="background:${l.corClass||'#CC0000'}22;border-color:${l.corClass||'#CC0000'}55;color:${l.corClass||'#CC0000'};display:inline-flex;margin-bottom:6px">
                ${l.classificacao} — ${l.score}pts
            </div>
            ${l.horarioAgendado ? `<div style="font-size:12px;color:#888">🕐 ${l.horarioAgendado}</div>` : ''}
        </div>
        <div class="admin-card-col admin-card-status">
            <select onchange="atualizarStatus('${l.firestoreId}', this.value)" class="admin-select">
                <option value="Novo"       ${l.status==='Novo'?'selected':''}>Novo</option>
                <option value="Contatado"  ${l.status==='Contatado'?'selected':''}>Contatado</option>
                <option value="Negociando" ${l.status==='Negociando'?'selected':''}>Negociando</option>
                <option value="Fechado"    ${l.status==='Fechado'?'selected':''}>Fechado</option>
            </select>
        </div>
    </div>`;
}

function setFiltroAdmin(f) {
    adminFiltro = f;
    const modal = document.getElementById('modal-admin');
    if (modal) renderizarAdmin(modal);
}

// ══ 11. MODAL: AVALIAR MOTO ═════════════════════════
const modalAvaliar = document.getElementById('modal-avaliar');
const modalClose   = document.getElementById('modal-avaliar-close');

function abrirAvaliarMoto() {
    modalAvaliar.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
        const input = modalAvaliar.querySelector('input');
        if (input) input.focus();
    });
}
function fecharAvaliarMoto() {
    modalAvaliar.classList.add('hidden');
    document.body.style.overflow = '';
    const fb = document.getElementById('avaliar-feedback');
    if (fb) { fb.textContent = ''; fb.className = 'avaliar-feedback'; }
}
if (modalClose) modalClose.addEventListener('click', fecharAvaliarMoto);
modalAvaliar.addEventListener('click', (e) => { if (e.target === modalAvaliar) fecharAvaliarMoto(); });

function enviarAvaliacao() {
    const nome   = document.getElementById('av-nome').value.trim();
    const fone   = document.getElementById('av-telefone').value.trim();
    const modelo = document.getElementById('av-modelo').value.trim();
    const ano    = document.getElementById('av-ano').value.trim();
    const km     = document.getElementById('av-km').value.trim();
    const fb     = document.getElementById('avaliar-feedback');
    const btn    = document.getElementById('btn-avaliar-submit');
    const txt    = document.getElementById('avaliar-btn-txt');

    if (!nome || !fone || !modelo) {
        fb.textContent = 'Por favor, preencha nome, telefone e modelo da moto.';
        fb.className = 'avaliar-feedback err';
        return;
    }
    btn.disabled = true;
    txt.textContent = 'Enviando...';
    setTimeout(() => {
        btn.disabled = false;
        txt.textContent = 'Solicitar Avaliação';
        fb.textContent = `✅ Perfeito, ${nome}! Nossa equipe entrará em contato pelo ${fone} em breve.`;
        fb.className = 'avaliar-feedback ok';
        const msg = encodeURIComponent(
            `Olá! Gostaria de avaliar minha moto.\nNome: ${nome}\nModelo: ${modelo}${ano?` (${ano})`:''} ${km?`— ${km}`:''}\nTelefone: ${fone}`
        );
        setTimeout(() => {
            window.open(`https://wa.me/5586999998888?text=${msg}`, '_blank', 'noopener,noreferrer');
            fecharAvaliarMoto();
        }, 1800);
    }, 1200);
}

// ══ 12. FUNÇÕES GLOBAIS ══════════════════════════════
window.abrirChat         = abrirChat;
window.fecharChat        = fecharChat;
window.fecharNav         = fecharNav;
window.abrirAvaliarMoto  = abrirAvaliarMoto;
window.fecharAvaliarMoto = fecharAvaliarMoto;
window.interesseMoto     = interesseMoto;
window.abrirChatEventos  = abrirChatEventos;
window.enviarAvaliacao   = enviarAvaliacao;
window.irParaAgendamento = irParaAgendamento;
window.selecionarHorario = selecionarHorario;
window.confirmarAgendamento = confirmarAgendamento;
window.abrirAdmin        = abrirAdmin;
window.fecharAdmin       = fecharAdmin;
window.atualizarStatus   = atualizarStatus;
window.setFiltroAdmin    = setFiltroAdmin;
window.filterTab         = filterTab;

// ══ 13. DROPDOWN "⋯" NAV MORE ═══════════════════════
const navMoreBtn      = document.getElementById('nav-more-btn');
const navMoreDropdown = document.getElementById('nav-more-dropdown');
const navMoreWrap     = document.getElementById('nav-more-wrap');

if (navMoreBtn && navMoreDropdown && navMoreWrap) {
    navMoreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = navMoreDropdown.classList.toggle('open');
        navMoreBtn.setAttribute('aria-expanded', isOpen.toString());
    });

    document.addEventListener('click', (e) => {
        if (!navMoreWrap.contains(e.target)) {
            navMoreDropdown.classList.remove('open');
            navMoreBtn.setAttribute('aria-expanded', 'false');
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            navMoreDropdown.classList.remove('open');
            navMoreBtn.setAttribute('aria-expanded', 'false');
        }
    });
}

// ══ 14. UI POR ROLE (cliente x vendedor) + BOOT DOS LEADS ═══════════
document.addEventListener('DOMContentLoaded', () => {
    if (veloxUser) {
        const badge = document.createElement('div');
        badge.id = 'velox-user-badge';
        badge.style.cssText = 'position:fixed;top:14px;right:78px;z-index:310;font-size:11px;color:rgba(245,245,245,.65);background:rgba(10,10,10,.55);backdrop-filter:blur(6px);padding:6px 12px;border-radius:20px;border:1px solid rgba(255,255,255,.08);display:flex;align-items:center;gap:8px;white-space:nowrap';
        badge.innerHTML = `Olá, <strong style="color:#F5F5F5">${veloxUser.nome}</strong> · <a href="#" onclick="logoutVelox();return false;" style="color:#CC0000">Sair</a>`;
        document.body.appendChild(badge);
    }
    // Cliente nunca vê os links nem o painel de Admin
    if (veloxUser?.role !== 'vendedor') {
        document.querySelectorAll('.nav-admin-link').forEach(el => el.style.display = 'none');
    }
});

// O módulo Firebase (no <head>) é deferred e dispara este evento quando window.db/auth estão prontos.
// A checagem de verdade é aqui: sessionStorage diz a UI o que mostrar, mas quem decide se os
// dados realmente carregam é o Firebase Auth (a regra do Firestore exige request.auth != null).
window.addEventListener('firebase-ready', () => {
    if (veloxUser?.role !== 'vendedor') return;
    window.fbAuth.onAuthStateChanged(window.auth, (fbUser) => {
        if (fbUser) {
            carregarLeads();
        } else {
            // sessionStorage dizia "vendedor" mas não tem sessão Firebase válida — chuta pro login
            logoutVelox();
        }
    });
});