// ── BANCO DE DADOS ──────────────────────────────────────────
const estoque = [
    { nome: 'CG 160 Start 2024',     km: '8.000 km',  preco: 'R$ 12.500', parcela: '36× R$ 408' },
    { nome: 'CG 160 Fan 2023',       km: '15.000 km', preco: 'R$ 13.900', parcela: '36× R$ 454' },
    { nome: 'CG 160 Titan 2023',     km: '19.000 km', preco: 'R$ 16.500', parcela: '36× R$ 539' },
    { nome: 'XRE 190 2023',          km: '14.000 km', preco: 'R$ 18.900', parcela: '36× R$ 618' },
    { nome: 'PCX 160 2022',          km: '20.000 km', preco: 'R$ 17.900', parcela: '36× R$ 585' },
    { nome: 'CB 300F Twister 2023',  km: '17.000 km', preco: 'R$ 22.900', parcela: '36× R$ 748' }
];

const loja = {
    nome:     'VELOX Seminovos',
    endereco: 'Av. Frei Serafim, 1234 — Centro, Teresina-PI',
    whatsapp: '(86) 9 9999-8888',
    horario:  'Segunda a sábado, 8h às 18h'
};

// ── HEADER: EFEITO AO ROLAR ──────────────────────────────────
const header = document.getElementById('header');

window.addEventListener('scroll', function () {
    header.classList.toggle('scrolled', window.scrollY > 80);
});

// ── REVEAL AO ROLAR (IntersectionObserver) ────────────────────
const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
            setTimeout(function () {
                entry.target.classList.add('visible');
            }, i * 90);
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });

document.querySelectorAll('.reveal').forEach(function (el) {
    observer.observe(el);
});

// ── PARALLAX HERO ─────────────────────────────────────────────
const heroImg = document.querySelector('.hero-img');
const heroSec = document.querySelector('.hero');

if (heroImg && heroSec) {
    window.addEventListener('scroll', function () {
        const rect = heroSec.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
            heroImg.style.transform = 'translateY(' + (window.scrollY * 0.25) + 'px) scale(1.04)';
        }
    });
}

// ── CHATBOT — ELEMENTOS ───────────────────────────────────────
const botaoChat      = document.getElementById('chat-toggle');
const areaDoChat     = document.getElementById('area-do-chat');   // widget inteiro
const historicoMsg   = document.getElementById('historico-mensagens'); // bolhas de mensagem
const fecharBtn      = document.getElementById('fechar');
const inputTexto     = document.getElementById('input-texto');
const enviarBtn      = document.getElementById('enviar');

// ── ABRIR / FECHAR CHAT ───────────────────────────────────────
botaoChat.addEventListener('click', function () {
    areaDoChat.classList.toggle('hidden');
    if (!areaDoChat.classList.contains('hidden')) inputTexto.focus();
});

fecharBtn.addEventListener('click', function () {
    areaDoChat.classList.add('hidden');
});

// ── FUNÇÕES AUXILIARES ────────────────────────────────────────
function abrirChat() {
    areaDoChat.classList.remove('hidden');
    inputTexto.focus();
}

function limparQuickBtns() {
    const qb = document.getElementById('quick-btns');
    if (qb) qb.remove();
}

function qSend(texto) {
    abrirChat();
    limparQuickBtns();
    inputTexto.value = texto;
    enviarMensagem();
}

function interesseMoto(moto) {
    abrirChat();
    limparQuickBtns();
    inputTexto.value = 'Tenho interesse: ' + moto + '. Como funciona o financiamento?';
    enviarMensagem();
}

// ── ENVIAR MENSAGEM ───────────────────────────────────────────
let historico = [];

// Disparado pelo botão, pelo Enter e pelos atalhos (qSend / interesseMoto)
async function enviarMensagem() {
    const texto = inputTexto.value.trim();
    if (!texto) return;

    limparQuickBtns();

    // Exibe mensagem do usuário imediatamente
    historicoMsg.innerHTML += '<div class="usuario">' + texto + '</div>';
    inputTexto.value = '';
    historicoMsg.scrollTop = historicoMsg.scrollHeight;

    historico.push({ role: 'user', content: texto });

    // Indicador de digitação
    setTimeout(function () {
        historicoMsg.innerHTML += '<div id="digitando" class="bot">✦ digitando...</div>';
        historicoMsg.scrollTop = historicoMsg.scrollHeight;
        chamarIA();
    }, 380);
}

// Atalho: Enter no campo de texto
inputTexto.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') enviarMensagem();
});

// Botão enviar (o onclick="enviarMensagem()" no HTML já cobre, mas mantemos o listener como fallback)
enviarBtn.addEventListener('click', enviarMensagem);

// ── CONTEXTO DO VENDEDOR IA ────────────────────────────────────
function montarContexto() {
    const lista = estoque.map(function (m) {
        return '- ' + m.nome + ' | ' + m.km + ' | ' + m.preco + ' | ' + m.parcela;
    }).join('\n');

    return 'Você é o VELO, vendedor virtual da ' + loja.nome + '.\n'
        + 'Responda sempre em português brasileiro de forma simpática e direta.\n'
        + 'Responda SOMENTE com base nas informações abaixo. Nunca invente motos, preços ou promoções.\n\n'
        + '=== ESTOQUE ===\n' + lista + '\n\n'
        + '=== FINANCIAMENTO ===\n'
        + 'Fórmula Price: i=1,64% a.m. | entrada mínima 20% | parcelas: 12, 24, 36 ou 48x\n'
        + 'Renda: parcela máxima saudável = 30% da renda mensal\n'
        + 'Entrada com usada: avaliação gratuita na loja\n\n'
        + '=== LOJA ===\n'
        + 'Endereço: ' + loja.endereco + '\n'
        + 'WhatsApp: ' + loja.whatsapp + '\n'
        + 'Horário: ' + loja.horario + '\n\n'
        + 'Máximo 5 linhas por resposta. Use no máximo 1 emoji. Sugira sempre um próximo passo.';
}

// ── CHAMADA AO BACKEND (/api/chat) ────────────────────────────
// A chave de API fica segura no servidor (Vercel). O frontend só conhece a rota /api/chat.
async function chamarIA() {
    try {
        const resposta = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mensagem: historico[historico.length - 1].content,
                historico: historico,
                sistema: montarContexto()
            })
        });

        const dados = await resposta.json();

        const digitando = document.getElementById('digitando');
        if (digitando) digitando.remove();

        if (resposta.ok) {
            const texto = dados.reply || 'Não consegui processar. Tente novamente!';
            historico.push({ role: 'assistant', content: texto });
            historicoMsg.innerHTML += '<div class="bot">' + texto.replace(/\n/g, '<br>') + '</div>';
        } else {
            // Exibe mensagem de erro vinda do backend (ex.: rate limit)
            historicoMsg.innerHTML += '<div class="bot">⚠️ ' + (dados.error || 'Erro no servidor.') + '</div>';
        }

        historicoMsg.scrollTop = historicoMsg.scrollHeight;

    } catch (erro) {
        const digitando = document.getElementById('digitando');
        if (digitando) digitando.remove();
        historicoMsg.innerHTML += '<div class="bot">⚠️ Sem conexão com o servidor. Fale pelo WhatsApp: ' + loja.whatsapp + '</div>';
        historicoMsg.scrollTop = historicoMsg.scrollHeight;
    }
}
