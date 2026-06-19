# VELOX Seminovos — Site Oficial

Honda Seminovos em Teresina-PI. Site com chatbot VELO integrado via Gemini API.

## 🚀 Deploy no Vercel

1. Faça upload deste projeto no GitHub (ou arraste a pasta no Vercel Dashboard)
2. No Vercel, adicione a variável de ambiente:
   - **GEMINI_API_KEY** = sua chave da API Gemini
3. Clique em Deploy

## 📁 Estrutura

```
velox/
├── index.html        ← Página principal
├── styles.css        ← Estilos
├── script.js         ← JavaScript (chatbot, menu, modais)
├── api/
│   └── chat.js       ← Backend serverless (Vercel)
└── images/           ← Fotos das motos
```

## ✅ Funcionalidades implementadas

- Menu hamburguer responsivo (mobile)
- Barra de ações fixa no rodapé (mobile)
- Modal de Avaliação de Moto (funcional)
- Chatbot VELO IA (requer GEMINI_API_KEY no Vercel)
- Seção "Como Funciona"
- Seção "Tecnologias Utilizadas"
- SEO completo (meta, OG, Twitter, Schema.org)
- Acessibilidade WCAG AA
- Responsivo: 320px → 1920px

## 🔑 Configurar Gemini

No Vercel Dashboard → Settings → Environment Variables:
```
GEMINI_API_KEY = AIza...sua-chave-aqui
```
