> 🇺🇸 English version: [README.md](../README.md)

# VELOX Seminovos 🏍️

> Site completo de uma concessionária Honda fictícia em Teresina-PI, com chatbot de IA integrado para pré-qualificação de financiamento em tempo real.

![Deploy Status](https://img.shields.io/badge/deploy-Vercel-black?logo=vercel)
![IA](https://img.shields.io/badge/IA-Gemini%20%2B%20Groq%20Llama%203.3-blue)
![License](https://img.shields.io/badge/license-ISC-green)

---

## ✨ Sobre o projeto

A **VELOX Seminovos** é um site de vendas de motos Honda com foco em uma experiência de atendimento inteligente. O diferencial está na **VIX**, uma consultora virtual movida por IA que conduz uma conversa natural com o usuário, coleta dados de pré-qualificação de crédito e gera um relatório de score de lead — tudo antes mesmo de o vendedor entrar em contato.

O projeto foi desenvolvido como trabalho final da disciplina **Desenvolvimento Web com IA** 

---

## 🎯 Funcionalidades

| Funcionalidade | Descrição |
|---|---|
| **Catálogo de motos** | 6 modelos Honda com specs, preços e parcelas estimadas |
| **VIX — Chatbot IA** | Consultora virtual 24h integrada com Gemini + Groq |
| **Score de lead** | Algoritmo que pontua o cliente de 0 a 100 em tempo real |
| **Painel Admin** | Gestão de leads com status, agendamento e persistência |
| **Modal de avaliação** | Formulário para o cliente avaliar a moto usada para troca |
| **SEO completo** | Meta tags, Open Graph, Twitter Cards e Schema.org |
| **Acessibilidade** | ARIA roles, labels, navegação por teclado (WCAG AA) |
| **Responsivo** | Layout adaptado de 320px a 1920px |

---

## 🤖 Como o chatbot funciona

A VIX usa um **system prompt estruturado** que define sua identidade, missão e regras de coleta. A conversa acontece em etapas naturais, coletando 6 dados do cliente um por vez:

1. Nome completo
2. WhatsApp com DDD
3. Renda mensal
4. Valor de entrada disponível
5. Moto para troca (se houver)
6. Urgência de compra

Quando todos os dados são coletados, a IA emite um bloco `<VELOX_DATA>{...}</VELOX_DATA>` no texto — extraído via regex pelo JavaScript — que dispara a geração do relatório de score e do agendamento presencial.

### Arquitetura de IA com fallback

```
Frontend (script.js)
    │
    ▼ HTTP POST
api/chat.js  ──── Gemini (principal, modelo em GEMINI_MODEL)
    │
    └── se erro ──► api/chat-groq.js  ──── Groq Llama 3.3 70B (fallback)
```

As chaves de API **nunca ficam expostas no frontend** — tudo passa pelas funções serverless da Vercel.

---

## 📁 Estrutura do projeto

```
velox/
├── index.html          ← Página principal (HTML semântico + SEO)
├── styles.css          ← Design system (dark mode, variáveis CSS, responsivo)
├── script.js           ← Lógica completa (chatbot, score, admin, modais)
├── api/
│   ├── chat.js         ← Serverless: integração com Google Gemini API
│   └── chat-groq.js    ← Serverless: integração com Groq API (fallback)
└── images/             ← Fotos das motos (WebP otimizado)
```

---

## 🚀 Deploy no Vercel

### 1. Clone e suba no GitHub

```bash
git clone https://github.com/WilliamSousaTech/Velox.git
cd velox
```

### 2. Importe no Vercel

Acesse [vercel.com/new](https://vercel.com/new), conecte o repositório e clique em **Deploy**.

### 3. Configure as variáveis de ambiente

No painel do Vercel → **Settings → Environment Variables**, adicione:

| Variável | Valor | Descrição |
|---|---|---|
| `GEMINI_API_KEY` | `AIza...` | Chave da [Google AI Studio](https://aistudio.google.com/app/apikey) |
| `GROQ_API_KEY` | `gsk_...` | Chave do [Groq Console](https://console.groq.com) (gratuita) |

> **Atenção:** sem as variáveis configuradas, o chatbot exibirá uma mensagem de erro e sugerirá contato via WhatsApp.

### 4. Redeploy

Após salvar as variáveis, acione um novo deploy em **Deployments → Redeploy**.

---

## 🛠️ Stack

- **Frontend:** HTML5, CSS3, JavaScript (Vanilla ES Modules)
- **Backend:** Vercel Serverless Functions (Node.js)
- **IA principal:** Google Gemini (`GEMINI_MODEL`, padrão `gemini-2.0-flash`)
- **IA fallback:** Groq API — Llama 3.3 70B (`llama-3.3-70b-versatile`)
- **Persistência:** Firestore (leads) + Firebase Auth (vendedores)
- **Deploy:** Vercel

---

## 📊 Algoritmo de Score de Lead

O score (0–100) é calculado localmente no JavaScript com base nos dados coletados pela IA:

| Critério | Peso |
|---|---|
| Comprometimento de renda (parcela/renda) | 40 pts |
| Valor de entrada disponível | 30 pts |
| Possui moto para troca | 15 pts |
| Urgência de compra | 15 pts |

**Classificação:**
- 🔥 **≥ 80** — Lead Quente
- ⚡ **50–79** — Lead Morno
- ❄️ **< 50** — Lead Frio

---

## 🔒 Segurança

- API Keys armazenadas exclusivamente em variáveis de ambiente Vercel
- Rate limiting por IP nas funções serverless (20 req/min · janela de 60s)
- Timeout de 10 segundos com `AbortController` para evitar requisições travadas
- O prompt da Vix é montado no servidor (`lib/vix.js`): a API não aceita prompt do navegador, só as mensagens e o nome da moto
- Validação no backend: papéis `user`/`assistant`, até 30 mensagens de até 1.500 caracteres, moto só do catálogo
- Painel do vendedor escapa todo texto dos leads (sem XSS); regras do Firestore liberam leitura só para quem está em `/vendedores/{uid}`

---

## 👤 Autores

**João Cláudio Bezerra Rodrigues**
**William Laurencio de Sousa**

---

## 📄 Licença

ISC © 2025 — João Cláudio Bezerra Rodrigues e William Sousa
